export function normalizeUsername(value) {
  if (typeof value !== 'string' || value.length > 64) return null
  const username = value.trim().toLowerCase()
  return /^[a-z0-9][a-z0-9._-]{2,39}$/.test(username) ? username : null
}
