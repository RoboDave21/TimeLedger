/**
 * English names of built-in things: the kinds of a day, the Austrian public
 * holidays (shown while the stored name is unchanged), the built-in
 * categories, the undo steps, and error messages the user can run into.
 */
export const days = {
  office: 'Office',
  homeoffice: 'Home office',
  businessTrip: 'Business trip',
  passiveTravel: 'Passive travel time',
  training: 'Training',
  shortTime: 'Short-time work',
  vacation: 'Vacation',
  flextime: 'Flextime off',
  doctor: "Doctor's visit",
  sick: 'Sick',
  other: 'Other absence',
  otherShort: 'Other',
  holiday: 'Holiday'
}

export const holidays = {
  newYear: "New Year's Day",
  epiphany: 'Epiphany',
  easterMonday: 'Easter Monday',
  labourDay: 'Labour Day',
  ascension: 'Ascension Day',
  whitMonday: 'Whit Monday',
  corpusChristi: 'Corpus Christi',
  assumption: 'Assumption Day',
  nationalDay: 'National Day',
  allSaints: "All Saints' Day",
  immaculateConception: 'Immaculate Conception',
  christmasEve: 'Christmas Eve',
  christmas: 'Christmas Day',
  stStephen: "St. Stephen's Day",
  newYearsEve: "New Year's Eve"
}

export const categories = {
  costCenter: 'Cost center',
  development: 'Development',
  execution: 'Execution',
  offer: 'Offers',
  other: 'Other'
}

/** Names of undo steps ("Undo: Edit times"). The keys are what the data actions record. */
export const undo = {
  editDay: 'Edit day',
  editTimes: 'Edit times',
  setAbsence: 'Set absence',
  setAbsenceRange: 'Set absence for several days',
  wholeDayAbsence: 'Whole-day absence instead of times',
  clearAbsence: 'Clear absence',
  setWorkedHours: 'Set worked hours',
  clearOverride: 'Clear override',
  manualCredit: 'Credit time anyway',
  manualCreditRemove: 'Take back time credited by you',
  editNote: 'Edit note',
  clearDay: 'Clear day',
  importDays: 'Import days',
  importClockTimes: 'Import clock times',
  importWorkbook: 'Import Excel workbook',
  importProjectList: 'Import project list',
  importSapBookings: 'Import SAP bookings',
  learnSapSpellings: 'Learn spellings from SAP files',
  importSapStatements: 'Take over SAP time statements',
  sapTakeTimes: 'Take times from SAP',
  sapTakeAllTimes: 'Take all times from SAP',
  sapTakeValue: 'Take value from SAP',
  sapTakeAllValues: 'Take all values from SAP',
  sapConfirmManual: 'SAP confirmed your credited time',
  sapTakeKinds: 'Take kinds from SAP',
  sapTakeAbsence: 'Take absence from SAP',
  sapTakeAllAbsences: 'Take all absences from SAP',
  sapTakeTransfer: 'Take flextime correction from SAP',
  sapCancelPayout: 'Cancel monthly payout (SAP check)',
  sapRemoveCorrection: 'Delete doubled flextime correction',
  sapTakeStartValue: 'Take flextime start value from SAP',
  sapTakeCarryOver: 'Adjust vacation carry-over (SAP check)',
  editProjectHours: 'Edit project hours',
  editProjectNote: 'Edit project note',
  clearProjectHours: 'Clear project hours',
  editWeekHours: 'Edit week hours',
  editWeekNote: 'Edit week note',
  clearWeekHours: 'Clear week hours',
  clearRow: 'Clear row',
  removeRow: 'Remove row',
  swapRowProject: 'Change the project of a row',
  mergeProjects: 'Merge projects',
  spreadMonthHours: 'Spread month hours over the weeks',
  // Same wording as the row menu entries that record them.
  fillEveryDay: 'Fill the rest of every day',
  fillAsWeekHours: 'Fill the rest as week hours',
  clearWeek: 'Clear week',
  addProject: 'Add project',
  editProject: 'Edit project',
  deleteProject: 'Delete project',
  changeSubPositions: 'Change sub-positions',
  giveSubPositions: 'Give projects the sub-positions',
  addSubPositionToProjects: 'Add sub-position to projects',
  nameSubPositions: 'Name sub-positions',
  addSubPositionKind: 'Add sub-position list',
  removeSubPositionKind: 'Remove sub-position list',
  addCategory: 'Add category',
  editCategory: 'Edit category',
  deleteCategory: 'Delete category',
  reorderCategories: 'Reorder categories',
  addHoliday: 'Add holiday',
  removeHoliday: 'Remove holiday',
  resetHolidays: 'Reset holidays',
  changeHolidays: 'Change days off',
  addCorrection: 'Add correction',
  editCorrection: 'Edit correction',
  removeCorrection: 'Remove correction',
  markBooked: 'Mark as booked',
  removeBooking: 'Remove booking',
  editDocumentNo: 'Document number',
  acceptBookingChanges: 'Accept changed hours',
  changeSettings: 'Change settings',
  editProfile: 'Edit profile',
  changeDisplay: 'Change display settings',
  changeBooking: 'Change booking settings',
  changeTimeRules: 'Change time rules',
  changeFlextime: 'Change flextime settings',
  skipPayout: 'No payout this month',
  unskipPayout: 'Payout this month again',
  changeVacation: 'Change vacation settings',
  changeTargets: 'Change target hours',
  importProjectsFile: 'Import projects from a file',
  importTimesFile: 'Import times from a file',
  importBookingsFile: 'Import SAP bookings from a file',
  deleteProjectsArea: 'Delete all projects',
  deleteTimesArea: 'Delete all times',
  deleteBookingsArea: 'Delete all SAP bookings',
  deleteEverything: 'Delete everything'
}

/** Column names of the SAP booking table (shown as headers and in the copied header row). */
export const bookingColumns = {
  name: 'Name',
  sendingCostCenter: 'Sending cost center',
  activityType: 'Activity type',
  receiver: 'Receiver',
  hours: 'Hours',
  unit: 'Unit',
  personnelNo: 'Personnel no.',
  text: 'Text'
}

/** Messages of input errors the user can cause (programming errors stay English). */
export const errors = {
  intervalEndBeforeStart: 'An interval must not end before it starts.',
  subPositionNameMissing: 'A sub-position needs a name.',
  subPositionEndingMissing: 'The sub-position "{name}" needs a number ending.',
  subPositionEndingTwice: 'The ending {ending} is used twice.',
  subPositionInUse: '"{name}" has hours or bookings and cannot be removed.',
  subPositionMissing: 'The sub-position to move the hours to is not part of the project.',
  subPositionPrefixMissing: 'Enter how the receiver begins, e.g. AF.',
  subPositionPrefixTaken: '{prefix} is already in "Sub-positions for {kind}".'
}
