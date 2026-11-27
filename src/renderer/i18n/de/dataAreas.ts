/** Deutsche Texte von Einstellungen › Daten › „Deine Daten“: Projekte, Zeiten, SAP-Buchungen exportieren, importieren, löschen. */
import type { Messages } from '../types'

export const dataAreas: Messages['dataAreas'] = {
  title: 'Deine Daten',
  hint: 'Jeder Teil für sich: als TimeLedger-Datei sichern (zum Aufheben oder für ein anderes TimeLedger), aus so einer Datei zurückholen oder löschen.',
  areas: {
    projects: {
      name: 'Projekte',
      what: 'Projekte, Kategorien und Unterpositionen',
      fileWord: 'Projekte'
    },
    times: {
      name: 'Zeiten',
      what: 'Alles aus der Stundenerfassung: Stempelzeiten mit ihrer Art, Abwesenheiten, übernommene Werte, Notizen, Projektstunden der Tage und der „Ganzen Woche“',
      fileWord: 'Zeiten'
    },
    bookings: {
      name: 'SAP-Buchungen',
      what: 'Was du in SAP als gebucht markiert hast, mit Belegnummern und Korrekturen',
      fileWord: 'SAP-Buchungen'
    }
  },
  units: {
    projects: { one: '{n} Projekt', other: '{n} Projekte' },
    categories: { one: '{n} Kategorie', other: '{n} Kategorien' },
    days: { one: '{n} Tag', other: '{n} Tage' },
    weeks: {
      one: '{n} Woche mit „Ganze Woche“-Stunden',
      other: '{n} Wochen mit „Ganze Woche“-Stunden'
    },
    bookings: { one: '{n} SAP-Buchung', other: '{n} SAP-Buchungen' },
    projectBookings: {
      one: '{n} SAP-Buchung dieser Projekte',
      other: '{n} SAP-Buchungen dieser Projekte'
    },
    corrections: {
      one: '{n} Gleitzeit- oder Urlaubskorrektur',
      other: '{n} Gleitzeit- oder Urlaubskorrekturen'
    },
    sapMonths: { one: 'SAP-Salden von {n} Monat', other: 'SAP-Salden von {n} Monaten' }
  },
  and: 'und',
  empty: {
    projects: 'Noch keine Projekte',
    times: 'Noch keine Zeiten',
    bookings: 'Noch keine SAP-Buchungen'
  },
  onProjects: '{hours} auf Projekten',
  daysWithYears: '{days} ({years})',
  export: 'Exportieren...',
  import: 'Importieren...',
  delete: 'Löschen...',
  exported: 'Gespeichert: {path}',
  deleteAll: 'Alles löschen...',
  deleteAllHint:
    'Löscht Projekte, Zeiten, SAP-Buchungen, Korrekturen und SAP-Salden auf einmal. Deine Einstellungen bleiben.',
  backup: {
    made: 'Vorher wurde eine Sicherung angelegt: {name} (im Ordner „backups“ deines Datenordners).',
    failed: 'Die Sicherung konnte nicht angelegt werden, darum wurde nichts geändert: {error}',
    before: 'Vorher wird eine Sicherung angelegt.',
    previewBefore:
      'Browser-Vorschau: Es gibt keinen Datenordner, darum wird keine Sicherung angelegt.'
  },
  undoHint: 'Mit Strg+Z machst du es danach rückgängig.',
  undo: 'Rückgängig',
  deleteDialog: {
    title: {
      projects: 'Alle Projekte löschen?',
      times: 'Alle Zeiten löschen?',
      bookings: 'Alle SAP-Buchungen löschen?',
      everything: 'Alles löschen?'
    },
    goesOne: '{list} wird gelöscht.',
    goesMany: '{list} werden gelöscht.',
    stays: {
      projects:
        'Deine Stempelzeiten, Abwesenheiten und Notizen bleiben; ihre Stunden gehen zurück in den Rest. Die eingebauten Kategorien kommen neu zurück.',
      times:
        'Projekte und SAP-Buchungen bleiben. Bereits gebuchte Wochen zeigen dann „Geändert“, bis die Zeiten wieder da sind.',
      bookings: 'Zeiten und Projekte bleiben. Die Wochen zeigen dann „nicht gebucht“.',
      everything:
        'Deine Einstellungen bleiben: Profil, Arbeitszeit und Zeitregeln, Startwerte und Auszahlungen von Gleitzeit und Urlaub, Feiertage, SAP-Buchungsformat, Unterpositionen und Darstellung.'
    },
    typeWord: 'Zum Bestätigen {word} eintippen:',
    word: 'LÖSCHEN',
    confirm: 'Löschen',
    deleted: {
      projects: 'Alle Projekte gelöscht.',
      times: 'Alle Zeiten gelöscht.',
      bookings: 'Alle SAP-Buchungen gelöscht.',
      everything: 'Alles gelöscht.'
    }
  },
  importDialog: {
    ambiguous: {
      intro:
        'Diese Projekte in der Datei haben einen Empfänger, den sich hier mehrere Projekte teilen, und ihr Name passt zu keinem davon. Welches Projekt ist es?',
      project: '„{name}“ ({code})',
      label: 'Projekt hier für „{name}“',
      placeholder: 'Auswählen…',
      asNew: 'Als neues Projekt anlegen'
    },
    title: {
      projects: 'Projekte importieren',
      times: 'Zeiten importieren',
      bookings: 'SAP-Buchungen importieren'
    },
    from: 'Aus',
    fromValue: 'TimeLedger {version}, exportiert am {date}',
    fromUnknown: 'TimeLedger',
    contains: 'In der Datei',
    carried: 'Mitgebrachte Projekte',
    happens: 'Was passiert',
    counts: '{added} neu · {updated} geändert · {unchanged} unverändert',
    removed: '{n} gelöscht',
    countsProjects: 'Projekte',
    countsDays: 'Tage',
    countsWeeks: 'Ganze Woche',
    countsBookings: 'SAP-Buchungen',
    carriedAdded: {
      one: '{n} Projekt, auf das sich die Zeiten beziehen, fehlt hier und wird angelegt.',
      other: '{n} Projekte, auf die sich die Zeiten beziehen, fehlen hier und werden angelegt.'
    },
    carriedAddedBookings: {
      one: '{n} Projekt, auf das sich die Buchungen beziehen, fehlt hier und wird angelegt.',
      other: '{n} Projekte, auf die sich die Buchungen beziehen, fehlen hier und werden angelegt.'
    },
    carriedUpdated: {
      one: '{n} Projekt bekommt Unterpositionen, die ihm fehlen.',
      other: '{n} Projekte bekommen Unterpositionen, die ihnen fehlen.'
    },
    categoriesAdded: {
      one: '{n} Kategorie wird angelegt.',
      other: '{n} Kategorien werden angelegt.'
    },
    removedImpact: 'Mit den gelöschten Projekten gehen {hours} auf Projekten und {records}.',
    addMode: 'Neues kommt dazu, was schon da ist, wird aktualisiert, nichts wird gelöscht.',
    replace: 'Vorher alles in diesem Bereich löschen',
    replaceHint: 'Danach steht in diesem Bereich genau das, was in der Datei ist.',
    replaceHintProjects:
      'Danach ist die Projektliste genau die der Datei. Projekte, die nicht in der Datei sind, werden mit ihren Stunden und SAP-Buchungen gelöscht; die anderen behalten ihre Stunden.',
    confirm: 'Importieren',
    confirmReplace: 'Ersetzen',
    imported: '{area} importiert: {counts}.',
    nothing: 'Nichts geändert – alles aus der Datei ist schon da.'
  },
  errors: {
    notTimeLedger: 'Diese Datei ist keine TimeLedger-Datei.',
    fullBackup:
      'Das ist eine vollständige Sicherung, keine Datei eines Bereichs. Importiere sie unten mit „Aus einer Sicherungsdatei importieren...“.',
    otherArea: 'In dieser Datei sind {area}. Importiere sie in der Zeile „{area}“.',
    newerVersion:
      'Diese Datei stammt von einer neueren TimeLedger-Version. Bitte zuerst TimeLedger aktualisieren.',
    damaged: 'Diese Datei ist beschädigt und kann nicht importiert werden.',
    damagedAt:
      'Diese Datei enthält einen Wert, den TimeLedger nie schreibt, bei: {place}. Es wurde nichts importiert.'
  }
}
