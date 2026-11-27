async function request(method, action, { body, params = {} } = {}) {
  const url = new URL('/api/customer-data', window.location.origin)
  url.searchParams.set('action', action)
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    }
  })

  const options = { method, headers: { Accept: 'application/json' } }
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  const response = await fetch(url, options)
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.error) {
    throw new Error(payload.error || `Request failed (${response.status})`)
  }
  return payload
}

export function publicGet(action, params) {
  return request('GET', action, { params })
}

export function publicPost(action, body) {
  return request('POST', action, { body })
}
