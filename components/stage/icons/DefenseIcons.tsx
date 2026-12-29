import {
  ContactShadow,
  IsoBox,
  lineCoords,
  pts,
} from "@/components/stage/icons/primitives";

export function IsoWafShield({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 13%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={33} ry={15} y={19} />
      <IsoBox
        x={0}
        y={-8}
        z={0}
        w={48}
        d={8}
        h={44}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
        strokeWidth={1.2}
      />
      <IsoBox
        x={0}
        y={6}
        z={0}
        w={50}
        d={12}
        h={46}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
        strokeWidth={1.6}
      />
      <g stroke={accent} strokeWidth="1" opacity="0.5">
        <line {...lineCoords([-25, 12.2, 31], [25, 12.2, 31])} />
        <line {...lineCoords([-25, 12.2, 16], [25, 12.2, 16])} />
        <line {...lineCoords([-10, 12.2, 16], [-10, 12.2, 31])} />
        <line {...lineCoords([10, 12.2, 16], [10, 12.2, 31])} />
      </g>
      <g transform="translate(0 -3)">
        <path
          d="M 0 -23 L 16 -16 L 16 1 C 16 11 0 18 0 18 C 0 18 -16 11 -16 1 L -16 -16 Z"
          fill="var(--panel)"
          stroke={accent}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M -6 -2 L -1 3 L 7.5 -6"
          fill="none"
          stroke={accent}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

export function IsoSiemConsole({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 26%, var(--panel))`;
  const sideFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const darkFill = `color-mix(in srgb, ${accent} 36%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={36} ry={16} y={20} />
      <IsoBox w={58} d={38} h={11} stroke={accent} topFill={topFill} leftFill={sideFill} rightFill={darkFill} />
      <polygon
        points={pts([[-16, 4, 11.3], [14, 4, 11.3], [14, 14, 11.3], [-16, 14, 11.3]])}
        fill="var(--panel)"
        stroke={accent}
        strokeWidth="0.9"
      />
      <IsoBox
        x={-4}
        y={-10}
        z={11}
        w={42}
        d={6}
        h={32}
        stroke={accent}
        topFill={topFill}
        leftFill="var(--panel)"
        rightFill={darkFill}
      />
      <IsoBox
        x={21}
        y={-2}
        z={11}
        w={6}
        d={18}
        h={26}
        stroke={accent}
        topFill={topFill}
        leftFill={sideFill}
        rightFill="var(--panel)"
      />
      <polyline
        points={pts([
          [-21, -6.5, 29],
          [-14, -6.5, 29],
          [-10, -6.5, 37],
          [-5, -6.5, 21],
          [0, -6.5, 34],
          [5, -6.5, 28],
          [13, -6.5, 28],
        ])}
        fill="none"
        stroke={accent}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[-18, -11, -4, 3, 10].map((bx, i) => (
        <line
          key={bx}
          {...lineCoords([bx, -6.5, 15], [bx, -6.5, 17 + ((i * 3) % 6)])}
          stroke={i === 2 ? "var(--red)" : accent}
          strokeWidth="2.2"
        />
      ))}
    </g>
  );
}
