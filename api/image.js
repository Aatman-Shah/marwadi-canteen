import { bridgeQuery } from './_lib/bridge.js'

function decodeImage(value) {
  if (!value) return null
  if (typeof value === 'string') return Buffer.from(value, 'base64')
  if (value.__binary_base64) return Buffer.from(value.__binary_base64, 'base64')
  if (value instanceof Uint8Array) return Buffer.from(value)
  if (Array.isArray(value)) return Buffer.from(value)
  return null
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const id = Number(req.query.id)
  if (!id) return res.status(400).json({ error: 'Missing image id.' })

  try {
    const rows = await bridgeQuery(
      'SELECT image_data, image_mime FROM menu_items WHERE id = ?',
      [id],
    )
    const bytes = decodeImage(rows[0]?.image_data)
    if (!bytes) return res.status(404).json({ error: 'Image not found.' })

    res.setHeader('Content-Type', rows[0]?.image_mime || 'image/jpeg')
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    return res.status(200).send(bytes)
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Image request failed.' })
  }
}
