import { publicGet } from './publicApi.js'

export async function fetchMenu({ search = '', category = 'all', vegOnly = false } = {}) {
  return publicGet('menu', {
    search,
    category,
    vegOnly: vegOnly ? '1' : '0',
  })
}

export function imageUrl(id, updatedAt = '') {
  const version = updatedAt ? `&v=${encodeURIComponent(updatedAt)}` : ''
  return `/api/image?id=${encodeURIComponent(id)}${version}`
}
