import {
  ContactShadow,
  IsoBox,
  lineCoords,
  p,
  pts,
} from "@/components/stage/icons/primitives";

export function IsoServerTower({
  accent,
  emblem,
}: {
  accent: string;
  emblem: "web" | "api" | "dns" | "ad" | "c2";
}) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={32} ry={15} y={20} />
      <IsoBox
        w={44}
        d={44}
        h={60}
        z={0}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
        strokeWidth={1.6}
      />

      <g stroke={accent} strokeWidth="1.1" opacity="0.65">
        {[-12, -5, 2, 9].map((vy) => (
          <line key={vy} {...lineCoords([-13, vy, 60.2], [13, vy, 60.2])} />
        ))}
      </g>

      {[49, 36, 23, 10].map((zPos, idx) => (
        <g key={zPos}>
          <polygon
            points={pts([
              [-18, 22.2, zPos - 4],
              [18, 22.2, zPos - 4],
              [18, 22.2, zPos + 5],
              [-18, 22.2, zPos + 5],
            ])}
            fill="var(--panel)"
            stroke={accent}
            strokeWidth="1"
          />
          <line {...lineCoords([-14, 22.3, zPos + 0.5], [4, 22.3, zPos + 0.5])} stroke={accent} strokeWidth="1.3" opacity="0.7" />
          <circle
            cx={p(13, 22.4, zPos + 1)[0]}
            cy={p(13, 22.4, zPos + 1)[1]}
            r="1.8"
            fill={idx === 0 ? "var(--green)" : accent}
          />
          <circle
            cx={p(9, 22.4, zPos + 1)[0]}
            cy={p(9, 22.4, zPos + 1)[1]}
            r="1.3"
            fill={accent}
            opacity="0.55"
          />
        </g>
      ))}

      <g stroke={accent} strokeWidth="1" opacity="0.5">
        {[14, 19, 24, 29].map((zL) => (
          <line key={zL} {...lineCoords([22.2, -12, zL], [22.2, 12, zL])} />
        ))}
      </g>

      {emblem === "c2" && (
        <g stroke={accent} strokeWidth="1.6" fill="none">
          <line {...lineCoords([0, 0, 60], [0, 0, 80])} />
          <circle cx={p(0, 0, 81)[0]} cy={p(0, 0, 81)[1]} r="2.8" fill={accent} />
          <path d="M -9 -65 A 11 11 0 0 1 9 -65" transform={`translate(${p(0, 0, 14)[0]} ${p(0, 0, 14)[1]})`} />
        </g>
      )}
      {emblem === "ad" && (
        <g stroke={accent} strokeWidth="1.4" fill="none">
          <circle cx={p(22.4, 0, 48)[0]} cy={p(22.4, 0, 48)[1]} r="3.5" fill="var(--panel)" />
          <line {...lineCoords([22.4, 0, 44], [22.4, 0, 37])} />
          <line {...lineCoords([22.4, -9, 37], [22.4, 9, 37])} />
          <line {...lineCoords([22.4, -9, 37], [22.4, -9, 32])} />
          <line {...lineCoords([22.4, 9, 37], [22.4, 9, 32])} />
        </g>
      )}
      {emblem === "dns" && (
        <g stroke={accent} strokeWidth="1.3" fill="none">
          <circle cx={p(22.5, 0, 43)[0]} cy={p(22.5, 0, 43)[1]} r="7" fill="var(--panel)" />
          <line x1={p(22.5, 0, 43)[0] - 7} y1={p(22.5, 0, 43)[1]} x2={p(22.5, 0, 43)[0] + 7} y2={p(22.5, 0, 43)[1]} />
          <ellipse cx={p(22.5, 0, 43)[0]} cy={p(22.5, 0, 43)[1]} rx="3.2" ry="7" />
        </g>
      )}
      {emblem === "api" && (
        <text
          x={p(22.6, 0, 40)[0]}
          y={p(22.6, 0, 40)[1]}
          textAnchor="middle"
          fill={accent}
          className="font-mono-tech text-[11px] font-extrabold"
        >
          {"{ }"}
        </text>
      )}
    </g>
  );
}

export function IsoRouter({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={34} ry={15} y={18} />
      {[-16, 16].map((ax) => (
        <g key={ax}>
          <line {...lineCoords([ax, -16, 18], [ax, -16, 46])} stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx={p(ax, -16, 47)[0]} cy={p(ax, -16, 47)[1]} r="2.6" fill={accent} />
        </g>
      ))}

      <IsoBox w={56} d={44} h={18} stroke={accent} topFill={topFill} leftFill={leftFill} rightFill={rightFill} />

      <g stroke={accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.85">
        <line {...lineCoords([-14, 0, 18.3], [14, 0, 18.3])} />
        <line {...lineCoords([0, -11, 18.3], [0, 11, 18.3])} />
      </g>

      {[-17, -7, 3, 13].map((px, i) => (
        <g key={px}>
          <polygon
            points={pts([[px - 3, 22.2, 4], [px + 3, 22.2, 4], [px + 3, 22.2, 10], [px - 3, 22.2, 10]])}
            fill="var(--panel)"
            stroke={accent}
            strokeWidth="1"
          />
          <circle
            cx={p(px, 22.3, 13.5)[0]}
            cy={p(px, 22.3, 13.5)[1]}
            r="1.5"
            fill={i < 2 ? "var(--green)" : accent}
          />
        </g>
      ))}
    </g>
  );
}
