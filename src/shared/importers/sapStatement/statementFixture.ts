/**
 * A fictitious SAP time statement for the parser and comparison tests: two
 * periods (Oct and Nov 2026), the November period over two pages, with
 * multi-line days, labels, a public holiday, vacation, sick leave, an unknown
 * whole-day label, two transfers, wage types, broken lines and a day without
 * figures. The figures are consistent with the default time rules; "Ist.o.pRZ"
 * is the worked time without the frame cut and without the doctor's visit
 * (04.11. has a doctor's visit, 06.11. starts before the frame time). Name and
 * numbers are invented (Jane Doe, 1234, cost center 4711).
 */
export const STATEMENT_FIXTURE = `                                   Zeitnachweisliste
                                   =================
      gedruckt am:          05.12.2026                                Seite:   1
      Mitarbeiter   :       00001234  Doe Jane
      Sachbearbeiter:           ABC
      Personalbereich  :    100A                    Personalteilbereich: 01
      Mitarbeitergruppe:    1                       Mitarbeiterkreis   : AB
      Kostenstelle        : 4711                    AZPRegel:            GLEITZT.
      Auswertungszeitraum       01.10.2026   31.10.2026

                                   Einzelergebnisse
                                   ================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %
      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei   pfl.   frei   pfl.   frei  TAZP KuStd.
      ---------------------------------------------------------------------------------------------------------------
      26  Nat.MA nicht anwesend           8,50   8,50          0,00                                            GNMD
      27  Di          07:30 12:00  4,50
                      12:30 16:00  3,50   8,50   8,00   8,00   0,50-                                           GNMD
      28  Urlaub                          8,50   8,50          0,00                                            GNMD
      29  Do          07:00 11:30  4,50
                      12:00 17:00  5,00   8,50   9,50   9,50   4,00-                                           GNMD
      30  Homeoffice  07:00 12:00  5,00   4,50   5,00   5,00   0,50                                            GNFR
          Wochensumme                    38,50  39,50  22,50   4,00-


                                   Summenübersicht
                                   ===============
      GLZ-Saldo Vorperiode           10,00     3630 MA pfl.            0,00    2150 Nachtschichtzul     0,00
      Anwesenheit                    22,50     3710 MA frei            0,00    2320 Bereitschaft        0,00
      Abwesenheit                    17,00     3650 Üstd. 50 % pfl.    0,00         Ersatzruhe          0,00
      Sollarbeitszeit                38,50     3660 Üstd. 50 % frei    0,00         Ersatzruhe Konsum   0,00
      Überstunden                     0,00     3690 Üstd.100 % pfl.    0,00
      Korrektur/Pauschale             0,00     3680 Üstd.100 % frei    0,00    nicht gen. Üstd.         0,00
      GLZ-Saldo akt. Periode          6,00    0,00                             Resturlaub                150,00
      KUA STD.                        0,00

                             Zeitumbuchungen
|Beginn      Ende        Zeitumbuchungsart              Anzahl
 29.10.2026 29.10.2026  0005 Umbuchung: GLZ-Saldo          5,00-

                                   Zeitlohnarten
.
0KZV Kernzeitverletzung       27.10.2026       0,25
9H01 C-19 HO-Tage             30.10.2026       1,00
                                   Zeitnachweisliste
                                   =================
      gedruckt am:          05.12.2026                                Seite:   2
      Mitarbeiter   :       00001234  Doe Jane
      Sachbearbeiter:           ABC
      Personalbereich  :    100A                    Personalteilbereich: 01
      Mitarbeitergruppe:    1                       Mitarbeiterkreis   : AB
      Kostenstelle        : 4711                    AZPRegel:            GLEITZT.
      Auswertungszeitraum       01.11.2026   30.11.2026

                                   Einzelergebnisse
                                   ================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %
      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei   pfl.   frei   pfl.   frei  TAZP KuStd.
      ---------------------------------------------------------------------------------------------------------------
      02  Mo          07:40 16:20  8,67   8,50   8,17   8,17   0,33-                                           GNMD
      03  Di          07:30 11:40  4,17
                      12:10 16:30  4,33   8,50   8,50   8,50   0,00                                            GNMD
      04  Mi          07:05 08:00  0,92
          Arztbesuch  08:00 08:30  0,50
                      08:30 12:15  3,75
          Homeoffice  13:30 16:30  3,00   8,50   8,17   7,67   0,33-                                           GNMD
      05  Krank                           8,50   8,50          0,00                                            GNMD
                                   Zeitnachweisliste
                                   =================
      gedruckt am:          05.12.2026                                Seite:   3
      Mitarbeiter   :       00001234  Doe Jane
      Sachbearbeiter:           ABC
      Personalbereich  :    100A                    Personalteilbereich: 01
      Mitarbeitergruppe:    1                       Mitarbeiterkreis   : AB
      Kostenstelle        : 4711                    AZPRegel:            GLEITZT.
      Auswertungszeitraum       01.11.2026   30.11.2026

                                   Einzelergebnisse
                                   ================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %
      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei   pfl.   frei   pfl.   frei  TAZP KuStd.
      ---------------------------------------------------------------------------------------------------------------
      06  Homeoffice  06:40 12:40  6,00
          Homeoffice  13:20 14:00  0,67   4,50   6,58   6,67   2,08                                            GNFR
          Wochensumme                    38,50  39,92  31,01   1,42

      09  Zeitausgle  08:30 09:15  0,75
          Homeoffice  09:15 17:45  8,50   8,50   8,00   8,00   0,50-                                           GNMD
      10  Dienstreis                      8,50   8,50          0,00                                            GNMD
      11  Mi          07:20 11:35  4,25
          Homeoffice  25:10 26:00  0,83
          ?? kaputt ??
                      12:05 17:45  5,67   8,50   9,92   9,92   8,58-                                           GNMD
      12  Do
          Wochensumme                    25,50  26,42  17,92   9,08-


                                   Summenübersicht
                                   ===============
      GLZ-Saldo Vorperiode            6,00     3630 MA pfl.            0,00    2150 Nachtschichtzul     0,00
      Anwesenheit                    56,00     3710 MA frei            0,00    2320 Bereitschaft        0,00
      GLZ-Saldo akt. Periode          1,66-   0,00                             Resturlaub                150,00

                             Zeitumbuchungen
|Beginn      Ende        Zeitumbuchungsart              Anzahl
 11.11.2026 11.11.2026  0005 Umbuchung: GLZ-Saldo         10,00-

                                   Zeitlohnarten
.
0KZV Kernzeitverletzung       06.11.2026       0,18
XXXX ohne Datum                                1,00
Anzahl der selektierten Personalnummern              :                          1
`
