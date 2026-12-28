import type { TopologyNodeId } from "@/types/topology";

const ISO_X = 0.866;
const ISO_Y = 0.46;

/**
 * Projects 3D isometric coordinates (x: right-down, y: left-down, z: up)
 * into 2D SVG coordinates.
 */
function p(x: number, y: number, z = 0): [number, number] {
  return [(x - y) * ISO_X, (x + y) * ISO_Y - z];
}

function pts(coords: Array<[number, number, number]>): string {
  return coords
    .map(([x, y, z]) => {
      const [sx, sy] = p(x, y, z);
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(" ");
}

function lineCoords(a: [number, number, number], b: [number, number, number]) {
  const [x1, y1] = p(...a);
  const [x2, y2] = p(...b);
  return { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) };
}

interface BoxProps {
  x?: number;
  y?: number;
  z?: number;
  w: number; // width along +x
  d: number; // depth along +y
  h: number; // height along +z
  stroke: string;
  topFill: string;
  leftFill: string;
  rightFill: string;
  strokeWidth?: number;
}

/** Draws a 3-face isometric prism centered on (x, y) at base z */
function IsoBox({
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
  strokeWidth = 1.6,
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
      {/* Left-front face (+y side) */}
      <polygon
        points={pts([
          [x0, y1, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x0, y1, z1],
        ])}
        fill={leftFill}
      />
      {/* Right-front face (+x side) */}
      <polygon
        points={pts([
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x1, y0, z1],
        ])}
        fill={rightFill}
      />
      {/* Top face */}
      <polygon
        points={pts([
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ])}
        fill={topFill}
      />
    </g>
  );
}

/** Isometric laptop used by Attacker & Victim Browser */
function IsoLaptop({
  accent,
  variant,
}: {
  accent: string;
  variant: "attacker" | "victim";
}) {
  const topFill = `color-mix(in srgb, ${accent} 16%, var(--panel))`;
  const sideFill = `color-mix(in srgb, ${accent} 8%, var(--panel))`;
  const darkFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;

  // Keyboard grid lines on the base deck
  const keyRows = [-12, -5, 2, 9];
  const screenTiltZ = 42;
  const screenBackY = -20;
  const screenTiltY = -29;

  return (
    <g>
      {/* Laptop base chassis */}
      <IsoBox
        w={56}
        d={44}
        h={5}
        stroke={accent}
        topFill={topFill}
        leftFill={sideFill}
        rightFill={darkFill}
      />

      {/* Keyboard keys */}
      <g stroke={accent} strokeWidth="0.9" opacity="0.75">
        {keyRows.map((ky) => (
          <line key={ky} {...lineCoords([-20, ky, 5.2], [20, ky, 5.2])} />
        ))}
        {[-12, -4, 4, 12].map((kx) => (
          <line key={kx} {...lineCoords([kx, -14, 5.2], [kx, 10, 5.2])} />
        ))}
      </g>

      {/* Trackpad */}
      <polygon
        points={pts([
          [-9, 13, 5.3],
          [9, 13, 5.3],
          [9, 20, 5.3],
          [-9, 20, 5.3],
        ])}
        fill={sideFill}
        stroke={accent}
        strokeWidth="1"
      />

      {/* Tilted display lid */}
      <polygon
        points={pts([
          [-28, screenBackY, 5],
          [28, screenBackY, 5],
          [28, screenTiltY, screenTiltZ],
          [-28, screenTiltY, screenTiltZ],
        ])}
        fill={topFill}
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      {/* Inner screen bezel */}
      <polygon
        points={pts([
          [-23, screenBackY - 1, 9],
          [23, screenBackY - 1, 9],
          [23, screenTiltY + 1, screenTiltZ - 4],
          [-23, screenTiltY + 1, screenTiltZ - 4],
        ])}
        fill="var(--panel)"
        stroke={accent}
        strokeWidth="1.1"
      />

      {variant === "attacker" ? (
        /* Terminal prompt >_ + alert symbol */
        <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
          <polyline
            points={pts([
              [-15, screenBackY - 4, 29],
              [-10, screenBackY - 4, 26],
              [-15, screenBackY - 4, 23],
            ])}
          />
          <line {...lineCoords([-6, screenBackY - 4, 23], [2, screenBackY - 4, 23])} />
          <line {...lineCoords([-15, screenBackY - 3, 17], [14, screenBackY - 3, 17])} opacity="0.55" strokeWidth="1.2" />
          <line {...lineCoords([-15, screenBackY - 2, 13], [8, screenBackY - 2, 13])} opacity="0.55" strokeWidth="1.2" />
          {/* Warning diamond */}
          <polygon
            points={pts([
              [12, screenBackY - 5, 31],
              [18, screenBackY - 5, 27],
              [12, screenBackY - 5, 23],
              [6, screenBackY - 5, 27],
            ])}
            fill={accent}
            stroke="none"
          />
        </g>
      ) : (
        /* Clean browser UI + padlock inside screen */
        <g stroke={accent} strokeWidth="1.2" fill="none">
          <line {...lineCoords([-19, screenBackY - 5, 30], [19, screenBackY - 5, 30])} />
          <line {...lineCoords([-16, screenBackY - 3, 23], [16, screenBackY - 3, 23])} opacity="0.6" />
          <line {...lineCoords([-16, screenBackY - 2, 18], [10, screenBackY - 2, 18])} opacity="0.5" />
          <line {...lineCoords([-16, screenBackY - 1.5, 13], [14, screenBackY - 1.5, 13])} opacity="0.4" />
        </g>
      )}
    </g>
  );
}

/** Isometric multi-tier database cylinder stack */
function IsoDatabase({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 18%, var(--panel))`;
  const bodyFill = `color-mix(in srgb, ${accent} 8%, var(--panel))`;
  const tiers = [22, 8, -6];

  return (
    <g>
      {/* Extruded cylinder body */}
      <path
        d="M -28 -8 L -28 24 A 28 13 0 0 0 28 24 L 28 -8 Z"
        fill={bodyFill}
        stroke={accent}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Disk tier separators */}
      <path
        d="M -28 3 A 28 13 0 0 0 28 3"
        fill="none"
        stroke={accent}
        strokeWidth="1.4"
      />
      <path
        d="M -28 14 A 28 13 0 0 0 28 14"
        fill="none"
        stroke={accent}
        strokeWidth="1.4"
      />
      {/* Top cap */}
      <ellipse
        cx="0"
        cy="-8"
        rx="28"
        ry="13"
        fill={topFill}
        stroke={accent}
        strokeWidth="1.8"
      />
      {/* Inner concentric ring on top cap */}
      <ellipse
        cx="0"
        cy="-8"
        rx="16"
        ry="7"
        fill="none"
        stroke={accent}
        strokeWidth="1"
        opacity="0.55"
      />
      {/* Front status LEDs per disk platter */}
      {tiers.map((y, idx) => (
        <g key={y}>
          <circle cx="-13" cy={y} r="2" fill={accent} />
          <circle cx="-6" cy={y + 2} r="1.5" fill={accent} opacity={idx === 0 ? 0.9 : 0.45} />
        </g>
      ))}
    </g>
  );
}

/** Isometric 3D Cloud + Wireframe Globe */
function IsoCloud({ accent, hasKey }: { accent: string; hasKey?: boolean }) {
  const fill = `color-mix(in srgb, ${accent} 13%, var(--panel))`;
  const depthFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;

  return (
    <g>
      {/* 3D bottom extrusion */}
      <path
        d="M -36 14 C -46 14 -48 2 -38 -2 L -38 6 C -48 10 -44 22 -32 22 L 34 22 C 44 22 48 10 38 6 L 38 -2 C 46 4 44 14 34 14 Z"
        fill={depthFill}
        stroke={accent}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Main cloud silhouette */}
      <path
        d="M -34 14 C -45 14 -48 -3 -34 -7 C -31 -25 -5 -30 9 -18 C 25 -26 44 -12 37 2 C 45 6 42 14 32 14 Z"
        fill={fill}
        stroke={accent}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {hasKey ? (
        /* Key + Chip emblem for Cloud IMDS */
        <g stroke={accent} strokeWidth="1.7" fill="var(--panel)">
          <rect x="-12" y="-13" width="24" height="18" rx="2" />
          <circle cx="-3" cy="-4" r="3.5" fill="none" />
          <path d="M 0.5 -4 L 8 -4 L 8 -1 M 5 -4 L 5 -1.5" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        /* Wireframe Globe inside Internet cloud */
        <g stroke={accent} strokeWidth="1.2" fill="none">
          <circle cx="0" cy="-3" r="11" fill="var(--panel)" />
          <ellipse cx="0" cy="-3" rx="5" ry="11" />
          <line x1="-11" y1="-3" x2="11" y2="-3" />
          <path d="M -9 -8.5 Q 0 -6 9 -8.5" />
          <path d="M -9 2.5 Q 0 0 9 2.5" />
        </g>
      )}
    </g>
  );
}

/** Isometric Rack Server Tower (Web, App, DNS, DC, C2) */
function IsoServerTower({
  accent,
  emblem,
}: {
  accent: string;
  emblem: "web" | "api" | "dns" | "ad" | "c2";
}) {
  const topFill = `color-mix(in srgb, ${accent} 18%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 9%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 22%, var(--panel))`;

  return (
    <g>
      <IsoBox
        w={42}
        d={42}
        h={56}
        z={0}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
        strokeWidth={1.7}
      />

      {/* 3 Server Rack U-Units on left-front face */}
      {[42, 27, 12].map((zPos, idx) => (
        <g key={zPos}>
          <line
            {...lineCoords([-16, 21.2, zPos], [16, 21.2, zPos])}
            stroke={accent}
            strokeWidth="1.2"
          />
          {/* Drive bays */}
          <line
            {...lineCoords([-15, 21.2, zPos - 5], [3, 21.2, zPos - 5])}
            stroke={accent}
            strokeWidth="1.1"
            opacity="0.65"
          />
          {/* Status LED */}
          {(() => {
            const [lx, ly] = p(13, 21.5, zPos - 5);
            return (
              <circle
                cx={lx}
                cy={ly}
                r="2"
                fill={idx === 0 ? accent : "var(--green)"}
              />
            );
          })()}
        </g>
      ))}

      {/* Top grille lines */}
      <g stroke={accent} strokeWidth="1" opacity="0.6">
        <line {...lineCoords([-12, -10, 56.2], [12, -10, 56.2])} />
        <line {...lineCoords([-12, -3, 56.2], [12, -3, 56.2])} />
        <line {...lineCoords([-12, 4, 56.2], [12, 4, 56.2])} />
      </g>

      {/* Right-side louver or emblem */}
      {emblem === "c2" && (
        <g stroke={accent} strokeWidth="1.5" fill="none">
          <line {...lineCoords([0, 0, 56], [0, 0, 74])} />
          <circle cx={p(0, 0, 75)[0]} cy={p(0, 0, 75)[1]} r="2.5" fill={accent} />
          <path d="M -8 -58 A 10 10 0 0 1 8 -58" transform={`translate(${p(0, 0, 14)[0]} ${p(0, 0, 14)[1]})`} />
        </g>
      )}
      {emblem === "ad" && (
        /* Crown / Identity tree hint on right face */
        <g stroke={accent} strokeWidth="1.4" fill="none">
          <line {...lineCoords([21.3, 0, 38], [21.3, 0, 26])} />
          <line {...lineCoords([21.3, -8, 26], [21.3, 8, 26])} />
          <line {...lineCoords([21.3, -8, 26], [21.3, -8, 18])} />
          <line {...lineCoords([21.3, 8, 26], [21.3, 8, 18])} />
        </g>
      )}
      {emblem === "dns" && (
        <g stroke={accent} strokeWidth="1.3" fill="none" opacity="0.85">
          <circle cx={p(21.5, 0, 30)[0]} cy={p(21.5, 0, 30)[1]} r="7" />
          <line x1={p(21.5, 0, 30)[0] - 7} y1={p(21.5, 0, 30)[1]} x2={p(21.5, 0, 30)[0] + 7} y2={p(21.5, 0, 30)[1]} />
        </g>
      )}
    </g>
  );
}

/** Isometric Router with dual antennas and 4 Ethernet ports */
function IsoRouter({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 18%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 9%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;

  return (
    <g>
      {/* Dual antennas */}
      <g stroke={accent} strokeWidth="2.2" strokeLinecap="round">
        <line {...lineCoords([-14, -14, 16], [-14, -14, 42])} />
        <line {...lineCoords([14, -14, 16], [14, -14, 42])} />
      </g>
      {[p(-14, -14, 43), p(14, -14, 43)].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.5" fill={accent} />
      ))}

      {/* Main chassis */}
      <IsoBox
        w={52}
        d={42}
        h={16}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
      />

      {/* Crossed directional arrows on top face */}
      <g stroke={accent} strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
        <line {...lineCoords([-12, 0, 16.3], [12, 0, 16.3])} />
        <line {...lineCoords([0, -10, 16.3], [0, 10, 16.3])} />
      </g>

      {/* Front LEDs & ports */}
      {[-14, -6, 2, 10].map((px, i) => {
        const [cx, cy] = p(px, 21.4, 8);
        return (
          <circle
            key={px}
            cx={cx}
            cy={cy}
            r="1.9"
            fill={i === 0 ? "var(--green)" : accent}
          />
        );
      })}
    </g>
  );
}

/** Isometric WAF / Firewall Barrier with Protective Shield */
function IsoWafShield({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 18%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 10%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;

  return (
    <g>
      <IsoBox
        w={48}
        d={22}
        h={44}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
      />
      {/* Brick / inspection wall lines */}
      <g stroke={accent} strokeWidth="1" opacity="0.5">
        <line {...lineCoords([-24, 11.2, 30], [24, 11.2, 30])} />
        <line {...lineCoords([-24, 11.2, 15], [24, 11.2, 15])} />
        <line {...lineCoords([0, 11.2, 30], [0, 11.2, 44])} />
        <line {...lineCoords([-10, 11.2, 15], [-10, 11.2, 30])} />
        <line {...lineCoords([10, 11.2, 15], [10, 11.2, 30])} />
      </g>
      {/* Shield crest overlay */}
      <g transform="translate(0 -4)">
        <path
          d="M 0 -22 L 15 -15 L 15 0 C 15 10 0 17 0 17 C 0 17 -15 10 -15 0 L -15 -15 Z"
          fill="var(--panel)"
          stroke={accent}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M -6 -2 L -1 3 L 7 -6"
          fill="none"
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

/** Isometric SIEM / SOC Monitoring Console */
function IsoSiemConsole({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 16%, var(--panel))`;
  const sideFill = `color-mix(in srgb, ${accent} 10%, var(--panel))`;
  const darkFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;

  return (
    <g>
      {/* Desk / chassis base */}
      <IsoBox
        w={54}
        d={36}
        h={12}
        stroke={accent}
        topFill={topFill}
        leftFill={sideFill}
        rightFill={darkFill}
      />
      {/* Monitoring screen stand */}
      <IsoBox
        x={0}
        y={-8}
        z={12}
        w={46}
        d={8}
        h={30}
        stroke={accent}
        topFill={topFill}
        leftFill="var(--panel)"
        rightFill={darkFill}
      />
      {/* Live telemetry pulse waveform on screen */}
      <polyline
        points={pts([
          [-18, -3.5, 26],
          [-10, -3.5, 26],
          [-6, -3.5, 34],
          [-1, -3.5, 19],
          [4, -3.5, 31],
          [9, -3.5, 26],
          [18, -3.5, 26],
        ])}
        fill="none"
        stroke={accent}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function renderIsometricNodeIcon(id: TopologyNodeId, accent: string) {
  switch (id) {
    case "attacker":
      return <IsoLaptop accent={accent} variant="attacker" />;
    case "victim-browser":
      return <IsoLaptop accent={accent} variant="victim" />;
    case "database":
      return <IsoDatabase accent={accent} />;
    case "internet":
      return <IsoCloud accent={accent} />;
    case "cloud-imds":
      return <IsoCloud accent={accent} hasKey />;
    case "waf":
      return <IsoWafShield accent={accent} />;
    case "router":
      return <IsoRouter accent={accent} />;
    case "siem":
      return <IsoSiemConsole accent={accent} />;
    case "web-server":
      return <IsoServerTower accent={accent} emblem="web" />;
    case "app-server":
      return <IsoServerTower accent={accent} emblem="api" />;
    case "dns":
      return <IsoServerTower accent={accent} emblem="dns" />;
    case "domain-controller":
      return <IsoServerTower accent={accent} emblem="ad" />;
    case "c2-server":
      return <IsoServerTower accent={accent} emblem="c2" />;
  }
}
