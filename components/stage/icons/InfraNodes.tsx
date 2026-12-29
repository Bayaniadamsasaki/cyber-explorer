import { ContactShadow } from "@/components/stage/icons/primitives";

export function IsoDatabase({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const bodyFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const bandFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;
  const shadeRight = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={34} ry={15} y={24} />
      <path
        d="M -29 -12 L -29 24 A 29 13.5 0 0 0 29 24 L 29 -12 Z"
        fill={bodyFill}
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M 4 -12 L 4 36.8 A 29 13.5 0 0 0 29 24 L 29 -12 A 29 13.5 0 0 1 4 0.5 Z"
        fill={shadeRight}
        opacity="0.7"
      />
      <path
        d="M -29 0 A 29 13.5 0 0 0 29 0 L 29 11 A 29 13.5 0 0 1 -29 11 Z"
        fill={bandFill}
        opacity="0.75"
      />
      <path d="M -29 0 A 29 13.5 0 0 0 29 0" fill="none" stroke={accent} strokeWidth="1.4" />
      <path d="M -29 12 A 29 13.5 0 0 0 29 12" fill="none" stroke={accent} strokeWidth="1.4" />
      <line x1="-22" y1="-3" x2="-22" y2="27" stroke="white" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="0" cy="-12" rx="29" ry="13.5" fill={topFill} stroke={accent} strokeWidth="1.7" />
      <ellipse cx="0" cy="-12" rx="26.5" ry="11.8" fill="none" stroke="white" strokeOpacity="0.42" strokeWidth="1" />
      <ellipse cx="0" cy="-12" rx="18" ry="8" fill="none" stroke={accent} strokeWidth="1" opacity="0.6" />
      <circle cx="0" cy="-12" r="3.2" fill={accent} opacity="0.85" />

      {[-4, 8, 20].map((y, idx) => (
        <g key={y}>
          <circle cx="-17" cy={y} r="2" fill={idx === 0 ? "var(--green)" : accent} />
          <circle cx="-10" cy={y + 2.5} r="1.5" fill={accent} opacity="0.65" />
          <line x1="2" y1={y + 3.5} x2="18" y2={y - 1} stroke={accent} strokeWidth="1.2" opacity="0.55" />
        </g>
      ))}
    </g>
  );
}

export function IsoCloud({ accent, hasKey }: { accent: string; hasKey?: boolean }) {
  const fill = `color-mix(in srgb, ${accent} 22%, var(--panel))`;
  const depthFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={39} ry={15} y={24} />
      <path
        d="M -38 13 C -48 13 -50 2 -40 -2 L -40 8 C -50 12 -46 24 -34 24 L 36 24 C 46 24 50 12 40 8 L 40 -2 C 48 4 46 13 36 13 Z"
        fill={depthFill}
        stroke={accent}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M -36 14 C -47 14 -50 -3 -35 -7 C -32 -26 -5 -32 10 -19 C 26 -28 46 -13 39 2 C 47 6 44 14 34 14 Z"
        fill={fill}
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M -31 -6 C -28 -22 -6 -28 9 -16 C 23 -24 38 -13 34 -1"
        fill="none"
        stroke="white"
        strokeOpacity="0.48"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {hasKey ? (
        <g stroke={accent} strokeWidth="1.5" fill="var(--panel)">
          <rect x="-14" y="-15" width="28" height="20" rx="3" />
          {[-8, 0, 8].map((px) => (
            <g key={px} strokeWidth="1.2">
              <line x1={px} y1="-19" x2={px} y2="-15" />
              <line x1={px} y1="5" x2={px} y2="9" />
            </g>
          ))}
          <circle cx="-4" cy="-5" r="3.5" fill="none" />
          <path d="M -0.5 -5 L 8.5 -5 L 8.5 -1.5 M 5 -5 L 5 -2" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g stroke={accent} strokeWidth="1.2" fill="none">
          <circle cx="0" cy="-3" r="12" fill="var(--panel)" />
          <ellipse cx="0" cy="-3" rx="5.5" ry="12" />
          <line x1="-12" y1="-3" x2="12" y2="-3" />
          <path d="M -10 -9 Q 0 -6 10 -9" />
          <path d="M -10 3 Q 0 0 10 3" />
          <circle cx="-8.5" cy="-7" r="1.8" fill={accent} />
          <circle cx="8.5" cy="1" r="1.8" fill={accent} />
        </g>
      )}
    </g>
  );
}
