import { test } from 'node:test'
import assert from 'node:assert/strict'
import { workspaceLink, studioBase } from '../browser-companion/routes.mjs'

test('browser handoff opens the configured Studio route and encodes the selected source only in the fragment', () => {
  const media = 'https://media.example/video.mp4?token=sample&label=a#t=30'
  const link = new URL(workspaceLink('https://studio.example/workspace/?reload=1#/studio/plugins',media))
  assert.equal(link.origin,'https://studio.example')
  assert.equal(link.pathname,'/workspace/')
  assert.equal(link.search,'')
  assert.ok(link.hash.startsWith('#/studio/plugins/captae/workbench?'))
  assert.equal(new URLSearchParams(link.hash.split('?')[1]).get('url'),media)
})
test('browser handoff refuses unsafe URL types and embedded credentials', () => {
  for (const input of ['javascript:alert(1)', 'file:///tmp/media.mp4', 'https://user:password@example.com/']) {
    assert.throws(() => studioBase(input))
    assert.throws(() => workspaceLink('http://localhost:8748/',input))
  }
})
