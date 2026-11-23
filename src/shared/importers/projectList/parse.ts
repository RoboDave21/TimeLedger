import type { ListKind, ListProject, ListSkippedLine, ParsedProjectList } from './types'

/**
 * Reads a project list: one project per line, blank lines ignored.
 *   AG123456_010_Pump station South  -> offer "AG123456.010"
 *   AF123456_Hall 7 extension        -> execution "AF123456"
 * The kind comes from each line's prefix (a file may mix them); an "M" in
 * front ("MAG...") is kept. Small typos are tolerated: a space (or a dot)
 * instead of "_", double spaces, a space before "_". Lines whose number has
 * placeholders ("0xx", "XXX") or the wrong length, lines without a name and
 * lines that start with no AG / AF number are skipped with a reason.
 */
export function parseProjectList(text: string, file: string): ParsedProjectList {
  const projects: ListProject[] = []
  const skipped: ListSkippedLine[] = []
  const lines = text.replace(/^﻿/, '').split(/\r\n|\r|\n/)
  lines.forEach((raw, index) => {
    const result = parseLine(raw, file, index + 1)
    if (result === null) return
    if ('reason' in result) skipped.push(result)
    else projects.push(result)
  })
  return { file, projects, skipped }
}

/** Number blocks: digits, or the placeholders people type for a missing number. */
const NUMBER = '([0-9xX]+)'
/** Between the two numbers of an offer: "_", spaces or a dot (the PSP form). */
const NUMBER_GAP = '[\\s_.]+'
/** Between a number and the name: "_", spaces or a dash. */
const NAME_GAP = '[\\s_-]+'

const PREFIX = /^(M?)(AG|AF)(?=[\s_]*[0-9xX])/i
const OFFER = new RegExp(`^[\\s_]*${NUMBER}${NUMBER_GAP}${NUMBER}(?:${NAME_GAP}(.*))?$`)
const ONE_NUMBER = new RegExp(`^[\\s_]*${NUMBER}(?:${NAME_GAP}(.*))?$`)

const PROJECT_DIGITS = 6
const OFFER_POSITION_DIGITS = 3

/** null for a blank line. */
function parseLine(raw: string, file: string, line: number): ListProject | ListSkippedLine | null {
  const text = raw.trim()
  if (text === '') return null
  const skip = (reason: ListSkippedLine['reason']): ListSkippedLine => ({
    file,
    line,
    text,
    reason
  })
  const prefix = PREFIX.exec(text)
  if (!prefix) return skip('unrecognised')
  const m = prefix[1]!.toUpperCase()
  const kind: ListKind = prefix[2]!.toUpperCase() === 'AG' ? 'offer' : 'execution'
  const rest = text.slice(prefix[0].length)

  let numbers: string[]
  let name: string
  const offer = kind === 'offer' ? OFFER.exec(rest) : null
  if (offer) {
    numbers = [offer[1]!, offer[2]!]
    name = tidy(offer[3] ?? '')
  } else {
    const single = ONE_NUMBER.exec(rest)
    if (!single) return skip('unrecognised')
    // An offer with only one number misses its position.
    if (kind === 'offer') return skip(/[xX]/.test(single[1]!) ? 'placeholder' : 'incomplete')
    numbers = [single[1]!]
    name = tidy(single[2] ?? '')
  }

  const lengths = kind === 'offer' ? [PROJECT_DIGITS, OFFER_POSITION_DIGITS] : [PROJECT_DIGITS]
  if (numbers.some((n) => /[xX]/.test(n))) return skip('placeholder')
  if (numbers.some((n, i) => n.length < lengths[i]!)) return skip('incomplete')
  if (numbers.some((n, i) => n.length > lengths[i]!)) return skip('tooLong')
  if (name === '') return skip('noName')

  const head = `${m}${kind === 'offer' ? 'AG' : 'AF'}`
  const code = kind === 'offer' ? `${head}${numbers[0]}.${numbers[1]}` : `${head}${numbers[0]}`
  const canonical = `${head}${numbers.join('_')}_${name}`
  return { kind, code, name, file, line, text, tidied: canonical !== text }
}

/** Surrounding spaces removed, runs of spaces (and tabs) made one space. */
function tidy(name: string): string {
  return name.replace(/\s+/g, ' ').trim()
}
