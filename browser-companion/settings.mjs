import { studioBase } from './routes.mjs'

const input = document.getElementById('studio')
const status = document.getElementById('status')
const {studioUrl} = await chrome.storage.local.get('studioUrl')
input.value = studioUrl ?? ''

document.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault()
  try {
    const studioUrl = studioBase(input.value)
    await chrome.storage.local.set({studioUrl})
    input.value = studioUrl
    status.textContent = '已保存 · Saved'
  } catch (error) {
    status.textContent = `地址无效 · ${error.message}`
  }
})
