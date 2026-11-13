/** Joins class names, skipping falsy values: cx('a', cond && 'b') -> 'a b'. */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}
