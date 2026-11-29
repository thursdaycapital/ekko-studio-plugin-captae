export function httpUrl(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > 8192) throw new Error('Enter a valid HTTP or HTTPS address')
  const url = new URL(input.trim())
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Only HTTP or HTTPS addresses without embedded credentials are allowed')
  }
  return url
}

export function studioBase(input) {
  const url = httpUrl(input)
  url.search = ''
  url.hash = ''
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  return url.href
}

export function workspaceLink(studio, source) {
  const url = new URL(studioBase(studio))
  const query = new URLSearchParams({url: httpUrl(source).href})
  url.hash = `/studio/plugins/captae/workbench?${query}`
  return url.href
}
