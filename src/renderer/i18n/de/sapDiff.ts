/** German texts of Tagen mit SAP-Wert, an denen SAP anders angerechnet hat als die Regeln. */
import type { Messages } from '../types'

export const sapDiff: Messages['sapDiff'] = {
  mark: 'SAP',
  markLabel: 'SAP hat anders angerechnet',
  term: 'Von SAP anders angerechnet',
  linkTip:
    'Tage, an denen SAP anders angerechnet hat als deine Zeitregeln. Klicken zeigt die Tage.',
  explain:
    'An diesen Tagen hat SAP anders gerechnet als deine Zeitregeln. Für vergangene Monate gilt der SAP-Wert. Klick auf einen Tag öffnet ihn - dort kannst du ihn auf deine Regeln zurücksetzen.',
  rules: 'Nach deinen Regeln',
  taken: 'Aus SAP-Zeitnachweis übernommen',
  sapShort: 'Aus SAP-Zeitnachweis',
  rulesValue: 'Nach deinen Regeln {hours} h',
  sapValue: 'Aus SAP-Zeitnachweis {hours} h',
  withDelta: '{reason}: {delta}',
  reason: {
    frameEndNone: 'SAP hat nach {time} nicht gestrichen',
    frameEndLess: 'SAP hat nach {time} weniger gestrichen',
    frameEndMore: 'SAP hat nach {time} mehr gestrichen',
    frameStartNone: 'SAP hat vor {time} nicht gestrichen',
    frameStartLess: 'SAP hat vor {time} weniger gestrichen',
    frameStartMore: 'SAP hat vor {time} mehr gestrichen',
    breakMore: 'SAP hat {sap} Pause abgezogen, die Regeln nur {rules}',
    breakMoreNone: 'SAP hat {sap} Pause abgezogen, die Regeln keine',
    breakLess: 'SAP hat nur {sap} Pause abgezogen, die Regeln {rules}',
    breakLessNone: 'SAP hat keine Pause abgezogen, die Regeln {rules}',
    frameCut: 'SAP hat außerhalb der Rahmenzeit {sap} h gestrichen, die Regeln {rules} h',
    coreTime: 'SAP hat {hours} h wegen einer Kernzeitverletzung abgezogen',
    unknownMore: 'SAP hat {hours} h mehr angerechnet - der Grund ist nicht erkennbar',
    unknownLess: 'SAP hat {hours} h weniger angerechnet - der Grund ist nicht erkennbar'
  },
  short: {
    frameEndNone: 'nach {time} nicht gestrichen',
    frameEndLess: 'nach {time} weniger gestrichen',
    frameEndMore: 'nach {time} mehr gestrichen',
    frameStartNone: 'vor {time} nicht gestrichen',
    frameStartLess: 'vor {time} weniger gestrichen',
    frameStartMore: 'vor {time} mehr gestrichen',
    breakMore: '{sap} Pause abgezogen, die Regeln nur {rules}',
    breakMoreNone: '{sap} Pause abgezogen, die Regeln keine',
    breakLess: 'nur {sap} Pause abgezogen, die Regeln {rules}',
    breakLessNone: 'keine Pause abgezogen, die Regeln {rules}',
    frameCut: 'außerhalb der Rahmenzeit {sap} h gestrichen, die Regeln {rules} h',
    coreTime: 'Kernzeitverletzung {hours} h',
    unknown: 'Grund nicht erkennbar'
  },
  check: {
    reason: 'Grund: {reason}',
    reasonCut: 'Grund: {reason} - deine Regeln streichen {minutes}',
    reasonCutNothing: 'Grund: {reason} - deine Regeln streichen nichts',
    unknown: 'Der Grund ist nicht erkennbar',
    taken: 'SAP-Wert gilt, im Tag zurücksetzbar'
  },
  columns: {
    day: 'Tag',
    clocked: 'Gestempelt',
    what: 'Was SAP anders gemacht hat',
    rules: 'Deine Regeln',
    sap: 'SAP',
    difference: 'Unterschied'
  },
  total: 'Zusammen',
  openDay: '{day} in der Stundenerfassung öffnen',
  copy: 'Als Text kopieren',
  copied: 'Liste kopiert',
  copyFailed: 'Die Liste konnte nicht kopiert werden',
  text: {
    title: 'Von SAP anders angerechnet {period}',
    line: '{day}: gestempelt {clocked}; {what}; Regeln {rules} h, SAP {sap} h, Unterschied {diff} h',
    total: 'Zusammen: {total} h'
  }
}
