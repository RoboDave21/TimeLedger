/** Deutsche Texte von Einstellungen › Feiertage: welche Tage in Österreich frei sind, die Schalter für 24. / 31. Dezember, die Liste eines Jahres. */
import type { Messages } from '../types'

export const holidaySettings: Messages['holidaySettings'] = {
  intro:
    'Die 13 gesetzlichen Feiertage gelten in ganz Österreich für alle und stehen immer in der Liste. Manche Geschäfte haben an einzelnen davon offen (z. B. am 8. Dezember), wegen einer Ausnahme für den Handel – dein freier Tag bleibt. Weitere freie Tage wie 24. und 31. Dezember oder Firmentage hängen von deinem Kollektivvertrag oder deiner Firma ab.',
  companyTitle: 'Freie Tage laut Kollektivvertrag oder Firma',
  christmasEve: '24. Dezember frei',
  newYearsEve: '31. Dezember frei',
  switchesHint:
    'Für alle Jahre. Gesetzlich sind beide Arbeitstage; die meisten Kollektivverträge und Firmen geben sie frei.',
  year: 'Jahr',
  previousYear: 'Voriges Jahr',
  nextYear: 'Nächstes Jahr',
  date: 'Datum',
  name: 'Name',
  kind: 'Warum frei',
  nameOf: 'Name des freien Tags am {date}',
  statutory: 'gesetzlich',
  statutoryTip:
    'Gesetzlicher Feiertag in ganz Österreich – kann nicht entfernt werden. Umbenennen geht.',
  company: 'frei laut Firma / KV',
  companyTip: 'Frei, weil dein Kollektivvertrag oder deine Firma es so sagt.',
  working: 'Arbeitstag',
  workingSap: '{year}: laut SAP Arbeitstag',
  workingOwn: '{year}: Arbeitstag',
  freeSap: '{year}: laut SAP frei',
  freeOwn: '{year}: nur in diesem Jahr frei',
  remove: 'Freien Tag entfernen',
  removeCompanyDay: 'In {year} Arbeitstag',
  freeAgain: 'In {year} doch frei',
  newDate: 'Datum des eigenen freien Tags',
  newName: 'Name des eigenen freien Tags',
  newNamePlaceholder: 'z. B. Landespatron, Betriebsurlaub',
  add: 'Eigenen freien Tag hinzufügen',
  addHint:
    'Karfreitag und der Tag des Landespatrons (z. B. 15. November, Leopold) sind nicht gesetzlich – trag sie nur ein, wenn deine Firma sie freigibt.',
  nameMissing: 'Name eingeben',
  dateOutside: 'Ein Datum in {year} wählen',
  reset: '{year} auf den österreichischen Kalender zurücksetzen',
  resetTitle: 'Feiertage {year} zurücksetzen?',
  resetMessage:
    '{year} bekommt die 13 gesetzlichen Feiertage und 24. / 31. Dezember so, wie die Schalter sagen. Deine eigenen Tage und neuen Namen fallen weg; was SAP für {year} gezeigt hat, bleibt. Du kannst das rückgängig machen.',
  resetConfirm: 'Zurücksetzen'
}
