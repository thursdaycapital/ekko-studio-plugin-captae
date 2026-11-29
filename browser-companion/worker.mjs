import { workspaceLink } from './routes.mjs'

const sendId = 'send-to-captae'
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: sendId,
      title: '发送到 Captae · Send to Captae',
      contexts: ['page', 'link', 'video', 'audio', 'image'],
      documentUrlPatterns: ['http://*/*', 'https://*/*'],
    })
  })
})

async function send(source) {
  const {studioUrl} = await chrome.storage.local.get('studioUrl')
  if (!studioUrl) {
    await chrome.runtime.openOptionsPage()
    return
  }
  try {
    await chrome.tabs.create({url:workspaceLink(studioUrl, source)})
  } catch {
    // Pages such as chrome://settings cannot be handed to the media engine.
    await chrome.runtime.openOptionsPage()
  }
}

chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId !== sendId) return
  void send(info.srcUrl || info.linkUrl || info.pageUrl)
})
chrome.action.onClicked.addListener(tab => { void send(tab.url) })
