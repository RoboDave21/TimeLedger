/**
 * Fictitious SAP time statements (Jane Doe, 1234, cost center 4711 - all
 * invented) for newer prints of old months:
 *
 * REPRINT_FIXTURE: January 2019 reprinted on 27.11.2026 (new layout): public
 * holidays with only their short name ("Neuj", "Hl.3" on a Sunday without
 * target), the whole-day labels "Präsenz-/Z", "Absond. Co", "Seminar/Ku",
 * "Sonst. KV-", "Corona ohn" (SAP credits the target), "Unbez.Url" (not
 * credited) - and "Resturlaub 0,00": SAP does not reprint old vacation balances.
 *
 * THEN_FIXTURE: December 2018 and January 2019 as printed back then (old
 * layout): "Hlga", "1.We", "2.We", "Silv" in December, "NeujMA nicht anwesend",
 * and a day labelled only "Mo" without stampings on 7 Jan; with the real
 * remaining vacation.
 */
const HEADER = (
  printed: string,
  period: string
): string => `                                   Zeitnachweisliste
                                   =================
      gedruckt am:          ${printed}                                Seite:   1
      Mitarbeiter   :       00001234  Doe Jane
      Kostenstelle        : 4711                    AZPRegel:            GLEITZT.
      Auswertungszeitraum       ${period}
`
const NEW_COLUMNS =
  '      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei   pfl.   frei   pfl.   frei  TAZP KuStd.'
const OLD_COLUMNS =
  '      Tag Text        Beguz Enduz  erf.  Sollz  Rahmz   Glz    pfl.   frei   pfl.   frei   pfl.   frei  TAZP'
const RULE = '      ' + '-'.repeat(111)
const DAYS_TITLE = `                                   Einzelergebnisse
                                   ================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %`

const SUMMARY = (start: string, end: string, vacation: string): string => `
                                   Summenübersicht
                                   ===============
      GLZ-Saldo Vorperiode     ${start.padStart(12)}     3630 MA pfl.            0,00
      GLZ-Saldo akt. Periode   ${end.padStart(12)}    0,00                             Resturlaub       ${vacation.padStart(12)}

                             Zeitumbuchungen
|Beginn      Ende        Zeitumbuchungsart              Anzahl

                                   Zeitlohnarten
.
`

export const REPRINT_FIXTURE = `${HEADER('27.11.2026', '01.01.2019   31.01.2019')}
${DAYS_TITLE}
${NEW_COLUMNS}
${RULE}
      01  Neuj                            8,50   8,50          0,00                                            GNMD
      02  Mi          07:30 12:00  4,50
                      12:30 16:30  4,00   8,50   8,50   8,50   0,00                                           GNMD
      06  Hl.3                            0,00   0,00          0,00                                            FREI
      07  Präsenz-/Z                      8,50   8,50          0,00                                            GNMD
      08  Absond. Co                      8,50   8,50          0,00                                            GNMD
      09  Seminar/Ku                      8,50   8,50          0,00                                            GNMD
      10  Sonst. KV-                      8,50   8,50          0,00                                            GNMD
      11  Corona ohn                      4,50   4,50          0,00                                            GNFR
      14  Unbez.Url                       8,50   0,00          8,50-                                           GNMD
${SUMMARY('12,00', '3,50', '0,00')}Anzahl der selektierten Personalnummern              :                          1
`

export const THEN_FIXTURE = `${HEADER('04.01.2019', '01.12.2018 - 31.12.2018')}
${DAYS_TITLE}
${OLD_COLUMNS}
${RULE}
      24  Hlga                            8,50   8,50   0,00                                            GNMD
      25  1.We                            8,50   8,50   0,00                                            GNMD
      26  2.We                            8,50   8,50   0,00                                            GNMD
      27  Do          07:30 12:00  4,50
                      12:30 16:30  4,00   8,50   8,50   0,00                                            GNMD
      31  Silv                            8,50   8,50   0,00                                            GNMD
${SUMMARY('12,00', '12,00', '160,00')}${HEADER('05.02.2019', '01.01.2019 - 31.01.2019')}
${DAYS_TITLE}
${OLD_COLUMNS}
${RULE}
      01  NeujMA nicht anwesend           8,50   8,50   0,00                                            GNMD
      02  Mi          07:30 12:00  4,50
                      12:30 16:30  4,00   8,50   8,50   0,00                                            GNMD
      07  Mo                              8,50   8,50   0,00                                            GNMD
${SUMMARY('12,00', '3,50', '152,00')}Anzahl der selektierten Personalnummern              :                          1
`
