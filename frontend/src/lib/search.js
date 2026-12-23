// Shared product search matching. Understands short forms a shopper types, such as
// "ps4", "ps 4", "playstation4", "play station 4" and common misspellings of "playstation".

const PLATFORM_WORDS = [
  [/\bplay\s*stat(?:ion|ion)?\b/g, 'playstation'],
  [/\bplaystion\b|\bplaystaion\b|\bplastation\b/g, 'playstation'],
  [/\bps\b/g, 'playstation'],
]

// Lowercase, fix platform spellings, and split letters from digits ("ps4" -> "playstation 4").
export function normalizeQuery(raw) {
  let s = raw.toLowerCase().trim()
  s = s.replace(/([a-z])(\d)/g, '$1 $2')
  for (const [pattern, replacement] of PLATFORM_WORDS) s = s.replace(pattern, replacement)
  return s.replace(/\s+/g, ' ').trim()
}

const compact = (s) => s.replace(/[^a-z0-9]/g, '')

// A product matches when the normalized query, or the same query with spaces removed, appears in its text.
export function productMatches(product, raw) {
  const q = normalizeQuery(raw)
  if (!q) return true
  const haystack = [product.name, product.shortName, product.brand, product.category, product.summary]
    .join(' ')
    .toLowerCase()
  const normalizedHaystack = normalizeQuery(haystack)
  return normalizedHaystack.includes(q) || compact(normalizedHaystack).includes(compact(q))
}
