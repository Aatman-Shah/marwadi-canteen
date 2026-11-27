function config() {
  const url = process.env.CANTEEN_BRIDGE_URL
  const secret = process.env.CANTEEN_BRIDGE_SECRET
  const apiKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY

  if (!url || !secret || !apiKey) {
    throw new Error('Server config is missing: bridge URL, bridge secret, or Supabase publishable key.')
  }
  return { url, secret, apiKey }
}

async function callBridge(body) {
  const { url, secret, apiKey } = config()

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      'x-canteen-secret': secret,
    },
    body: JSON.stringify(body),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.error) {
    throw new Error(payload.detail || payload.error || `Bridge request failed (${response.status})`)
  }
  return payload
}

export async function bridgeQuery(sql, params = []) {
  const payload = await callBridge({ type: 'sql', sql, params })
  return payload.rows || []
}

export async function bridgeRpc(rpc, args = {}) {
  const payload = await callBridge({ type: 'rpc', rpc, args })
  return payload.result
}
