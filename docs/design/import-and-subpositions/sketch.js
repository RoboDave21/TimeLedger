// Static sketches only: fills the repeated sidebar and top-bar chips, and the
// screenshot mode (?only=<frame id> shows that one frame alone).
const NAV = [
  ['timesheet', 'i-cal', 'Stundenerfassung'],
  ['booking', 'i-book', 'SAP-Buchung'],
  ['insights', 'i-chart', 'Auswertung'],
  ['projects', 'i-folder', 'Projekte'],
  ['import', 'i-import', 'Import'],
  ['check', 'i-checklist', 'Prüfen'],
  ['settings', 'i-gear', 'Einstellungen']
]

for (const side of document.querySelectorAll('aside.side')) {
  const on = side.dataset.on
  const markNew = side.dataset.new
  const hide = side.dataset.hide
  let html = '<div class="brand"><span class="logo">TL</span>TimeLedger</div>'
  for (const [key, icon, label] of NAV) {
    if (key === hide) continue
    const cls = ['nav', key === on ? 'on' : '', key === markNew ? 'mark' : ''].join(' ')
    const tag = key === markNew ? '<span class="tag">NEU</span>' : ''
    html += `<div class="${cls}"><svg class="i"><use href="#${icon}"/></svg>${label}${tag}</div>`
  }
  html += '<div class="grow"></div><div class="saved">✓ Gespeichert</div>'
  side.innerHTML = html
}

for (const chips of document.querySelectorAll('.chips')) {
  chips.outerHTML =
    '<span class="chip">Gleitzeit<b style="color:var(--color-success-fg)">+8,94 h</b></span>' +
    '<span class="chip">Urlaub<b style="color:var(--color-info-fg)">143,50 h</b></span>'
}

const only = new URLSearchParams(location.search).get('only')
if (only) {
  const el = document.getElementById(only)
  const page = document.querySelector('.page')
  page.innerHTML = ''
  page.appendChild(el)
  document.body.classList.add('only')
}
