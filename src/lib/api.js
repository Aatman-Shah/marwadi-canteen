const TOKEN_KEY = 'cc_owner_token'
const OWNER_KEY = 'cc_owner'

function tokenPayload() {
  const token = ownerToken()
  if (!token) return null
  try {
    const body = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')
    const padded = body + '='.repeat((4 - (body.length % 4)) % 4)
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

function ownerSessionValid() {
  const payload = tokenPayload()
  return Boolean(payload && payload.typ === 'owner' && payload.exp && payload.exp > Date.now())
}

function readOwner() {
  if (!ownerSessionValid()) {
    clearOwnerSession()
    return null
  }
  try {
    const raw = localStorage.getItem(OWNER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveOwnerSession({ token, owner }) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(OWNER_KEY, JSON.stringify(owner))
}

function clearOwnerSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(OWNER_KEY)
}

function ownerToken() {
  return localStorage.getItem(TOKEN_KEY)
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  const token = ownerToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`/api/${path}`, { ...options, headers })
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && path !== 'owner-login') {
      clearOwnerSession()
      if (window.location.pathname.startsWith('/owner')) {
        window.location.assign('/owner/login')
      }
    }
    throw new Error(payload.error || `Request failed (${response.status})`)
  }
  return payload
}

export const ownerApi = {
  readOwner,

  async login(username, password) {
    const payload = await request('owner-login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    saveOwnerSession(payload)
    return payload.owner
  },

  logout: clearOwnerSession,

  get(view) {
    return request(`owner-data?view=${encodeURIComponent(view)}`)
  },

  post(action, body = {}) {
    return request('owner-data', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
    })
  },
}
