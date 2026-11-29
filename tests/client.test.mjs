import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { messages, mount } from '../client.mjs'
import { assertContracts, validateModel } from '../sdk/harness/contracts.mjs'
import { PLUGIN_LOCALES, validatePluginI18n } from '../sdk/src/localization.mjs'

const contract = assertContracts(JSON.parse(readFileSync(new URL('../contracts/plugin.json', import.meta.url), 'utf8')))
const manifest = JSON.parse(readFileSync(new URL('../plugin.json', import.meta.url), 'utf8'))
const tick = async () => { for (let i = 0; i < 12; i++) await new Promise(resolve => setImmediate(resolve)) }
const assets = [
  { id: 1, title: '<img src=x onerror=evil()>', type: 'video', fmt: 'mp4', durS: 5, bytes: 2048, exists: true },
  { id: 2, title: 'Clip 2', type: 'video', fmt: 'mp4', durS: 7, bytes: 4096, exists: true },
]
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64')

function fixture(t, locale = 'en', options = {}) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' })
  const root = dom.window.document.getElementById('root')
  const previous = { document: globalThis.document, matchMedia: globalThis.matchMedia }
  globalThis.document = dom.window.document
  globalThis.matchMedia = query => ({ matches: query.includes('prefers-reduced-motion') })
  dom.window.HTMLElement.prototype.scrollIntoView = function () {}
  dom.window.HTMLMediaElement.prototype.pause = function () {}
  dom.window.HTMLMediaElement.prototype.load = function () {}
  const abort = new AbortController(), disposers = [], starts = [], notices = [], actions = [], calls = [], savedPresets = []
  const text = Buffer.from('1\n00:00:00,000 --> 00:00:01,000\n你好 <script>not code</script>\n')
  const task = { id: 'job-1234', kind: 'subtitle', origin: options.origin || 'studio', state: 'done', createdAt: Date.now(), updatedAt: Date.now(), args: {}, result: { artifacts: [{ path: '/server/result.srt', name: 'result.srt', mime: 'text/plain', size: text.length }] } }
  const tasks = options.tasks || [task]
  const preferences = { format: 'mp4', resolution: 'best', parallel: 1, assistant: false }
  const recipes = [{ name: 'Audio', steps: ['convert: mp3'], available: true }]
  const counters = { artifact: 0, assetFile: 0 }
  const ctx = {
    locale, identity: { userId: options.userId || 7, profile: 'default' }, plugin: manifest,
    location: { path: '/studio/plugins/captae/workbench', query: options.query || {} },
    signal: abort.signal, lifecycle: { add(fn) { disposers.push(fn) } }, ui: { notify(...args) { notices.push(args) } },
    rpc: { async call(name, input) {
      calls.push({ name, input: structuredClone(input) })
      assert(contract.rpc[name], `Unknown RPC ${name}`)
      validateModel(contract, contract.rpc[name].input, input)
      if (name === 'status') return { ready: options.ready ?? true, version: '0.1.0', platform: 'darwin-arm64', dataDir: '/server/private', message: options.statusMessage || '', dependencies: [{ name: 'ffmpeg', available: true, version: '7' }, { name: 'whisper', available: false, version: '' }] }
      if (name === 'library') {
        let items = options.assets || assets
        if (input.type) items = items.filter(item => item.type === input.type)
        if (input.q) items = items.filter(item => item.title.includes(input.q))
        const offset = input.offset || 0, pageSize = options.pageSize || input.limit
        return { items: items.slice(offset, offset + pageSize), truncated: offset + pageSize < items.length, count: items.length }
      }
      if (name === 'asset') return (options.assets || assets).find(item => item.id === input.assetId) || { id: input.assetId, title: `Asset ${input.assetId}`, type: 'video' }
      if (name === 'jobs') return { items: structuredClone(tasks), truncated: false }
      if (name === 'details') return structuredClone(tasks.find(item => item.id === input.id) || task)
      if (name === 'preferences') {
        if (options.preferencesError) throw new Error('Preferences offline')
        return { ...preferences }
      }
      if (name === 'save-preferences') { Object.assign(preferences, input); return { ok: true } }
      if (name === 'presets') return { items: structuredClone(recipes) }
      if (name === 'save-preset') {
        for (const step of input.steps) validateModel(contract, step.kind, { ...step.args, asset_id: 1 })
        savedPresets.push(structuredClone(input))
        recipes.push({ name: input.name, available: true, custom: true, steps: input.steps.map(step => step.kind) })
        return { ok: true }
      }
      if (name === 'delete-preset') { recipes.splice(recipes.findIndex(item => item.name === input.name), 1); return { ok: true } }
      if (name === 'probe') return { title: 'Probe title', site: 'example.com', duration: 3, size: 1000, qualities: [{ label: '576p', height: 576, bytes: 500 }], choose: false }
      if (name === 'task-action') {
        actions.push(input)
        const item = tasks.find(item => item.id === input.id)
        if (item) item.state = ({ pause: 'paused', resume: 'running', retry: 'queued', cancel: 'cancelled' })[input.action]
        return { ok: true, id: input.id }
      }
      if (name === 'start') {
        validateModel(contract, input.kind, input.args)
        if (options.startError) throw new Error(options.startError)
        starts.push(input)
        const id = `queued-${starts.length}`
        tasks.unshift({ id, kind: input.kind, origin: 'studio', state: 'queued', createdAt: Date.now(), updatedAt: Date.now(), args: input.args })
        return { id }
      }
      if (name === 'artifact' || name === 'asset-file') {
        const body = name === 'artifact' ? text : input.kind === 'thumbnail' ? png : text
        const mime = name === 'artifact' ? 'text/plain' : input.kind === 'thumbnail' ? 'image/png' : 'video/mp4'
        if (name === 'artifact') { assert.equal(input.taskId, task.id); assert.equal(input.path, task.result.artifacts[0].path); counters.artifact++ }
        else counters.assetFile++
        const chunk = body.subarray(input.offset, input.offset + 9)
        return { name: name === 'artifact' ? 'result.srt' : 'real.mp4', mime, base64: chunk.toString('base64'), offset: input.offset + chunk.length, total: body.length, eof: input.offset + chunk.length === body.length }
      }
      throw new Error(`Unexpected RPC ${name}`)
    } },
  }
  const cleanup = mount(root, ctx)
  t.after(() => {
    abort.abort(); cleanup(); dom.window.close()
    for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value }
  })
  const navigate = page => { const control = root.querySelector(`[data-nav=${page}]`); assert(control); control.click() }
  const change = (selector, value) => {
    const input = root.querySelector(selector)
    assert(input, `Missing input ${selector}`)
    input.value = value
    input.dispatchEvent(new dom.window.Event(input.tagName === 'SELECT' ? 'change' : 'input'))
  }
  const submit = async selector => { const form = root.querySelector(selector); assert(form, `Missing form ${selector}`); form.dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true })); await tick() }
  const openTask = async () => { navigate('download'); root.querySelector('[data-filter=done]').click(); root.querySelector('.job-title').click(); await tick() }
  return { root, dom, abort, ctx, cleanup, disposers, starts, notices, actions, calls, savedPresets, tasks, task, text, counters, preferences, navigate, change, submit, openTask }
}

test('manifest and the complete workspace cover every Studio locale', () => {
  validatePluginI18n(manifest, { required: true })
  for (const locale of PLUGIN_LOCALES) {
    assert(messages[locale])
    assert.deepEqual(Object.keys(messages[locale]).sort(), Object.keys(messages.en).sort())
    assert(Object.values(messages[locale]).every(text => typeof text === 'string' && text.trim()))
    assert.equal(manifest.i18n[locale].views.workbench, messages[locale].workbench)
  }
})

test('12 locales navigate five pages and execute eight contract-validated media forms (96 starts)', async t => {
  let total = 0
  for (const locale of PLUGIN_LOCALES) await t.test(locale, async t => {
    const f = fixture(t, locale)
    await tick()
    assert.equal(f.root.dir, locale === 'ar' ? 'rtl' : 'ltr')
    assert.equal(f.root.querySelectorAll('[data-nav]').length, 5)
    assert.equal(f.root.querySelector('.compose-title').textContent, messages[locale].download)
    f.navigate('library'); f.root.querySelector('.asset-card').click(); await tick()
    assert.equal(f.root.querySelectorAll('img[src=x],script').length, 0)
    for (const kind of ['convert', 'trim', 'subtitle', 'share_video', 'library_add_tag', 'library_set_category']) {
      f.navigate('library')
      f.change('select[name=kind]', kind)
      assert.equal(f.root.querySelector('select[name=kind]').getAttribute('aria-label'), messages[locale].process)
      if (kind === 'library_add_tag') f.change('input[name=tags]', 'reference')
      if (kind === 'library_set_category') f.change('input[name=category]', 'Samples')
      await f.submit('.process-fields')
      assert.equal(f.starts.at(-1).kind, kind)
      assert.equal(f.root.querySelector('.app-stage').dataset.page, 'download')
    }
    f.navigate('library'); f.root.querySelectorAll('.asset-card')[1].click(); f.change('select[name=kind]', 'concat')
    await f.submit('.process-fields')
    assert.deepEqual(f.starts.at(-1).args.inputs, [1, 2])
    f.root.querySelector('.download-form input').value = 'https://example.com/video.mp4'
    await f.submit('.download-form')
    assert.equal(f.starts.at(-1).kind, 'download')
    assert.equal(f.starts.at(-1).args.resolution, 'best')
    assert.equal(f.starts.length, 8)
    for (const page of ['assistant', 'browser', 'settings']) { f.navigate(page); assert.equal(f.root.querySelector(`[data-page-content=${page}]`).hidden, false) }
    assert.equal(f.root.querySelectorAll('.error-banner').length, 0)
    f.abort.abort(); f.cleanup(); assert.equal(f.root.childElementCount, 0); assert.equal(f.disposers.length, 1)
    total += f.starts.length
  })
  assert.equal(total, 96)
})

test('task subtitle preview joins next-offset chunks and escapes markup', async t => {
  const f = fixture(t, 'zh'); await tick(); await f.openTask()
  assert.equal(f.root.querySelector('.file-row .server-path').open, false)
  assert.equal(f.root.querySelector('.file-row .server-path .path').textContent, '/server/result.srt')
  f.root.querySelectorAll('.file-actions button')[1].click(); await tick()
  assert(f.counters.artifact > 1)
  assert.equal(f.root.querySelector('.file-row pre').textContent, f.text.toString())
  assert.equal(f.root.querySelector('.file-row pre').hidden, false)
  assert.equal(f.root.querySelectorAll('script').length, 0)
})

test('task file download exports exactly the bytes returned by authenticated pagination', async t => {
  const f = fixture(t), blobs = [], links = []
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL
  URL.createObjectURL = blob => { blobs.push(blob); return 'blob:captae-test-download' }
  URL.revokeObjectURL = () => {}
  f.dom.window.HTMLAnchorElement.prototype.click = function () { links.push({ href: this.href, download: this.download }) }
  t.after(() => { URL.createObjectURL = create; URL.revokeObjectURL = revoke })
  await tick(); await f.openTask(); f.root.querySelector('.file-actions button').click(); await tick()
  assert(f.counters.artifact > 1); assert.equal(blobs.length, 1)
  assert.equal(Buffer.from(await blobs[0].arrayBuffer()).compare(f.text), 0)
  assert.deepEqual(links, [{ href: 'blob:captae-test-download', download: 'result.srt' }])
})

test('asset thumbnails and native media controls use authenticated bytes and release object URLs', async t => {
  const f = fixture(t); await tick(); f.navigate('library'); await tick()
  assert(f.root.querySelector('.asset-thumb img').src.startsWith('blob:'))
  f.root.querySelector('.asset-card').click(); await tick()
  f.root.querySelector('.media-buttons button').click(); await tick()
  const player = f.root.querySelector('.media-player video')
  assert(player); assert(player.controls); assert(player.src.startsWith('blob:'))
  assert(f.calls.some(call => call.name === 'asset-file' && call.input.kind === 'preview'))
  f.cleanup(); assert.equal(f.root.childElementCount, 0)
})

test('task actions pause, resume, cancel and retry using actual IDs', async t => {
  const task = { id: 'running-job', kind: 'download', origin: 'studio', state: 'running', createdAt: Date.now(), updatedAt: Date.now(), args: { url: 'https://example.com/a' }, progress: { percent: 1, bytes: 1024, total: 4096, speed: 512, eta: 6, phase: 'dl' } }
  const f = fixture(t, 'en', { tasks: [task] }); await tick()
  assert.equal(f.root.querySelector('.job-progress').value, 1, '1 means 1 percent')
  for (const action of ['pause', 'resume', 'cancel']) { f.root.querySelector(`[data-task-action=${action}]`).click(); await tick(); assert.equal(f.actions.at(-1).action, action) }
  f.root.querySelector('[data-filter=failed]').click(); f.root.querySelector('[data-task-action=retry]').click(); await tick()
  assert.equal(f.actions.at(-1).action, 'retry'); assert(f.actions.every(item => item.id === task.id))
})

test('library pagination appends actual rows and resets the query and type offset', async t => {
  const f = fixture(t, 'en', { pageSize: 1 }); await tick(); f.navigate('library')
  assert.equal(f.root.querySelectorAll('.asset-card').length, 1)
  f.root.querySelector('[data-load-more]').click(); await tick()
  assert.equal(f.root.querySelectorAll('.asset-card').length, 2)
  assert(f.calls.some(call => call.name === 'library' && call.input.offset === 1))
  f.root.querySelector('.library-page [data-filter=audio]').click(); await tick()
  const last = f.calls.filter(call => call.name === 'library').at(-1)
  assert.equal(last.input.type, 'audio'); assert.equal(last.input.offset, 0)
  assert.equal(f.root.querySelectorAll('.asset-card').length, 0)
})

test('URL handoff only prefills; probe displays real qualities without starting downloads', async t => {
  const f = fixture(t, 'en', { query: { url: 'https://example.com/handoff.mp4' } }); await tick()
  assert.equal(f.root.querySelector('.download-form input').value, 'https://example.com/handoff.mp4')
  assert.equal(f.starts.length, 0)
  f.root.querySelector('.probe-button').click(); await tick()
  assert.equal(f.starts.length, 0)
  assert(f.root.querySelector('.probe-result').textContent.includes('Probe title'))
  f.root.querySelector('.quality-list button').click()
  assert.equal(f.root.querySelector('select[name=resolution]').value, '576')
  f.navigate('browser'); f.change('input[name=browser-url]', 'https://example.com/manual.mp4'); await f.submit('.browser-page form')
  assert.equal(f.starts.length, 0); assert.equal(f.root.querySelector('.download-form input').value, 'https://example.com/manual.mp4')
})

test('preferences save complete values; assistant permission changes are explicit and logged tasks are real', async t => {
  const f = fixture(t, 'en', { origin: 'assistant' }); await tick(); f.navigate('settings')
  f.change('select[name=default-format]', 'mp3'); f.change('select[name=parallel]', '3'); await f.submit('.settings-form')
  assert.equal(f.preferences.format, 'mp3'); assert.equal(f.preferences.parallel, 3); assert.equal(f.preferences.assistant, false)
  f.navigate('assistant'); const toggle = f.root.querySelector('input[name=assistant-access]'); toggle.checked = true; toggle.dispatchEvent(new f.dom.window.Event('change')); await tick()
  assert.equal(f.preferences.assistant, true)
  assert.equal(f.root.querySelectorAll('[data-assistant-log] .job-card').length, 1)
  assert(!f.root.querySelector('.assistant-page').textContent.includes('Claude Desktop'))
})

test('available presets run on selected assets; custom recipes save validated steps and can be deleted', async t => {
  const f = fixture(t); await tick(); f.navigate('library'); f.root.querySelector('.asset-card').click(); await tick(); f.navigate('assistant')
  f.root.querySelector('.preset-card button').click(); await tick()
  assert.deepEqual(f.starts.at(-1), { kind: 'preset_run', args: { name: 'Audio', asset_id: 1 } })
  f.navigate('assistant'); f.change('input[name=preset-name]', 'Sample recipe'); await f.submit('.assistant-page details form')
  assert.equal(f.savedPresets.length, 1); assert.deepEqual(f.savedPresets[0].steps, [{ kind: 'convert', args: { format: 'mp4' } }])
  const custom = [...f.root.querySelectorAll('.preset-card')].find(node => node.querySelector('h3')?.textContent === 'Sample recipe')
  assert(custom); [...custom.querySelectorAll('button')].find(node => node.textContent === messages.en.deletePreset).click(); await tick()
  assert(![...f.root.querySelectorAll('.preset-card h3')].some(node => node.textContent === 'Sample recipe'))
})

test('onboarding derives progress from real state and skipping is persisted per Studio user/browser', async t => {
  const f = fixture(t); await tick()
  assert.equal(f.root.querySelector('.guide li[data-done=true]').textContent.includes(messages.en.onboardingTools), true)
  f.root.querySelector('.guide button').click()
  assert.equal(f.dom.window.localStorage.getItem('captae:onboarding:v1:7'), '1')
  assert([...f.root.querySelectorAll('.guide')].every(node => node.hidden))
  f.cleanup(); const cleanup = mount(f.root, f.ctx); t.after(cleanup); await tick()
  assert([...f.root.querySelectorAll('.guide')].every(node => node.hidden))
})

test('invalid ranges and credential-bearing URLs never start work; backend failures keep inputs usable', async t => {
  const f = fixture(t, 'en', { startError: 'Synthetic failure' }); await tick(); f.navigate('library'); f.root.querySelector('.asset-card').click(); await tick()
  f.change('select[name=kind]', 'trim'); f.change('input[name=startTime]', '10'); f.change('input[name=endTime]', '2'); await f.submit('.process-fields')
  assert.equal(f.starts.length, 0); assert(f.root.querySelector('.error-banner').textContent.includes(messages.en.invalidTime))
  f.change('select[name=kind]', 'convert'); await f.submit('.process-fields')
  assert.equal(f.notices.length, 0); assert(f.root.querySelector('.error-banner').textContent.includes('Synthetic failure'))
  assert(!f.root.querySelector('.process-fields button[type=submit]').disabled)
  f.root.querySelector('.download-form input').value = 'https://user:password@example.com/a'; await f.submit('.download-form'); assert.equal(f.starts.length, 0)
})

test('engine errors block the composer while speech limitations stay in settings and subtitle controls', async t => {
  const f = fixture(t, 'zh', { ready: false, statusMessage: 'Synthetic engine unavailable' }); await tick()
  assert(f.root.querySelector('.download-form button[type=submit]').disabled)
  assert.equal(f.root.querySelector('.download-page .notice').textContent, 'Synthetic engine unavailable')
  f.navigate('settings'); assert([...f.root.querySelectorAll('.settings-page .notice')].some(node => node.textContent === messages.zh.degraded))
})
