/** German texts about one day: the day panel and the sentences of the timesheet logic. */
import type { Messages } from '../types'

export const day: Messages['day'] = {
  panel: {
    previous: 'Vorheriger Tag',
    next: 'Nächster Tag',
    clearDay: 'Tag leeren',
    clearTitle: '{date} leeren?',
    clearMessage:
      'Entfernt die Zeiten, die Abwesenheit, einen übernommenen Ist-Wert und die Notiz dieses Tages.',
    keepsProjectHours: 'Die Projektstunden ({hours} h) bleiben erhalten.',
    noProjectHours: 'An diesem Tag gibt es keine Projektstunden.'
  },
  times: {
    title: 'Zeiten',
    none: 'Keine Zeiten erfasst.',
    add: 'Zeitraum hinzufügen',
    start: 'Zeitraum {n} Beginn',
    end: 'Zeitraum {n} Ende',
    kind: 'Zeitraum {n} Art',
    note: 'Zeitraum {n} Notiz',
    remove: 'Zeitraum {n} entfernen',
    openEnd: 'offen',
    notePlaceholder: 'Notiz'
  },
  kind: {
    title: 'Was war an diesem Tag?',
    worked: 'Gearbeitet',
    more: 'Mehr',
    moreTraining: 'Schulung, ganzer Tag'
  },
  absence: {
    wholeDayVacation: 'Ganzer Tag Urlaub · {hours} h vom Urlaubskonto',
    wholeDayFlextime: 'Ganzer Tag Zeitausgleich · {hours} h vom Gleitzeitkonto',
    wholeDaySick: 'Ganzer Tag Krank',
    wholeDayShortTime: 'Ganzer Tag Kurzarbeit · {hours} h vom Gleitzeitkonto',
    wholeDayTraining: 'Ganzer Tag Schulung · {hours} h zählen als Ist',
    shortTimeMeaning:
      'Zählt wie Zeitausgleich: das Soll bleibt, die Gleitzeit sinkt um das Soll des Tages.',
    trainingMeaning:
      'Das Soll zählt als Ist. Die Stunden bleiben auf der Kostenstelle, bis du sie einem Projekt gibst.',
    wholeDayOther: 'Ganzer Tag {type}',
    wholeDayNoTarget: 'Ganzer Tag {type} · an diesem Tag gibt es kein Soll',
    missing: 'Es fehlen {hours} h auf das Soll.',
    missingFlextime: 'Ohne Eintrag gehen sie vom Gleitzeitkonto ab.',
    asVacation: 'Als Urlaub eintragen',
    asSick: 'Als Krank eintragen',
    partialField: '{type}: Stunden für einen Teil des Tages',
    partialRemove: '{type} entfernen',
    conflictBoth: 'An diesem Tag sind Zeiten ({times}) und {hours} h auf Projekten eingetragen.',
    conflictTimes: 'An diesem Tag sind Zeiten ({times}) eingetragen.',
    conflictProjects: 'An diesem Tag sind {hours} h auf Projekten eingetragen.',
    conflictTaken: 'An diesem Tag ist ein Ist-Wert von {hours} h übernommen.',
    noWorkVacation: 'Ein ganzer Urlaubstag hat keine Arbeitszeit.',
    noWorkSick: 'Ein ganzer Krankenstandstag hat keine Arbeitszeit.',
    noWorkFlextime: 'Ein ganzer Tag Zeitausgleich hat keine Arbeitszeit.',
    noWorkOther: 'Ein ganzer Tag {type} hat keine Arbeitszeit.',
    noWorkShortTime: 'Ein ganzer Tag Kurzarbeit hat keine Arbeitszeit.',
    noWorkTraining: 'Ein ganzer Schulungstag zählt sein Soll als Ist.',
    switchBoth:
      'Ganzer Tag {type}: Die Zeiten {times} und {hours} h auf Projekten werden gelöscht.',
    switchTimes: 'Ganzer Tag {type}: Die Zeiten {times} werden gelöscht.',
    switchProjects: 'Ganzer Tag {type}: {hours} h auf Projekten werden gelöscht.',
    switchTaken: 'Ganzer Tag {type}: Der übernommene Ist-Wert von {hours} h wird gelöscht.',
    switchPart: 'Nur einen Teil des Tages? Wähle bei der Zeitzeile die Art {type}.',
    switchLabel: 'Ganzer Tag {type}?',
    deleteTimes: 'Zeiten löschen',
    deleteProjects: 'Projektstunden löschen',
    deleteTaken: 'Ist-Wert löschen',
    oldConflictEffect: 'Die Ist-Stunden zählen zusätzlich als Überstunden.',
    removeBoth: 'Zeiten und Projektstunden löschen',
    removeTimes: 'Zeiten löschen',
    removeProjects: 'Projektstunden löschen',
    removeTaken: 'Ist-Wert löschen',
    rangeFrom: 'von {date}',
    rangeUntil: 'bis',
    rangeUntilLabel: 'Letzter Tag der Abwesenheit',
    rangeSameDay: 'Für mehrere Tage einen späteren Tag wählen.',
    rangeDays: '{count} Arbeitstage',
    rangeDaysOne: '1 Arbeitstag',
    rangeHoursVacation: '{hours} h vom Urlaubskonto',
    rangeHoursFlextime: '{hours} h vom Gleitzeitkonto',
    rangeHoursTraining: '{hours} h zählen als Ist',
    rangeHours: '{hours} h',
    rangeRemaining: 'danach noch {hours} h',
    rangeRemainingYear: 'danach noch {hours} h im Urlaubsjahr {year}',
    rangeReplaced: 'davon {count} mit anderer Abwesenheit - wird ersetzt',
    rangeReplacedOne: 'davon 1 mit anderer Abwesenheit - wird ersetzt',
    rangeSkipped: 'Übersprungen, dort sind Zeiten eingetragen: {days}',
    rangeNone: 'In diesem Zeitraum gibt es keinen Arbeitstag zum Eintragen.',
    applyVacation: 'Urlaub eintragen',
    applySick: 'Krank eintragen',
    applyFlextime: 'Zeitausgleich eintragen',
    applyShortTime: 'Kurzarbeit eintragen',
    applyTraining: 'Schulungstage eintragen',
    applyOther: '{type} eintragen',
    rangeBefore: 'Wähle {date} oder einen späteren Tag.',
    rangeTooLong: 'Höchstens {days} Tage auf einmal - wähle {date} oder früher.',
    rangeDone: '{type}: {count} Tage eingetragen',
    rangeDoneOne: '{type}: 1 Tag eingetragen',
    rangeDoneSkipped: '{count} Tage übersprungen, dort sind Zeiten eingetragen: {days}',
    rangeDoneSkippedOne: '1 Tag übersprungen, dort sind Zeiten eingetragen: {days}',
    undo: 'Rückgängig'
  },
  result: {
    title: 'Ergebnis',
    clocked: 'Gestempelt',
    outsideFrame: 'Außerhalb Rahmen',
    break: 'Pause',
    doctor: 'Arztbesuch',
    trainingDay: 'Schulung, ganzer Tag',
    credited: 'Laut Regeln angerechnet',
    creditedSub: 'laut Regeln angerechnet',
    taken: {
      sapStatement: 'Aus SAP-Zeitnachweis übernommen',
      legacyExcel: 'Aus der alten Excel-Datei übernommen',
      unknown: 'Übernommener Wert'
    },
    resetOverride: 'zurücksetzen',
    resetOverrideLabel: 'Auf das Regelergebnis zurücksetzen ({hours} h)',
    afterAbsence: 'nach {hours} h Abwesenheit',
    flextimeChange: 'Änderung Gleitzeitsaldo',
    assigned: 'Projekten zugewiesen',
    coveredByWeek: 'Über Ganze Woche abgedeckt'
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
    taken: {
      sapStatement: 'aus SAP-Zeitnachweis übernommen {hours} h (Regeln: {rules} h)',
      legacyExcel: 'aus der alten Excel-Datei übernommen {hours} h (Regeln: {rules} h)',
      unknown: 'übernommen {hours} h (Regeln: {rules} h)'
    }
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
    settled: {
      sapStatement:
        'Erledigt: der Wert wurde aus dem SAP-Zeitnachweis übernommen - zählt nicht zur gestrichenen Zeit',
      legacyExcel:
        'Erledigt: der Wert wurde aus der alten Excel-Datei übernommen - zählt nicht zur gestrichenen Zeit',
      unknown: 'Erledigt: der Wert wurde übernommen - zählt nicht zur gestrichenen Zeit'
    },
    uncreditedMark: '{hours} h außerhalb der Rahmenzeit nicht angerechnet',
    coreGap: 'Kernzeit nicht abgedeckt: {pieces}'
  }
}
