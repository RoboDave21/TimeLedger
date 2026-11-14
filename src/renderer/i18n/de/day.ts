/** German texts about one day: the day panel and the sentences of the timesheet logic. */
import type { Messages } from '../types'

export const day: Messages['day'] = {
  panel: {
    previous: 'Vorheriger Tag',
    next: 'Nächster Tag',
    clearDay: 'Tag leeren',
    clearTitle: '{date} leeren?',
    clearMessage:
      'Entfernt die Zeiten, die Abwesenheit, manuell eingetragene Arbeitsstunden und die Notiz dieses Tages.',
    keepsProjectHours: 'Die Projektstunden ({hours} h) bleiben erhalten.',
    noProjectHours: 'An diesem Tag gibt es keine Projektstunden.'
  },
  times: {
    title: 'Zeiten',
    none: 'Keine Zeiten erfasst.',
    add: 'Zeitraum hinzufügen',
    copyPrevious: 'Zeiten vom vorigen Arbeitstag übernehmen',
    noEarlierDay: 'Kein früherer Tag mit Zeiten im letzten Monat',
    copied: 'Zeiten von {date} übernommen',
    start: 'Zeitraum {n} Beginn',
    end: 'Zeitraum {n} Ende',
    kind: 'Zeitraum {n} Art',
    note: 'Zeitraum {n} Notiz',
    remove: 'Zeitraum {n} entfernen',
    openEnd: 'offen',
    notePlaceholder: 'Notiz'
  },
  absence: {
    title: 'Abwesenheit',
    partOfDay: 'Nur ein Teil des Tages',
    wholeDayHint: 'Leer = der ganze Tag (die Sollstunden des Tages).',
    hoursHint: 'Stunden, die die Abwesenheit abdeckt; der Rest kommt aus den Zeiten.',
    wholeDay: 'ganzer Tag',
    hoursField: '{type}: Stunden für einen Teil des Tages (leer = ganzer Tag)',
    severalDays: 'Mehrere Tage...',
    until: 'Bis',
    apply: 'Für diese Tage eintragen',
    rangeHint:
      'Ab {date}. Wochenenden und Feiertage werden übersprungen; Zeiten und Projektstunden bleiben.',
    rangeBefore: 'Wähle {date} oder einen späteren Tag.',
    rangeTooLong: 'Höchstens {days} Tage auf einmal - wähle {date} oder früher.',
    rangeDone: '{type}: {count} Tage eingetragen (Wochenenden und Feiertage übersprungen)',
    rangeDoneOne: '{type}: 1 Tag eingetragen (Wochenenden und Feiertage übersprungen)',
    rangeNone: 'Keine Arbeitstage in diesem Zeitraum - nichts eingetragen',
    undo: 'Rückgängig'
  },
  result: {
    title: 'Ergebnis',
    clocked: 'Gestempelte Zeit',
    outsideFrame: 'Gestrichen (außerhalb der Rahmenzeit)',
    breakDeducted: 'Pause abgezogen',
    credited: 'Laut Regeln angerechnet',
    overrideLabel: 'Das Zeiterfassungssystem hat etwas anderes angerechnet? Hier eintragen',
    overrideField: 'Ist-Stunden laut Zeiterfassungssystem (leer = Regelergebnis)',
    backToRules: 'Zurück zum Regelergebnis',
    doctor: 'Arztbesuch (keine Arbeitszeit)',
    afterAbsences: ' (nach Abwesenheiten)',
    flextimeChange: 'Änderung Gleitzeitsaldo',
    assigned: 'Projekten zugewiesen'
  },
  note: {
    title: 'Notiz',
    placeholder: 'Kommentar zu diesem Tag',
    label: 'Notiz zu diesem Tag'
  },
  texts: {
    homeOffice: '{times} (Homeoffice)',
    doctor: 'Arztbesuch {hours} h',
    workedTarget: 'Ist {worked} h, Soll {target} h',
    overtime: 'Überstunden {hours} h',
    clocked: 'gestempelt {duration}',
    outsideFrame: 'außerhalb der Rahmenzeit {duration}',
    breakDeducted: 'Pause abgezogen {duration}',
    credited: 'angerechnet {hours} h',
    manual: 'manuell eingetragen {hours} h (Regeln: {rules} h)'
  },
  problems: {
    openInterval: 'Ein Zeitraum hat keine Endzeit',
    invalidInterval: 'Ein Zeitraum endet, bevor er beginnt',
    overlap: 'Zeiträume überschneiden sich',
    noEnd: 'Noch keine Endzeit',
    endsBefore: 'Endet, bevor er beginnt',
    overlaps: 'Überschneidet sich mit {from}-{to}'
  },
  rules: {
    noBreakRule: 'Keine Pausenregel am {weekday}',
    tooShort: 'Pause von {taken} war zu kurz - {deducted} abgezogen (mindestens {minimum})',
    onlyOver: '{text} (nur die Zeit über {after})',
    noBreakBetween: 'Keine Pause zwischen {from} und {to} - {deducted} automatisch abgezogen',
    noBreakClocked: 'Keine Pause gestempelt - {deducted} automatisch abgezogen',
    breakTaken: 'Pause von {taken} - nichts abgezogen',
    underLimit: 'Unter {after} - keine Pause abgezogen',
    before: 'Gestrichene Zeit: {minutes} vor {time}',
    after: 'Gestrichene Zeit: {minutes} nach {time}',
    settled: 'Durch die unten eingetragenen Stunden erledigt - zählt nicht zur gestrichenen Zeit',
    uncreditedMark: '{hours} h außerhalb der Rahmenzeit nicht angerechnet',
    coreGap: 'Kernzeit nicht abgedeckt: {pieces}'
  }
}
