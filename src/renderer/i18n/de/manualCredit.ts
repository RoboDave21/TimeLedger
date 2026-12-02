/** German texts of von Hand angerechneter Zeit ("Von dir angerechnet"). */
import type { Messages } from '../types'

export const manualCredit: Messages['manualCredit'] = {
  term: 'Von dir angerechnet',
  markLabel: 'Von dir angerechnet',
  creditAnyway: 'Trotzdem anrechnen',
  creditAnywayTip:
    'Diese {minutes} werden an diesem Tag angerechnet. Mit „zurücknehmen“ jederzeit wieder weg.',
  otherValue: 'Anderer Wert…',
  takeBack: 'zurücknehmen',
  takeBackLabel: 'Von dir angerechnete Zeit zurücknehmen ({minutes})',
  resultLine: 'Von dir angerechnet',
  workedSub: 'von dir angerechnet · nach deinen Regeln {hours} h',
  note: {
    beforeAll: '{minutes} vor {time} - von dir angerechnet',
    beforePart: '{credited} von {minutes} vor {time} - von dir angerechnet',
    afterAll: '{minutes} nach {time} - von dir angerechnet',
    afterPart: '{credited} von {minutes} nach {time} - von dir angerechnet',
    breakAll: 'Pausenabzug von {deducted} von dir angerechnet - nichts abgezogen',
    breakPart: '{credited} von {deducted} Pausenabzug von dir angerechnet'
  },
  popover: {
    title: 'Nur einen Teil anrechnen',
    label: 'Anrechnen (min)',
    of: 'von {minutes}',
    hint: '0 bis {max} min. 0 nimmt die Anrechnung zurück.',
    apply: 'Anrechnen'
  },
  markLine: 'Von dir angerechnet: + {minutes}',
  explain: 'von dir angerechnet + {minutes}',
  sapHint: 'Ein SAP-Zeitnachweis für diesen Tag ersetzt deinen Wert.',
  linkTip:
    'Tage, an denen du Zeit angerechnet hast, die die Regeln nicht zählen. Klicken zeigt die Tage.',
  dialogExplain:
    'An diesen Tagen hast du Minuten angerechnet, die deine Zeitregeln abgezogen haben. Ein SAP-Zeitnachweis für so einen Tag ersetzt deinen Wert. Klick auf einen Tag öffnet ihn.',
  columns: { day: 'Tag', what: 'Angerechnet', hours: 'Stunden' },
  rule: {
    frameStart: '{minutes} vor {time}',
    frameEnd: '{minutes} nach {time}',
    break: '{minutes} Pause'
  },
  total: 'Summe',
  listCredit: 'Anrechnen',
  listCreditLabel: 'Die gestrichene Zeit vom {day} anrechnen',
  listCredited: '{minutes} angerechnet',
  done: {
    credited: '{minutes} am {day} angerechnet',
    takenBack: 'Anrechnung am {day} zurückgenommen'
  }
}
