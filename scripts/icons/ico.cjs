/**
 * Writes a Windows .ico file from square images. The 256 px image is stored as PNG
 * (as Windows itself does), the smaller ones as 32-bit bitmaps, which every tool
 * reads (Explorer, the NSIS installer, the exe resource editor).
 *
 * images: [{ size, png: Buffer, rgba: Uint8Array (size * size * 4, not premultiplied) }]
 */
function encodeIco(images) {
  const entries = images.map((img) => (img.size >= 256 ? img.png : bitmap(img.size, img.rgba)))

  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type 1 = icon
  header.writeUInt16LE(images.length, 4)

  const directory = Buffer.alloc(16 * images.length)
  let offset = header.length + directory.length
  images.forEach((img, i) => {
    const at = i * 16
    const side = img.size >= 256 ? 0 : img.size // 0 means 256
    directory.writeUInt8(side, at) // width
    directory.writeUInt8(side, at + 1) // height
    directory.writeUInt8(0, at + 2) // no palette
    directory.writeUInt8(0, at + 3) // reserved
    directory.writeUInt16LE(1, at + 4) // colour planes
    directory.writeUInt16LE(32, at + 6) // bits per pixel
    directory.writeUInt32LE(entries[i].length, at + 8)
    directory.writeUInt32LE(offset, at + 12)
    offset += entries[i].length
  })
  return Buffer.concat([header, directory, ...entries])
}

/** One icon image as a 32-bit bitmap: header, BGRA rows bottom-up, 1-bit mask. */
function bitmap(size, rgba) {
  const maskRowBytes = Math.ceil(size / 32) * 4
  const pixels = Buffer.alloc(size * size * 4)
  const mask = Buffer.alloc(maskRowBytes * size)
  for (let row = 0; row < size; row++) {
    const srcRow = size - 1 - row // bitmaps are stored bottom-up
    for (let x = 0; x < size; x++) {
      const s = (srcRow * size + x) * 4
      const d = (row * size + x) * 4
      pixels[d] = rgba[s + 2]
      pixels[d + 1] = rgba[s + 1]
      pixels[d + 2] = rgba[s]
      pixels[d + 3] = rgba[s + 3]
      if (rgba[s + 3] === 0) mask[row * maskRowBytes + (x >> 3)] |= 0x80 >> (x & 7)
    }
  }
  const header = Buffer.alloc(40)
  header.writeUInt32LE(40, 0) // header size
  header.writeInt32LE(size, 4) // width
  header.writeInt32LE(size * 2, 8) // height: colour image + mask
  header.writeUInt16LE(1, 12) // planes
  header.writeUInt16LE(32, 14) // bits per pixel
  header.writeUInt32LE(0, 16) // no compression
  header.writeUInt32LE(pixels.length + mask.length, 20)
  return Buffer.concat([header, pixels, mask])
}

module.exports = { encodeIco }
