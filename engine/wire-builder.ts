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
  opcode: 1 | 2;
  senderMac: string;
  senderIp: string;
  targetMac: string;
  targetIp: string;
  isSpoofed?: boolean;
}

/**
 * Merakit frame Ethernet II + ARP 42-byte dengan offset byte akurat
 * untuk inspeksi interaktif pada WireHexView.
 */
export function buildArpWirePayload(input: ArpPacketInput): WireHexPayload {
  const dstMacBytes = parseMac(input.dstMac);
  const srcMacBytes = parseMac(input.srcMac);
  const ethertype = [0x08, 0x06];

  const arpBytes = [
    0x00, 0x01,
    0x08, 0x00,
    0x06,
    0x04,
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
      name: input.isSpoofed
        ? "ARP (Balasan Palsu / Spoofed)"
        : "Address Resolution Protocol",
      summary: input.opcode === 1 ? "Siapa pemilik IP?" : "Berada di MAC",
      tone: input.isSpoofed ? "red" : "amber",
      from: 14,
      to: 42,
    },
  ];

  const fields: WireField[] = [
    {
      layerId: "eth",
      name: "MAC Tujuan",
      value: input.dstMac,
      note:
        input.dstMac === "ff:ff:ff:ff:ff:ff"
          ? "Frame broadcast yang dikirim ke semua host dalam segmen L2."
          : "Alamat hardware Layer-2 tujuan di switch lokal.",
      from: 0,
      to: 6,
      isExample: true,
    },
    {
      layerId: "eth",
      name: "MAC Sumber",
      value: input.srcMac,
      note: "Kartu jaringan yang memancarkan frame ini.",
      from: 6,
      to: 12,
      isExample: true,
    },
    {
      layerId: "eth",
      name: "EtherType",
      value: "0x0806 (ARP)",
      note: "Menandakan isi frame adalah pesan ARP.",
      from: 12,
      to: 14,
    },
    {
      layerId: "arp",
      name: "Opcode",
      value: input.opcode === 1 ? "1 (Request)" : "2 (Reply)",
      note:
        input.opcode === 2 && input.isSpoofed
          ? "ARP Reply tanpa permintaan: menimpa cache ARP korban secara sepihak."
          : "Kode operasi ARP.",
      from: 20,
      to: 22,
    },
    {
      layerId: "arp",
      name: "Alamat MAC Pengirim",
      value: input.senderMac,
      note: input.isSpoofed
        ? "Penyerang menyisipkan MAC miliknya sambil mengklaim IP gateway."
        : "Alamat hardware pengirim.",
      from: 22,
      to: 28,
      isExample: true,
    },
    {
      layerId: "arp",
      name: "Alamat IP Pengirim",
      value: input.senderIp,
      note: input.isSpoofed
        ? "Identitas palsu: mengaku sebagai default gateway!"
        : "Alamat IPv4 pengirim.",
      from: 28,
      to: 32,
    },
    {
      layerId: "arp",
      name: "Alamat MAC Target",
      value: input.targetMac,
      from: 32,
      to: 38,
      isExample: true,
    },
    {
      layerId: "arp",
      name: "Alamat IP Target",
      value: input.targetIp,
      from: 38,
      to: 42,
    },
  ];

  return { kind: "wire", seenOn: input.seenOn, bytes, layers, fields };
}
