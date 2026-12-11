/** Query parameters that only exist to track clicks. */
const TRACKING =
  /^(utm_[a-z_]+|fbclid|gclid|gclsrc|gbraid|wbraid|dclid|msclkid|yclid|twclid|ttclid|mc_cid|mc_eid|igshid|igsh|_hsenc|_hsmi|__hssc|__hstc|__hsfp|hsctatracking|vero_id|vero_conv|oly_anon_id|oly_enc_id|mkt_tok|ref_src|ref_url|s_cid|_openstat|wt_mc|ml_subscriber|ml_subscriber_hash|rb_clickid|epik)$/i

const YOUTUBE_ONLY = /^(si|pp|feature)$/i

export const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** What to show as the "site" of a bookmark. */
export const siteLabel = (url: string): string => {
  const host = hostOf(url)
  if (host) return host
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url)?.[1]?.toLowerCase()
  return scheme === 'javascript' ? 'bookmarklet' : (scheme ?? '')
}

/** Only these may become a clickable link. Bookmarklets are kept but never run here. */
export const isOpenable = (url: string): boolean => /^(https?|ftp):\/\//i.test(url)

/** Removes tracking parameters and leaves every other character of the link alone. */
export const stripTracking = (url: string): string => {
  const queryAt = url.indexOf('?')
  if (queryAt < 0 || !/^https?:/i.test(url)) return url
  const hashFirst = url.indexOf('#')
  if (hashFirst >= 0 && hashFirst < queryAt) return url
  const base = url.slice(0, queryAt)
  const query = url.slice(queryAt + 1, hashFirst < 0 ? undefined : hashFirst)
  const hash = hashFirst < 0 ? '' : url.slice(hashFirst)
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hostOf(url))

  const pairs = query.split('&')
  const kept = pairs.filter((pair) => {
    const name = pair.split('=')[0] ?? ''
    return !TRACKING.test(name) && !(youtube && YOUTUBE_ONLY.test(name))
  })
  if (kept.length === pairs.length) return url
  return base + (kept.length ? `?${kept.join('&')}` : '') + hash
}

/** Two links with the same key point at the same page. */
export const urlKey = (url: string): string => {
  let parsed: URL
  try {
    parsed = new URL(stripTracking(url))
  } catch {
    return url.trim()
  }
  if (!/^https?:$/.test(parsed.protocol)) return url.trim()
  parsed.searchParams.sort()
  // A "#/route" or "#!route" is a real page in some apps; any other # is a spot on the page.
  const hash = /^#[!/]/.test(parsed.hash) ? parsed.hash : ''
  const host = parsed.host.replace(/^www\./, '')
  return host + parsed.pathname.replace(/\/+$/, '') + parsed.search + hash
}

/** Accepts what people type ("example.com") and returns a usable link, or '' if it is not one. */
export const tidyUrl = (input: string): string => {
  const text = input.trim()
  const hostAndPort = /^[^/:]+:\d+(\/|$)/.test(text)
  if (/^[a-z][a-z0-9+.-]*:/i.test(text) && !hostAndPort) return text
  if (/^[^\s/]+\.[^\s/]{2,}/.test(text) || /^localhost\b/.test(text)) return `https://${text}`
  return ''
}
