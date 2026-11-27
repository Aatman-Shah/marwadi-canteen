import crypto from 'node:crypto'

const OWNER_AGE_MS = 8 * 60 * 60 * 1000
const RECEIPT_AGE_MS = 30 * 60 * 1000

function secret() {
  const value = process.env.OWNER_AUTH_SECRET
  if (!value) throw new Error('OWNER_AUTH_SECRET is not configured.')
  return value
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function sign(body) {
  return crypto.createHmac('sha256', secret()).update(body).digest('base64url')
}

function tokenFor(payload) {
  const body = encode(payload)
  return `${body}.${sign(body)}`
}

function readToken(token) {
  if (!token || typeof token !== 'string') return null
  const [body, signature] = token.split('.')
  if (!body || !signature) return null

  const expected = sign(body)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (!payload.exp || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function signOwner(owner) {
  return tokenFor({
    typ: 'owner',
    id: owner.id,
    name: owner.name,
    role: owner.role,
    exp: Date.now() + OWNER_AGE_MS,
  })
}

export function verifyOwner(token) {
  const payload = readToken(token)
  return payload && payload.typ === 'owner' ? payload : null
}

export function signReceipt(orderId, phone) {
  return tokenFor({
    typ: 'receipt',
    order_id: Number(orderId),
    phone: String(phone || ''),
    exp: Date.now() + RECEIPT_AGE_MS,
  })
}

export function verifyReceipt(token) {
  const payload = readToken(token)
  return payload && payload.typ === 'receipt' ? payload : null
}

export function getOwnerFromRequest(req) {
  const header = req.headers.authorization || ''
  const token = header.replace(/^Bearer\s+/i, '').trim()
  return verifyOwner(token)
}
