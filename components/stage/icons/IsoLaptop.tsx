import {
  ContactShadow,
  IsoBox,
  lineCoords,
  p,
  pts,
} from "@/components/stage/icons/primitives";

export function IsoLaptop({
  accent,
  variant,
}: {
  accent: string;
  variant: "attacker" | "victim";
}) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const sideFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const darkFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  const screenTiltZ = 46;
  const screenBackY = -20;
  const screenTiltY = -30;

  return (
    <g>
      <ContactShadow rx={36} ry={16} y={18} />
      <IsoBox
        w={58}
        d={46}
        h={5.5}
        stroke={accent}
        topFill={topFill}
        leftFill={sideFill}
        rightFill={darkFill}
      />

      <g fill={accent} opacity="0.75">
        <rect x={p(29, -8, 2)[0] - 1.5} y={p(29, -8, 2)[1]} width="3" height="2" rx="0.5" />
        <rect x={p(29, 2, 2)[0] - 1.5} y={p(29, 2, 2)[1]} width="3" height="2" rx="0.5" />
      </g>

      <polygon
        points={pts([[-23, -15, 5.7], [23, -15, 5.7], [23, 10, 5.7], [-23, 10, 5.7]])}
        fill={`color-mix(in srgb, ${accent} 10%, var(--panel))`}
        stroke={accent}
        strokeWidth="0.9"
      />
      <g stroke={accent} strokeWidth="0.85" opacity="0.75">
        {[-10, -4, 2, 8].map((ky) => (
          <line key={ky} {...lineCoords([-21, ky, 5.8], [21, ky, 5.8])} />
        ))}
        {[-15, -8, -1, 6, 13].map((kx) => (
          <line key={kx} {...lineCoords([kx, -14, 5.8], [kx, 9, 5.8])} />
        ))}
      </g>

      <polygon
        points={pts([[-10, 12.5, 5.8], [10, 12.5, 5.8], [10, 20.5, 5.8], [-10, 20.5, 5.8]])}
        fill={sideFill}
        stroke={accent}
        strokeWidth="1"
      />

      <line
        {...lineCoords([-23, screenBackY, 6], [23, screenBackY, 6])}
        stroke={accent}
        strokeWidth="3"
        strokeLinecap="round"
      />

      <polygon
        points={pts([
          [-29, screenBackY, 5.5],
          [29, screenBackY, 5.5],
          [29, screenTiltY, screenTiltZ],
          [-29, screenTiltY, screenTiltZ],
        ])}
        fill={topFill}
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <polygon
        points={pts([
          [-24.5, screenBackY - 1, 9.5],
          [24.5, screenBackY - 1, 9.5],
          [24.5, screenTiltY + 1, screenTiltZ - 4],
          [-24.5, screenTiltY + 1, screenTiltZ - 4],
        ])}
        fill="var(--panel)"
        stroke={accent}
        strokeWidth="1"
      />

      {variant === "attacker" ? (
        <g>
          <line
            {...lineCoords([-21, screenBackY - 5.5, 34], [21, screenBackY - 5.5, 34])}
            stroke={accent}
            strokeWidth="1"
            opacity="0.6"
          />
          {[-18, -14, -10].map((dx, i) => {
            const [cx, cy] = p(dx, screenBackY - 6.2, 37);
            return (
              <circle
                key={dx}
                cx={cx}
                cy={cy}
                r="1.3"
                fill={i === 0 ? "var(--red)" : i === 1 ? "var(--amber)" : "var(--green)"}
              />
            );
          })}
          <polyline
            points={pts([
              [-17, screenBackY - 4.5, 30],
              [-12, screenBackY - 4.5, 27],
              [-17, screenBackY - 4.5, 24],
            ])}
            stroke={accent}
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
          <line {...lineCoords([-8, screenBackY - 4.5, 24], [-1, screenBackY - 4.5, 24])} stroke={accent} strokeWidth="1.8" />
          <line {...lineCoords([-17, screenBackY - 3, 18], [15, screenBackY - 3, 18])} stroke={accent} strokeWidth="1.2" opacity="0.65" />
          <line {...lineCoords([-17, screenBackY - 2, 13.5], [7, screenBackY - 2, 13.5])} stroke={accent} strokeWidth="1.2" opacity="0.5" />
          <polygon
            points={pts([
              [14, screenBackY - 5, 31],
              [20, screenBackY - 5, 27],
              [14, screenBackY - 5, 23],
              [8, screenBackY - 5, 27],
            ])}
            fill={accent}
          />
        </g>
      ) : (
        <g>
          <polygon
            points={pts([
              [-20, screenBackY - 6, 33],
              [20, screenBackY - 6, 33],
              [20, screenBackY - 7, 38],
              [-20, screenBackY - 7, 38],
            ])}
            fill={`color-mix(in srgb, ${accent} 12%, var(--panel))`}
            stroke={accent}
            strokeWidth="0.9"
          />
          <line {...lineCoords([-18, screenBackY - 4, 27], [4, screenBackY - 4, 27])} stroke={accent} strokeWidth="1.4" opacity="0.8" />
          <line {...lineCoords([-18, screenBackY - 3, 21], [16, screenBackY - 3, 21])} stroke={accent} strokeWidth="1.1" opacity="0.55" />
          <line {...lineCoords([-18, screenBackY - 2, 15.5], [12, screenBackY - 2, 15.5])} stroke={accent} strokeWidth="1.1" opacity="0.45" />
        </g>
      )}
    </g>
  );
}
