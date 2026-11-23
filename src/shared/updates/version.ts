/**
 * Version numbers of releases ("1.0.10"). Only plain x.y.z counts; anything
 * else compares as 0.0.0, so a strange tag never looks newer than a real one.
 */

const VERSION = /^(\d+)\.(\d+)\.(\d+)$/

export function isVersion(value: unknown): value is string {
  return typeof value === 'string' && VERSION.test(value)
}

/** -1 if a < b, 0 if equal, 1 if a > b ("1.0.10" > "1.0.9"). */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const parts = (v: string): number[] => {
    const m = VERSION.exec(v)
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0]
  }
  const x = parts(a)
  const y = parts(b)
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1
  return 0
}

/** "v1.2.3" -> "1.2.3" (a release tag to its version). */
export function versionOfTag(tag: unknown): string {
  return typeof tag === 'string' ? tag.replace(/^v/, '') : ''
}
