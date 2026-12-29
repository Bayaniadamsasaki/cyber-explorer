import { parseIpv4, parseMac, uint16Bytes } from "@/engine/wire/utils";
import type { WireHexPayload } from "@/types/inspector";

export interface TcpSynInput {
  seenOn: string;
  srcMac: string;
  dstMac: string;
  srcIp: string;
  dstIp: string;
  srcPort: number;
  dstPort: number;
  isFlood?: boolean;
}

/**
 * Merakit frame Ethernet II + IPv4 + TCP SYN (54 byte) untuk simulasi SYN Flood.
 */
export function buildTcpSynWirePayload(input: TcpSynInput): WireHexPayload {
  const eth = [...parseMac(input.dstMac), ...parseMac(input.srcMac), 0x08, 0x00];
  const ip = [
    0x45, 0x00, 0x00, 0x28,
    0x1a, 0x2b, 0x40, 0x00,
    0x40, 0x06, 0x00, 0x00,
    ...parseIpv4(input.srcIp),
    ...parseIpv4(input.dstIp),
  ];
  const tcp = [
    ...uint16Bytes(input.srcPort),
    ...uint16Bytes(input.dstPort),
    0x00, 0x00, 0x00, 0x01,
    0x00, 0x00, 0x00, 0x00,
    0x50, 0x02, 0xff, 0xff,
    0x00, 0x00, 0x00, 0x00,
  ];
  const bytes = [...eth, ...ip, ...tcp];

  return {
    kind: "wire",
    seenOn: input.seenOn,
    bytes,
    layers: [
      { id: "eth", name: "Ethernet II", tone: "grey", from: 0, to: 14 },
      { id: "ip", name: "IPv4", summary: `${input.srcIp} → ${input.dstIp}`, tone: "blue", from: 14, to: 34 },
      {
        id: "tcp",
        name: input.isFlood ? "TCP (SYN Flood / Spoofed)" : "TCP",
        summary: `${input.srcPort} → ${input.dstPort} [SYN]`,
        tone: input.isFlood ? "red" : "green",
        from: 34,
        to: 54,
      },
    ],
    fields: [
      {
        layerId: "ip",
        name: "IP Sumber",
        value: input.srcIp,
        note: input.isFlood
          ? "IP sumber dipalsukan secara acak agar server mengirim SYN-ACK ke host yang tidak pernah meminta."
          : "Alamat IPv4 pengirim.",
        from: 26,
        to: 30,
        isExample: true,
      },
      { layerId: "ip", name: "IP Tujuan", value: input.dstIp, from: 30, to: 34 },
      {
        layerId: "tcp",
        name: "Port Sumber → Tujuan",
        value: `${input.srcPort} → ${input.dstPort}`,
        from: 34,
        to: 38,
        isExample: true,
      },
      {
        layerId: "tcp",
        name: "Flags TCP",
        value: "0x002 (SYN)",
        note: "Meminta alokasi slot half-open connection di tabel SYN backlog server.",
        from: 47,
        to: 48,
      },
    ],
  };
}
