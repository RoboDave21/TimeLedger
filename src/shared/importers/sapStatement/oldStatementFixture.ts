/**
 * Fictitious SAP time statements in the older shapes (Jane Doe, 1234, cost
 * center 4711 - all invented), for the parser and history-analysis tests.
 *
 * OLD_LAYOUT_FIXTURE: March 2019, period with a dash, the old column layout
 * ("Rahmz" = credited time, no "Ist.o.pRZ"), a day cut after the frame end,
 * business trip / passive travel / training / "DR" labels, a free Saturday,
 * and a "Vorläufige Einzelergebnisse" section (printed before the month end)
 * whose week total also holds the final days of that week.
 *
 * SHORT_TIME_FIXTURE: April 2020 in the new layout with a dash, a holiday,
 * short-time work days ("Do  MA nicht anwesend"), an overnight stamping that
 * ends before it starts, the "KUA Kurzarbeit" status line and "KUA STD.".
 */
const HEADER = (
  printed: string,
  period: string,
  page = 1
): string => `                                   Zeitnachweisliste
                                   =================
      gedruckt am:          ${printed}                                Seite:   ${page}
      Mitarbeiter   :       00001234  Doe Jane
      Kostenstelle        : 4711                    AZPRegel:            GLEITZT.
      Auswertungszeitraum       ${period}
`

const OLD_COLUMNS =
  '      Tag Text        Beguz Enduz  erf.  Sollz  Rahmz   Glz    pfl.   frei   pfl.   frei   pfl.   frei  TAZP'
const NEW_COLUMNS =
  '      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei   pfl.   frei   pfl.   frei  TAZP KuStd.'
const RULE = '      ' + '-'.repeat(111)

export const OLD_LAYOUT_FIXTURE = `${HEADER('22.03.2019', '01.03.2019 - 31.03.2019')}
                                   Einzelergebnisse
                                   ================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %
${OLD_COLUMNS}
${RULE}
      18  Mo          07:40 11:43  4,05
                      12:39 16:53  4,23   8,50   8,28   0,22-                                           GNMD
      19  Di          07:00 11:30  4,50
                      12:00 19:30  7,50   8,50  11,50   3,00                                            GNMD
      20  Dienstreis  07:00 12:00  5,00
          Passive RZ  12:30 15:00  2,50   8,50   7,50   1,00-                                           GNMD
      21  Seminar/Ku                      8,50   8,50   0,00                                            GNMD
      22  DR          08:00 12:00  4,00   4,50   4,00   0,50-                                           GNFR
      23  Sa                              0,00   0,00   0,00                                            FREI
          Wochensumme                    38,50  39,78   1,28

      25  Mo          07:30 12:00  4,50
                      12:30 16:30  4,00   8,50   8,50   0,00                                            GNMD
      26  Di          07:15 12:15  5,00
          Dienstreis  12:45 16:45  4,00   8,50   9,00   0,50                                            GNMD

                                   Vorläufige Einzelergebnisse
                                   ===========================
${OLD_COLUMNS}
${RULE}
      27  Mi          07:30 16:00  8,50   8,50   8,00   0,50-                                           GNMD
      28  Zeitausglei          07:30,16:3 8,50   0,00   8,50-
          Wochensumme                    34,00  25,50   8,50-


                                   Summenübersicht
                                   ===============
      GLZ-Saldo Vorperiode           12,00     3630 MA pfl.            0,00
      GLZ-Saldo akt. Periode          4,78    0,00                             Resturlaub                160,00

                             Zeitumbuchungen
|Beginn      Ende        Zeitumbuchungsart              Anzahl

                                   Zeitlohnarten
.
Anzahl der selektierten Personalnummern              :                          1
`

export const SHORT_TIME_FIXTURE = `${HEADER('05.05.2020', '01.04.2020 - 30.04.2020')}
                                   Einzelergebnisse
                                   ================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %
${NEW_COLUMNS}
${RULE}
      13  OsteMA nicht anwesend           8,50   8,50          0,00                                            GNMD
      14  Di          07:30 12:00  4,50
                      12:30 16:30  4,00   8,50   8,50   8,50   0,00                                            GNMD
      15  Mi          20:15 02:10  5,92   8,50   0,00  12,00   8,50-                                           GNMD
      16  Do  MA nicht anwesend           8,50   0,00          8,50-                                           GNMD
      17  Fr  MA nicht anwesend           4,50   0,00          4,50-                                           GNFR
          Wochensumme                    38,50  17,00  20,50  21,50-


                                   Summenübersicht
                                   ===============
      GLZ-Saldo Vorperiode           40,00     3630 MA pfl.            0,00
      GLZ-Saldo akt. Periode         18,50    0,00                             Resturlaub                200,00
      KUA STD.                       13,00

                             Zeitumbuchungen
|Beginn      Ende        Zeitumbuchungsart              Anzahl
 01.04.2020 31.12.9999  KUA  Kurzarbeit                    1,00

                                   Zeitlohnarten
.
Anzahl der selektierten Personalnummern              :                          1
`
