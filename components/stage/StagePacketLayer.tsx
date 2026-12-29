import { TONE_COLOR } from "@/components/stage/stageMotion";
import type { TrafficEvent } from "@/types/scenario";

interface StagePacketLayerProps {
  activeEvent: TrafficEvent;
  packetPos: { x: number; y: number };
  trail1: { x: number; y: number } | null;
  trail2: { x: number; y: number } | null;
  labelScale: number;
}

export function StagePacketLayer({
  activeEvent,
  packetPos,
  trail1,
  trail2,
  labelScale,
}: StagePacketLayerProps) {
  const color = TONE_COLOR[activeEvent.tone];

  return (
    <g>
      {trail2 && <circle cx={trail2.x} cy={trail2.y} r="3.5" fill={color} opacity="0.25" />}
      {trail1 && <circle cx={trail1.x} cy={trail1.y} r="5" fill={color} opacity="0.5" />}
      <g transform={`translate(${packetPos.x} ${packetPos.y})`}>
        <circle r="13" fill={color} opacity="0.22" />
        <circle r="6.5" fill={color} stroke="var(--panel)" strokeWidth="1.5" />
        <g transform={`translate(0 -16) scale(${labelScale.toFixed(3)})`}>
          <rect
            x="-112"
            y="-19"
            width="224"
            height="21"
            rx="10.5"
            fill="var(--panel)"
            stroke={color}
            strokeWidth="1.5"
          />
          <text
            y="-5"
            textAnchor="middle"
            className="font-mono-tech fill-(--ink-strong) text-[9.5px] font-bold"
          >
            {activeEvent.packetLabel.slice(0, 34)}
          </text>
        </g>
      </g>
    </g>
  );
}
