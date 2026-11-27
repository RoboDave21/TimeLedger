/** English texts of Settings › Data › "Your data": export, import and delete projects, times, SAP bookings. */
export const dataAreas = {
  title: 'Your data',
  hint: 'Each part on its own: save it as a TimeLedger file (to keep, or to bring into another TimeLedger), bring it back from such a file, or delete it.',
  areas: {
    projects: {
      name: 'Projects',
      what: 'Projects, categories and sub-positions',
      fileWord: 'Projects'
    },
    times: {
      name: 'Times',
      what: 'Everything in the Timesheet: clock times and their kinds, absences, taken-over values, notes, project hours of the days and of Whole week',
      fileWord: 'Times'
    },
    bookings: {
      name: 'SAP bookings',
      what: 'What you marked as booked in SAP, with document numbers and corrections',
      fileWord: 'SAP-bookings'
    }
  },
  units: {
    projects: { one: '{n} project', other: '{n} projects' },
    categories: { one: '{n} category', other: '{n} categories' },
    days: { one: '{n} day', other: '{n} days' },
    weeks: { one: '{n} week of Whole week hours', other: '{n} weeks of Whole week hours' },
    bookings: { one: '{n} SAP booking', other: '{n} SAP bookings' },
    projectBookings: {
      one: '{n} SAP booking of these projects',
      other: '{n} SAP bookings of these projects'
    },
    corrections: {
      one: '{n} flextime or vacation correction',
      other: '{n} flextime or vacation corrections'
    },
    sapMonths: { one: "SAP's balances of {n} month", other: "SAP's balances of {n} months" }
  },
  and: 'and',
  empty: {
    projects: 'No projects yet',
    times: 'No times yet',
    bookings: 'No SAP bookings yet'
  },
  onProjects: '{hours} on projects',
  daysWithYears: '{days} ({years})',
  export: 'Export...',
  import: 'Import...',
  delete: 'Delete...',
  exported: 'Saved: {path}',
  deleteAll: 'Delete everything...',
  deleteAllHint:
    'Deletes projects, times, SAP bookings, corrections and SAP balances in one go. Your settings stay.',
  backup: {
    made: 'A backup was made first: {name} (in the "backups" folder of your data folder).',
    failed: 'The backup could not be made, so nothing was changed: {error}',
    before: 'A backup is made first.',
    previewBefore: 'Browser preview: there is no data folder, so no backup is made.'
  },
  undoHint: 'Ctrl+Z undoes it afterwards.',
  undo: 'Undo',
  deleteDialog: {
    title: {
      projects: 'Delete all projects?',
      times: 'Delete all times?',
      bookings: 'Delete all SAP bookings?',
      everything: 'Delete everything?'
    },
    goesOne: '{list} is deleted.',
    goesMany: '{list} are deleted.',
    stays: {
      projects:
        'Your clock times, absences and notes stay; their hours go back to the rest. The built-in categories come back as new.',
      times:
        'Projects and SAP bookings stay. Weeks you already booked then show "Changed" until the times are back.',
      bookings: 'Times and projects stay. The weeks then show as not booked.',
      everything:
        'Your settings stay: profile, working time and time rules, flextime and vacation start values and payouts, public holidays, SAP booking format, sub-positions and appearance.'
    },
    typeWord: 'To confirm, type {word}:',
    word: 'DELETE',
    confirm: 'Delete',
    deleted: {
      projects: 'All projects deleted.',
      times: 'All times deleted.',
      bookings: 'All SAP bookings deleted.',
      everything: 'Everything deleted.'
    }
  },
  importDialog: {
    title: {
      projects: 'Import projects',
      times: 'Import times',
      bookings: 'Import SAP bookings'
    },
    ambiguous: {
      intro:
        'These projects in the file have a receiver several projects here share, and their name matches none of them. Which project is it?',
      project: '"{name}" ({code})',
      label: 'Project here for "{name}"',
      placeholder: 'Choose…',
      asNew: 'Add as a new project'
    },
    from: 'From',
    fromValue: 'TimeLedger {version}, exported {date}',
    fromUnknown: 'TimeLedger',
    contains: 'In the file',
    carried: 'Projects carried along',
    happens: 'What happens',
    counts: '{added} new · {updated} changed · {unchanged} unchanged',
    removed: '{n} deleted',
    countsProjects: 'Projects',
    countsDays: 'Days',
    countsWeeks: 'Whole week',
    countsBookings: 'SAP bookings',
    carriedAdded: {
      one: '{n} project the times refer to is missing here and is added.',
      other: '{n} projects the times refer to are missing here and are added.'
    },
    carriedAddedBookings: {
      one: '{n} project the bookings refer to is missing here and is added.',
      other: '{n} projects the bookings refer to are missing here and are added.'
    },
    carriedUpdated: {
      one: '{n} project gets sub-positions it is missing.',
      other: '{n} projects get sub-positions they are missing.'
    },
    categoriesAdded: {
      one: '{n} category is added.',
      other: '{n} categories are added.'
    },
    removedImpact: 'With the deleted projects go {hours} on projects and {records}.',
    addMode: 'New items are added, items that are already here are updated, nothing is deleted.',
    replace: 'Delete everything in this area first',
    replaceHint: 'Afterwards this area holds exactly what is in the file.',
    replaceHintProjects:
      'Afterwards the project list is exactly the file. Projects that are not in the file are deleted with their hours and SAP bookings; the others keep their hours.',
    confirm: 'Import',
    confirmReplace: 'Replace',
    imported: '{area} imported: {counts}.',
    nothing: 'Nothing changed - everything in the file is already here.'
  },
  errors: {
    notTimeLedger: 'This file is not a TimeLedger file.',
    fullBackup:
      'This is a full backup, not a file of one area. Import it with "Import from a backup file..." below.',
    otherArea: 'This file holds {area}. Import it in the row "{area}".',
    newerVersion:
      'This file was written by a newer TimeLedger version. Please update TimeLedger first.',
    damaged: 'This file is damaged and cannot be imported.',
    damagedAt:
      'This file contains a value TimeLedger never writes, at: {place}. Nothing was imported.'
  }
}
