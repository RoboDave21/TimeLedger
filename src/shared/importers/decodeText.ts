import { decodeStatementBytes } from './sapStatement/decode'

/**
 * Turns the bytes of a text file into text: UTF-16 (little or big endian,
 * with byte order mark - Windows Notepad's "Unicode", used for umlauts),
 * otherwise UTF-8 (with or without byte order mark) or, when that is not
 * valid, Windows-1252. UTF-16 without a byte order mark is recognised by its
 * zero bytes. Pure, so the main process, the browser preview and tests share
 * it.
 */
export function decodeTextBytes(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return utf16(bytes.subarray(2), 'utf-16le')
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return utf16(bytes.subarray(2), 'utf-16be')
  const guess = guessUtf16(bytes)
  if (guess) return utf16(bytes, guess)
  return decodeStatementBytes(bytes)
}

function utf16(bytes: Uint8Array, encoding: 'utf-16le' | 'utf-16be'): string {
  return new TextDecoder(encoding).decode(bytes)
}

/**
 * Plain text in UTF-16 has a zero byte in every second place (Latin letters,
 * digits, umlauts): little endian at the odd places, big endian at the even.
 */
function guessUtf16(bytes: Uint8Array): 'utf-16le' | 'utf-16be' | null {
  const n = Math.min(bytes.length, 400) & ~1
  if (n < 4) return null
  let evenZeros = 0
  let oddZeros = 0
  for (let i = 0; i < n; i += 2) {
    if (bytes[i] === 0) evenZeros++
    if (bytes[i + 1] === 0) oddZeros++
  }
  const pairs = n / 2
  if (oddZeros > pairs * 0.4 && evenZeros < pairs * 0.1) return 'utf-16le'
  if (evenZeros > pairs * 0.4 && oddZeros < pairs * 0.1) return 'utf-16be'
  return null
}
