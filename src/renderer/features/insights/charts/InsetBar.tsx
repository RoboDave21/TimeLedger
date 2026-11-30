/**
 * Bar shape with its edge drawn *inside* the bar. An SVG stroke is centred on
 * the outline, so a plain `stroke` on a bar makes it one line width wider than
 * the bars stacked with it. This shape keeps the bar's exact width: the rect
 * is filled in full and the edge is a second rect half a line width inside.
 * Used for the grey "rest" of the worked hours in "Verlauf", which needs an
 * edge to stand apart from the card in both themes.
 */

const LINE = 1

interface ShapeProps {
  x?: number
  y?: number
  width?: number
  height?: number
}

export function makeInsetBar(fill: string, edge: string) {
  return function InsetBar({ x = 0, y = 0, width = 0, height = 0 }: ShapeProps) {
    if (width <= 0 || height <= 0) return <g />
    const half = LINE / 2
    return (
      <g>
        <rect x={x} y={y} width={width} height={height} fill={fill} />
        {width > LINE && height > LINE && (
          <rect
            x={x + half}
            y={y + half}
            width={width - LINE}
            height={height - LINE}
            fill="none"
            stroke={edge}
            strokeWidth={LINE}
          />
        )}
      </g>
    )
  }
}
