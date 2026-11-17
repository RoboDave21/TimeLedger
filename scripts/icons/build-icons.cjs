/**
 * Renders the app icon from its SVG drawings in build/ into PNG files and the
 * multi-size Windows icon build/icon.ico. Run with: npm run icons
 *
 * Electron (already a dev dependency) is used as the SVG renderer, in a hidden
 * window with its own temporary userData folder, so no extra package is needed and
 * the real app is never touched. See docs/DESIGN.md ("App icon").
 */
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { encodeIco } = require('./ico.cjs')

const BUILD_DIR = path.join(__dirname, '..', '..', 'build')
const PNG_DIR = path.join(BUILD_DIR, 'icons')
/**
 * Sizes inside icon.ico. Windows picks one per place and display scaling: 16/32/48 at
 * 100 %, 20/40 at 125 %, 24/48 at 150 %, 32/64 at 200 % (title bar, taskbar, Explorer).
 */
const ICO_SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256]
/** Pixel-tuned drawings for the small sizes; every other size comes from icon.svg. */
const SOURCE_FOR_SIZE = {
  16: 'icon-16.svg',
  20: 'icon-20.svg',
  24: 'icon-24.svg',
  32: 'icon-16.svg',
  40: 'icon-20.svg'
}
const MAIN_SOURCE = 'icon.svg'
/** build/icon.png: the large single image (installer tools, other platforms). */
const LARGE_PNG_SIZE = 512

app.setPath('userData', path.join(os.tmpdir(), 'timeledger-icon-build'))
app.disableHardwareAcceleration()
app.commandLine.appendSwitch('force-color-profile', 'srgb')

/** Draws one SVG at one size on a canvas; returns the PNG and the raw RGBA pixels. */
async function render(win, svgFile, size) {
  const svg = fs.readFileSync(path.join(BUILD_DIR, svgFile))
  const url = 'data:image/svg+xml;base64,' + svg.toString('base64')
  const result = await win.webContents.executeJavaScript(`(async () => {
    const img = new Image()
    img.src = ${JSON.stringify(url)}
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = ${size}
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, ${size}, ${size})
    return {
      png: canvas.toDataURL('image/png'),
      rgba: Array.from(ctx.getImageData(0, 0, ${size}, ${size}).data)
    }
  })()`)
  return {
    size,
    png: Buffer.from(result.png.split(',')[1], 'base64'),
    rgba: Uint8Array.from(result.rgba)
  }
}

async function main() {
  const win = new BrowserWindow({ show: false })
  await win.loadURL('data:text/html,<!doctype html><title>icons</title>')
  fs.mkdirSync(PNG_DIR, { recursive: true })

  const images = []
  for (const size of ICO_SIZES) {
    const image = await render(win, SOURCE_FOR_SIZE[size] ?? MAIN_SOURCE, size)
    fs.writeFileSync(path.join(PNG_DIR, `icon-${size}.png`), image.png)
    images.push(image)
  }
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), encodeIco(images))

  const large = await render(win, MAIN_SOURCE, LARGE_PNG_SIZE)
  fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), large.png)

  console.log(
    `Icons written: build/icon.ico (${ICO_SIZES.join(', ')} px), build/icon.png (${LARGE_PNG_SIZE} px), build/icons/*.png`
  )
}

app
  .whenReady()
  .then(main)
  .then(() => app.quit())
  .catch((error) => {
    console.error(error)
    app.exit(1)
  })
