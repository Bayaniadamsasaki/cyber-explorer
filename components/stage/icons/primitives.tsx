const ISO_X = 0.866;
const ISO_Y = 0.46;

export function p(x: number, y: number, z = 0): [number, number] {
  return [(x - y) * ISO_X, (x + y) * ISO_Y - z];
}

export function pts(coords: Array<[number, number, number]>): string {
  return coords
    .map(([x, y, z]) => {
      const [sx, sy] = p(x, y, z);
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(" ");
}

export function lineCoords(a: [number, number, number], b: [number, number, number]) {
  const [x1, y1] = p(...a);
  const [x2, y2] = p(...b);
  return { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) };
}

export function ContactShadow({
  rx = 34,
  ry = 15,
  y = 16,
}: {
  rx?: number;
  ry?: number;
  y?: number;
}) {
  return (
    <g>
      <ellipse
        cx="2"
        cy={y + 3}
        rx={rx * 1.12}
        ry={ry * 1.08}
        fill="currentColor"
        className="text-(--ink-strong) opacity-[0.06]"
      />
      <ellipse
        cx="0"
        cy={y}
        rx={rx * 0.86}
        ry={ry * 0.82}
        fill="currentColor"
        className="text-(--ink-strong) opacity-[0.12]"
      />
    </g>
  );
}

interface BoxProps {
  x?: number;
  y?: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  stroke: string;
  topFill: string;
  leftFill: string;
  rightFill: string;
  strokeWidth?: number;
}

export function IsoBox({
  x = 0,
  y = 0,
  z = 0,
  w,
  d,
  h,
  stroke,
  topFill,
  leftFill,
  rightFill,
  strokeWidth = 1.5,
}: BoxProps) {
  const hw = w / 2;
  const hd = d / 2;
  const x0 = x - hw;
  const x1 = x + hw;
  const y0 = y - hd;
  const y1 = y + hd;
  const z0 = z;
  const z1 = z + h;

  return (
    <g stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
      <polygon
        points={pts([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]])}
        fill={leftFill}
      />
      <polygon
        points={pts([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]])}
        fill={rightFill}
      />
      <polygon
        points={pts([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]])}
        fill={topFill}
      />
      <polyline
        points={pts([[x0, y1, z1], [x1, y1, z1], [x1, y0, z1]])}
        fill="none"
        stroke="white"
        strokeOpacity="0.48"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <line
        {...lineCoords([x1, y1, z0 + 1], [x1, y1, z1])}
        stroke="white"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
    </g>
  );
}
