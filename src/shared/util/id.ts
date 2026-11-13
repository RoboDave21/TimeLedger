/** Generates ids for stored objects ("prj-k3f9x2ab"). */

interface CryptoLike {
  randomUUID?: () => string
}

function randomPart(): string {
  const c = (globalThis as { crypto?: CryptoLike }).crypto
  if (c && typeof c.randomUUID === 'function') {
    // 128 random bits as hex -> take 64 bits and write them in base 36.
    const hex = c.randomUUID().replace(/-/g, '').slice(0, 16)
    return BigInt(`0x${hex}`).toString(36).padStart(8, '0').slice(-10)
  }
  let s = ''
  while (s.length < 10) s += Math.floor(Math.random() * 36).toString(36)
  return s
}

/** Prefix + "-" + random base36, e.g. newId('prj') -> "prj-k3f9x2ab1c". */
export function newId(prefix: string): string {
  return `${prefix}-${randomPart()}`
}
