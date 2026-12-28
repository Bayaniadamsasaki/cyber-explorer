import type { WireField, WireHexPayload, WireLayer } from "@/types/inspector";

function parseMac(mac: string): number[] {
  return mac.split(":").map((part) => Number.parseInt(part, 16) & 0xff);
}

function parseIpv4(ip: string): number[] {
  return ip.split(".").map((part) => Number.parseInt(part, 10) & 0xff);
}

function uint16Bytes(value: number): [number, number] {
  return [(value >> 8) & 0xff, value & 0xff];
}

export interface ArpPacketInput {
  seenOn: string;
  srcMac: string;
  dstMac: string;
  opcode: 1 | 2; // 1 = request, 2 = reply
  senderMac: string;
  senderIp: string;
  targetMac: string;
  targetIp: string;
  isSpoofed?: boolean;
}

/**
 * Generates an authentic 42-byte Ethernet II + ARP frame with exact byte offsets
 * so the WireHexView inspector highlights matching bytes on hover/selection.
 */
export function buildArpWirePayload(input: ArpPacketInput): WireHexPayload {
  const dstMacBytes = parseMac(input.dstMac);
  const srcMacBytes = parseMac(input.srcMac);
  const ethertype = [0x08, 0x06]; // ARP

  const arpBytes = [
    0x00, 0x01, // HTYPE Ethernet (1)
    0x08, 0x00, // PTYPE IPv4 (0x0800)
    0x06,       // HLEN
    0x04,       // PLEN
    ...uint16Bytes(input.opcode),
    ...parseMac(input.senderMac),
    ...parseIpv4(input.senderIp),
    ...parseMac(input.targetMac),
    ...parseIpv4(input.targetIp),
  ];

  const bytes = [...dstMacBytes, ...srcMacBytes, ...ethertype, ...arpBytes];

  const layers: WireLayer[] = [
    {
      id: "eth",
      name: "Ethernet II",
      summary: `${input.srcMac} → ${input.dstMac}`,
      tone: "grey",
      from: 0,
      to: 14,
    },
    {
      id: "arp",
      name: input.isSpoofed ? "ARP (Spoofed Gratuitous Reply)" : "Address Resolution Protocol",
      summary: input.opcode === 1 ? "Who has?" : "Is at",
      tone: input.isSpoofed ? "red" : "amber",
      from: 14,
      to: 42,
    },
  ];

  const fields: WireField[] = [
    {
      layerId: "eth",
      name: "Destination MAC",
      value: input.dstMac,
      note:
        input.dstMac === "ff:ff:ff:ff:ff:ff"
          ? "Broadcast frame sent to every host on the L2 segment."
          : "Target L2 hardware address on the local switch.",
      from: 0,
      to: 6,
      isExample: true,
    },
    {
      layerId: "eth",
      name: "Source MAC",
      value: input.srcMac,
      note: "Network card transmitting this frame.",
      from: 6,
      to: 12,
      isExample: true,
    },
    {
      layerId: "eth",
      name: "EtherType",
      value: "0x0806 (ARP)",
      note: "Identifies the payload as an ARP message.",
      from: 12,
      to: 14,
    },
    {
      layerId: "arp",
      name: "Opcode",
      value: input.opcode === 1 ? "1 (Request)" : "2 (Reply)",
      note:
        input.opcode === 2 && input.isSpoofed
          ? "Unsolicited ARP Reply: overwrites victim ARP cache without a prior request."
          : "ARP operation code.",
      from: 20,
      to: 22,
    },
    {
      layerId: "arp",
      name: "Sender MAC address",
      value: input.senderMac,
      note: input.isSpoofed
        ? "Attacker inserts its own MAC address while claiming the gateway IP."
        : "Hardware address of the sender.",
      from: 22,
      to: 28,
      isExample: true,
    },
    {
      layerId: "arp",
      name: "Sender IP address",
      value: input.senderIp,
      note: input.isSpoofed
        ? "Forged identity: claims to be the default gateway!"
        : "IPv4 address of the sender.",
      from: 28,
      to: 32,
    },
    {
      layerId: "arp",
      name: "Target MAC address",
      value: input.targetMac,
      from: 32,
      to: 38,
      isExample: true,
    },
    {
      layerId: "arp",
      name: "Target IP address",
      value: input.targetIp,
      from: 38,
      to: 42,
    },
  ];

  return { kind: "wire", seenOn: input.seenOn, bytes, layers, fields };
}
