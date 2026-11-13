/**
 * Guards against user-visible text that bypasses the dictionaries. Parses
 * every .ts/.tsx file under src/renderer/ (except the dev-only UI gallery,
 * the dictionaries and tests) and reports, with file and line:
 *   - JSX text containing a word ("<span>Saved</span>"),
 *   - word-containing string literals in text props (aria-label, title,
 *     placeholder, label, ...), as JSX children ({'Saved'}) and in object
 *     properties with such names (menu items, confirm() options),
 *   - string literals passed to toast.*().
 * Strings inside function calls (t('...'), cx(...)) and comparison operands
 * (kind === 'saved') are not text and are skipped.
 * The parser is rolldown's (it ships with vite / electron-vite; no extra
 * package). Type-checked by tsconfig.node.json (it needs Node types).
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { parseAst } from 'rolldown/parseAst'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..')

/** Not scanned: the dev-only gallery (may stay English), the dictionaries, tests. */
const SKIP = [/^features\/gallery\//, /^i18n\//, /\.test\.ts$/, /\.d\.ts$/]

/**
 * Genuine exceptions: texts that are the same in every language.
 * Keep this list short and say why for each entry.
 */
const ALLOWED: { file: string; text: string; why: string }[] = [
  { file: 'app/Sidebar/Sidebar.tsx', text: 'TL', why: 'logo mark' },
  { file: 'app/Sidebar/Sidebar.tsx', text: 'TimeLedger', why: 'product name' },
  { file: 'ui/Input/ClockInput.tsx', text: 'hh:mm', why: 'time format hint, same in both' }
]

/** JSX attributes and object properties that hold text a user reads or hears. */
const TEXT_NAMES = new Set([
  'aria-label',
  'title',
  'placeholder',
  'label',
  'content',
  'text',
  'hint',
  'subtitle',
  'description',
  'emptyText',
  'tooltip',
  'message',
  'confirmLabel',
  'cancelLabel',
  'alt'
])

const WORD = /[A-Za-zÄÖÜäöüß]{2,}/
const COMPARE = new Set(['===', '!==', '==', '!=', 'in'])
/** Expressions whose strings are not shown text (keys, class names, nested JSX is visited anyway). */
const OPAQUE = new Set([
  'CallExpression',
  'JSXElement',
  'JSXFragment',
  'ArrowFunctionExpression',
  'FunctionExpression',
  'TSAsExpression'
])

interface AstNode {
  type: string
  start: number
  [key: string]: unknown
}

interface Finding {
  file: string
  line: number
  text: string
}

const isNode = (v: unknown): v is AstNode =>
  typeof v === 'object' && v !== null && typeof (v as AstNode).type === 'string'

function children(node: AstNode): AstNode[] {
  return Object.values(node).flatMap((v) =>
    Array.isArray(v) ? v.filter(isNode) : isNode(v) ? [v] : []
  )
}

function nameOf(node: unknown): string {
  if (!isNode(node)) return ''
  if (node.type === 'Identifier' || node.type === 'JSXIdentifier') return String(node.name)
  if (node.type === 'Literal') return String(node.value)
  return ''
}

function scanFile(full: string, content = readFileSync(full, 'utf8')): Finding[] {
  const file = relative(ROOT, full).split(sep).join('/')
  const lang = full.endsWith('.tsx') ? 'tsx' : 'ts'
  const program = parseAst(content, { lang }, full) as unknown as AstNode
  const found = new Map<number, Finding>()
  const report = (node: AstNode, text: string): void => {
    const trimmed = text.trim()
    if (!WORD.test(trimmed) || found.has(node.start)) return
    if (ALLOWED.some((a) => a.file === file && a.text === trimmed)) return
    const line = content.slice(0, node.start).split('\n').length
    found.set(node.start, { file, line, text: trimmed })
  }

  /** Text literals inside an expression (not inside calls, comparisons or functions). */
  const literals = (node: AstNode): void => {
    if (node.type === 'Literal' && typeof node.value === 'string') {
      report(node, node.value)
    } else if (node.type === 'TemplateLiteral') {
      const quasis = node.quasis as { value: { cooked: string } }[]
      report(node, quasis.map((q) => q.value.cooked).join(' '))
      ;(node.expressions as AstNode[]).forEach(literals)
    } else if (node.type === 'BinaryExpression' && COMPARE.has(String(node.operator))) {
      return
    } else if (node.type === 'MemberExpression' && node.computed) {
      return
    } else if (!OPAQUE.has(node.type)) {
      children(node).forEach(literals)
    }
  }

  const visit = (node: AstNode): void => {
    if (node.type === 'JSXText') {
      report(node, String(node.value))
    } else if (node.type === 'JSXAttribute' && TEXT_NAMES.has(nameOf(node.name))) {
      if (isNode(node.value)) literals(node.value)
    } else if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
      for (const child of node.children as AstNode[]) {
        if (child.type === 'JSXExpressionContainer' && isNode(child.expression)) {
          literals(child.expression)
        }
      }
    } else if (node.type === 'Property' && TEXT_NAMES.has(nameOf(node.key))) {
      if (isNode(node.value)) literals(node.value)
    } else if (node.type === 'CallExpression') {
      const callee = node.callee as AstNode
      const isToast =
        callee.type === 'MemberExpression' &&
        nameOf(callee.object) === 'toast' &&
        ['success', 'error', 'info'].includes(nameOf(callee.property))
      if (isToast) (node.arguments as AstNode[]).forEach(literals)
    }
    children(node).forEach(visit)
  }
  visit(program)
  return [...found.values()].sort((a, b) => a.line - b.line)
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name)
    if (e.isDirectory()) return listFiles(full)
    return /\.tsx?$/.test(e.name) ? [full] : []
  })
}

describe('user-visible text', () => {
  it('goes through the dictionaries (src/renderer/i18n)', () => {
    const rel = (f: string) => relative(ROOT, f).split(sep).join('/')
    const files = listFiles(ROOT).filter((f) => !SKIP.some((re) => re.test(rel(f))))
    expect(files.length).toBeGreaterThan(50)
    const lines = files.flatMap((f) => scanFile(f)).map((f) => `${f.file}:${f.line}  "${f.text}"`)
    expect(lines, 'Hard-coded text - add it to i18n/en and i18n/de and use t()').toEqual([])
  })

  it('finds hard-coded text (self-check of the scanner)', () => {
    const src = [
      'export const A = () => <div title="Hello there">Saved</div>',
      "export const B = () => <b>{ok ? t('common.ok') : 'Not saved'}</b>",
      "export const C = { label: 'Clear row', key: 'pinned' }",
      "export const D = () => <i>{kind === 'saved' ? t('ui.save.saved') : '–'}</i>",
      'export const E = () => toast.info(`Copied ${n} lines`)'
    ].join('\n')
    const findings = scanFile(join(ROOT, 'i18n', 'sample.tsx'), src)
    expect(findings.map((f) => [f.line, f.text])).toEqual([
      [1, 'Hello there'],
      [1, 'Saved'],
      [2, 'Not saved'],
      [3, 'Clear row'],
      [5, 'Copied   lines']
    ])
  })
})
