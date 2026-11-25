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
  let html = '<div class="brand"><span class="logo">TL</span>TimeLedger</div>'
  for (const [key, icon, label] of NAV) {
    const cls = ['nav', key === on ? 'on' : ''].join(' ')
    html += `<div class="${cls}"><svg class="i"><use href="#${icon}"/></svg>${label}</div>`
  }
  html += '<div class="grow"></div><div class="saved">✓ Gespeichert</div>'
  side.innerHTML = html
}

for (const chips of document.querySelectorAll('.chips')) {
  chips.outerHTML =
    '<span class="chip">Gleitzeit<b style="color:var(--color-success-fg)">+43,00 h</b></span>' +
    '<span class="chip">Urlaub<b style="color:var(--color-info-fg)">143,50 h</b></span>'
}
// screenshot mode (?only=...) runs at the end of index.html, after the clones and charts
