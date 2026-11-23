/**
 * Fictitious SAP bookings exports (the list of what was booked in SAP, one
 * line per receiver) in exactly the shape SAP writes them: tab-separated,
 * line number, two org numbers, receiver, hours right-aligned in German
 * format, unit, personnel number, the free booking text, an EUR amount,
 * "EUR", a number; CRLF and blank lines at the end. For tests and the
 * browser preview. All numbers are made up.
 */

export interface SapBookingsSampleRow {
  code: string
  /** As SAP prints it: "30", "42,500", "1.234,5", "2,5-". */
  hours: string
  unit?: string
  text?: string
}

export function sapBookingsText(
  rows: readonly SapBookingsSampleRow[],
  options: { personnelNo?: string; text?: string } = {}
): string {
  const personnelNo = options.personnelNo ?? '00001234'
  const lines = rows.map((r, i) =>
    [
      String(i + 1).padStart(4, '0'),
      '1000',
      '20010000',
      r.code,
      r.hours.padStart(12, ' '),
      r.unit ?? 'H',
      personnelNo,
      r.text ?? options.text ?? 'Muster: Oktober 2026',
      '1.234,56'.padStart(14, ' '),
      'EUR',
      '1'
    ].join('\t')
  )
  return [...lines, '', '', ''].join('\r\n')
}

/**
 * A month export for the browser preview's demo projects: sub-positions of
 * "Cooling Water North", a new one of "Hall 7 Extension", "Cooling Tower
 * East" written without its "M" (archived: becomes active), an offer, a
 * training line on the cost center, a correction line, and two receivers the
 * demo does not know.
 */
export function demoSapBookingsText(text = 'Muster: Oktober 2026'): string {
  return sapBookingsText(
    [
      { code: 'AF100700.3.00.07', hours: '48,000' },
      { code: 'AF100700.3.00.05.02', hours: '12,500' },
      { code: 'AF100800.3.00.09', hours: '6,25' },
      { code: 'AF100900.3.00.07', hours: '9,5' },
      { code: 'OF300100.001', hours: '18,750' },
      { code: 'OF300100.001', hours: '2,5-' },
      { code: '4711', hours: '4', text: `${text} - Training` },
      { code: 'AF100977.3.00.07', hours: '10' },
      { code: 'AG100940.001', hours: '7,5' }
    ],
    { text }
  )
}
