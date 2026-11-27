import bcrypt from 'bcryptjs'
import { bridgeQuery } from './_lib/bridge.js'
import { signOwner } from './_lib/auth.js'

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body) } catch { return {} }
  }
  return {}
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  try {
    const { username, password } = readBody(req)
    const rows = await bridgeQuery(
      'SELECT id, username, full_name, role, password FROM owner_users WHERE username = ?',
      [String(username || '')],
    )
    const user = rows[0]
    const valid = user && await bcrypt.compare(String(password || ''), String(user.password || ''))

    if (!valid) return res.status(401).json({ error: 'Invalid username or password.' })

    const owner = {
      id: user.id,
      name: user.full_name || user.username,
      role: user.role || 'admin',
    }
    return res.status(200).json({ token: signOwner(owner), owner })
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Login failed.' })
  }
}
