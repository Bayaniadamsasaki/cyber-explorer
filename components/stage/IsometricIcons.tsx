import type { TopologyNodeId } from "@/types/topology";

const ISO_X = 0.866;
const ISO_Y = 0.46;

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

/** Soft multi-layered 3D floor contact shadow directly beneath device (no square board) */
function ContactShadow({ rx = 34, ry = 15, y = 16 }: { rx?: number; ry?: number; y?: number }) {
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
        points={pts([
          [x0, y1, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x0, y1, z1],
        ])}
        fill={leftFill}
      />
      <polygon
        points={pts([
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x1, y0, z1],
        ])}
        fill={rightFill}
      />
      <polygon
        points={pts([
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ])}
        fill={topFill}
      />
      {/* 3D specular bevel highlight along upper ridges */}
      <polyline
        points={pts([
          [x0, y1, z1],
          [x1, y1, z1],
          [x1, y0, z1],
        ])}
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

/** High-detail 3D Isometric Workstation Laptop (Attacker terminal vs Victim browser) */
function IsoLaptop({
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

      {/* Lower aluminum base */}
      <IsoBox
        w={58}
        d={46}
        h={5.5}
        stroke={accent}
        topFill={topFill}
        leftFill={sideFill}
        rightFill={darkFill}
      />

      {/* Side USB-C / Ethernet ports on front-right edge */}
      <g fill={accent} opacity="0.75">
        <rect x={p(29, -8, 2)[0] - 1.5} y={p(29, -8, 2)[1]} width="3" height="2" rx="0.5" />
        <rect x={p(29, 2, 2)[0] - 1.5} y={p(29, 2, 2)[1]} width="3" height="2" rx="0.5" />
      </g>

      {/* Recessed keyboard well */}
      <polygon
        points={pts([
          [-23, -15, 5.7],
          [23, -15, 5.7],
          [23, 10, 5.7],
          [-23, 10, 5.7],
        ])}
        fill={`color-mix(in srgb, ${accent} 10%, var(--panel))`}
        stroke={accent}
        strokeWidth="0.9"
      />
      {/* Keycap grid */}
      <g stroke={accent} strokeWidth="0.85" opacity="0.75">
        {[-10, -4, 2, 8].map((ky) => (
          <line key={ky} {...lineCoords([-21, ky, 5.8], [21, ky, 5.8])} />
        ))}
        {[-15, -8, -1, 6, 13].map((kx) => (
          <line key={kx} {...lineCoords([kx, -14, 5.8], [kx, 9, 5.8])} />
        ))}
      </g>

      {/* Multi-touch trackpad + click split */}
      <polygon
        points={pts([
          [-10, 12.5, 5.8],
          [10, 12.5, 5.8],
          [10, 20.5, 5.8],
          [-10, 20.5, 5.8],
        ])}
        fill={sideFill}
        stroke={accent}
        strokeWidth="1"
      />

      {/* Hinge cylinder */}
      <line
        {...lineCoords([-23, screenBackY, 6], [23, screenBackY, 6])}
        stroke={accent}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Outer display lid */}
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

      {/* Inner display panel */}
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
          {/* Window header bar + 3 control dots */}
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
          {/* Terminal prompt >_ + code lines */}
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
          {/* Exploit diamond badge */}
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
          {/* Browser address bar + padlock + page card */}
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

/** High-detail 3D Multi-Tier Database Cylinder */
function IsoDatabase({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const bodyFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const bandFill = `color-mix(in srgb, ${accent} 24%, var(--panel))`;
  const shadeRight = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={34} ry={15} y={24} />
      {/* Base & curved 3D body */}
      <path
        d="M -29 -12 L -29 24 A 29 13.5 0 0 0 29 24 L 29 -12 Z"
        fill={bodyFill}
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Right-half cylindrical depth shading */}
      <path
        d="M 4 -12 L 4 36.8 A 29 13.5 0 0 0 29 24 L 29 -12 A 29 13.5 0 0 1 4 0.5 Z"
        fill={shadeRight}
        opacity="0.7"
      />
      {/* Highlight platter band */}
      <path
        d="M -29 0 A 29 13.5 0 0 0 29 0 L 29 11 A 29 13.5 0 0 1 -29 11 Z"
        fill={bandFill}
        opacity="0.75"
      />
      {/* Platter bevel seams */}
      <path d="M -29 0 A 29 13.5 0 0 0 29 0" fill="none" stroke={accent} strokeWidth="1.4" />
      <path d="M -29 12 A 29 13.5 0 0 0 29 12" fill="none" stroke={accent} strokeWidth="1.4" />
      {/* Specular highlight line on left side */}
      <line x1="-22" y1="-3" x2="-22" y2="27" stroke="white" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
      {/* Top platter cap */}
      <ellipse cx="0" cy="-12" rx="29" ry="13.5" fill={topFill} stroke={accent} strokeWidth="1.7" />
      <ellipse cx="0" cy="-12" rx="26.5" ry="11.8" fill="none" stroke="white" strokeOpacity="0.42" strokeWidth="1" />
      <ellipse cx="0" cy="-12" rx="18" ry="8" fill="none" stroke={accent} strokeWidth="1" opacity="0.6" />
      <circle cx="0" cy="-12" r="3.2" fill={accent} opacity="0.85" />

      {/* Platter activity LEDs & ventilation slits */}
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

/** High-detail 3D Extruded Cloud (Internet / Cloud IMDS) */
function IsoCloud({ accent, hasKey }: { accent: string; hasKey?: boolean }) {
  const fill = `color-mix(in srgb, ${accent} 22%, var(--panel))`;
  const depthFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={39} ry={15} y={24} />
      {/* 3D lower extruded skirt */}
      <path
        d="M -38 13 C -48 13 -50 2 -40 -2 L -40 8 C -50 12 -46 24 -34 24 L 36 24 C 46 24 50 12 40 8 L 40 -2 C 48 4 46 13 36 13 Z"
        fill={depthFill}
        stroke={accent}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Upper sculpted cloud lobes */}
      <path
        d="M -36 14 C -47 14 -50 -3 -35 -7 C -32 -26 -5 -32 10 -19 C 26 -28 46 -13 39 2 C 47 6 44 14 34 14 Z"
        fill={fill}
        stroke={accent}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* 3D specular dome rim */}
      <path
        d="M -31 -6 C -28 -22 -6 -28 9 -16 C 23 -24 38 -13 34 -1"
        fill="none"
        stroke="white"
        strokeOpacity="0.48"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {hasKey ? (
        /* Security chip + key core for Cloud IMDS */
        <g stroke={accent} strokeWidth="1.5" fill="var(--panel)">
          <rect x="-14" y="-15" width="28" height="20" rx="3" />
          {/* Microchip pins */}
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
        /* Wireframe Globe + orbital nodes */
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

/** High-detail 3D Rack Server Tower with hot-swap drive sleds, cooling vents & role emblem */
function IsoServerTower({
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

      {/* Top roof cooling vents */}
      <g stroke={accent} strokeWidth="1.1" opacity="0.65">
        {[-12, -5, 2, 9].map((vy) => (
          <line key={vy} {...lineCoords([-13, vy, 60.2], [13, vy, 60.2])} />
        ))}
      </g>

      {/* 4 Hot-swap U-bays on front-left face */}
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
          {/* Drive handle latch + slots */}
          <line {...lineCoords([-14, 22.3, zPos + 0.5], [4, 22.3, zPos + 0.5])} stroke={accent} strokeWidth="1.3" opacity="0.7" />
          {/* Dual activity LEDs */}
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

      {/* Side louver vents */}
      <g stroke={accent} strokeWidth="1" opacity="0.5">
        {[14, 19, 24, 29].map((zL) => (
          <line key={zL} {...lineCoords([22.2, -12, zL], [22.2, 12, zL])} />
        ))}
      </g>

      {/* Role-specific emblem */}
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

/** High-detail 3D Enterprise Router with RJ45 port sockets, LED bar & dual antennas */
function IsoRouter({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={34} ry={15} y={18} />
      {/* Dual articulated antennas with base collars */}
      {[-16, 16].map((ax) => (
        <g key={ax}>
          <line {...lineCoords([ax, -16, 18], [ax, -16, 46])} stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx={p(ax, -16, 47)[0]} cy={p(ax, -16, 47)[1]} r="2.6" fill={accent} />
        </g>
      ))}

      <IsoBox
        w={56}
        d={44}
        h={18}
        stroke={accent}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
      />

      {/* Top directional cross arrows */}
      <g stroke={accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.85">
        <line {...lineCoords([-14, 0, 18.3], [14, 0, 18.3])} />
        <line {...lineCoords([0, -11, 18.3], [0, 11, 18.3])} />
      </g>

      {/* 4 RJ45 Ethernet ports + status LEDs on front-left */}
      {[-17, -7, 3, 13].map((px, i) => (
        <g key={px}>
          <polygon
            points={pts([
              [px - 3, 22.2, 4],
              [px + 3, 22.2, 4],
              [px + 3, 22.2, 10],
              [px - 3, 22.2, 10],
            ])}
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

/** High-detail 3D WAF / Layered Inspection Firewall */
function IsoWafShield({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 28%, var(--panel))`;
  const leftFill = `color-mix(in srgb, ${accent} 13%, var(--panel))`;
  const rightFill = `color-mix(in srgb, ${accent} 38%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={33} ry={15} y={19} />
      {/* Secondary rear inspection plate */}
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
      {/* Front main firewall wall */}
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
      {/* Brick / packet-filter seams */}
      <g stroke={accent} strokeWidth="1" opacity="0.5">
        <line {...lineCoords([-25, 12.2, 31], [25, 12.2, 31])} />
        <line {...lineCoords([-25, 12.2, 16], [25, 12.2, 16])} />
        <line {...lineCoords([-10, 12.2, 16], [-10, 12.2, 31])} />
        <line {...lineCoords([10, 12.2, 16], [10, 12.2, 31])} />
      </g>
      {/* Raised protective shield emblem */}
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

/** High-detail 3D Dual-Display SIEM / SOC Workstation */
function IsoSiemConsole({ accent }: { accent: string }) {
  const topFill = `color-mix(in srgb, ${accent} 26%, var(--panel))`;
  const sideFill = `color-mix(in srgb, ${accent} 12%, var(--panel))`;
  const darkFill = `color-mix(in srgb, ${accent} 36%, color-mix(in srgb, var(--ink-strong) 8%, var(--panel)))`;

  return (
    <g>
      <ContactShadow rx={36} ry={16} y={20} />
      {/* Desk console */}
      <IsoBox
        w={58}
        d={38}
        h={11}
        stroke={accent}
        topFill={topFill}
        leftFill={sideFill}
        rightFill={darkFill}
      />
      {/* Keyboard pad on desk */}
      <polygon
        points={pts([
          [-16, 4, 11.3],
          [14, 4, 11.3],
          [14, 14, 11.3],
          [-16, 14, 11.3],
        ])}
        fill="var(--panel)"
        stroke={accent}
        strokeWidth="0.9"
      />
      {/* Main Telemetry Display */}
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
      {/* Side Alert Wing Monitor */}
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
      {/* Live waveform + bar telemetry */}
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
      {/* Alert bar columns below waveform */}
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
