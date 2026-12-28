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
    0x45, 0x00, 0x00, 0x28, // Version/IHL, TOS, Total Length 40
    0x1a, 0x2b, 0x40, 0x00, // ID, Flags/Offset
    0x40, 0x06, 0x00, 0x00, // TTL 64, Proto TCP (6), Checksum
    ...parseIpv4(input.srcIp),
    ...parseIpv4(input.dstIp),
  ];
  const tcp = [
    ...uint16Bytes(input.srcPort),
    ...uint16Bytes(input.dstPort),
    0x00, 0x00, 0x00, 0x01, // Seq = 1
    0x00, 0x00, 0x00, 0x00, // Ack = 0
    0x50, 0x02, 0xff, 0xff, // Data offset 5 (20B), SYN flag (0x02), Window
    0x00, 0x00, 0x00, 0x00, // Checksum, Urgent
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
      {
        layerId: "ip",
        name: "IP Tujuan",
        value: input.dstIp,
        from: 30,
        to: 34,
      },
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

export interface DnsPacketInput {
  seenOn: string;
  srcIp: string;
  dstIp: string;
  txId: number;
  isResponse: boolean;
  answerIp?: string;
  isPoisoned?: boolean;
}

/**
 * Merakit frame IPv4 + UDP + DNS ringkas untuk inspeksi DNS Cache Poisoning.
 */
export function buildDnsWirePayload(input: DnsPacketInput): WireHexPayload {
  const eth = [...parseMac("00:00:5e:00:53:01"), ...parseMac("00:00:5e:00:53:53"), 0x08, 0x00];
  const domainBytes = [
    0x04, 0x62, 0x61, 0x6e, 0x6b, // 4 "bank"
    0x07, 0x65, 0x78, 0x61, 0x6d, 0x70, 0x6c, 0x65, // 7 "example"
    0x03, 0x63, 0x6f, 0x6d, // 3 "com"
    0x00,
    0x00, 0x01, 0x00, 0x01, // QTYPE A, QCLASS IN
  ];
  const answerBytes = input.isResponse && input.answerIp
    ? [
        0xc0, 0x0c, // Pointer ke nama domain
        0x00, 0x01, 0x00, 0x01, // Type A, Class IN
        0x00, 0x01, 0x51, 0x80, // TTL 86400s
        0x00, 0x04, // RDLENGTH 4
        ...parseIpv4(input.answerIp),
      ]
    : [];
  const dnsHeader = [
    ...uint16Bytes(input.txId),
    input.isResponse ? 0x81 : 0x01,
    input.isResponse ? 0x80 : 0x00,
    0x00, 0x01, // QDCOUNT 1
    0x00, input.isResponse ? 0x01 : 0x00, // ANCOUNT
    0x00, 0x00, 0x00, 0x00,
  ];
  const dns = [...dnsHeader, ...domainBytes, ...answerBytes];
  const udpLen = 8 + dns.length;
  const ipLen = 20 + udpLen;

  const ip = [
    0x45, 0x00, ...uint16Bytes(ipLen),
    0x22, 0x11, 0x00, 0x00,
    0x40, 0x11, 0x00, 0x00, // Proto UDP (17)
    ...parseIpv4(input.srcIp),
    ...parseIpv4(input.dstIp),
  ];
  const udp = [
    ...uint16Bytes(input.isResponse ? 53 : 54122),
    ...uint16Bytes(input.isResponse ? 54122 : 53),
    ...uint16Bytes(udpLen),
    0x00, 0x00,
  ];
  const bytes = [...eth, ...ip, ...udp, ...dns];
  const dnsStart = 42;

  return {
    kind: "wire",
    seenOn: input.seenOn,
    bytes,
    layers: [
      { id: "eth", name: "Ethernet II", tone: "grey", from: 0, to: 14 },
      { id: "ip", name: "IPv4", summary: `${input.srcIp} → ${input.dstIp}`, tone: "blue", from: 14, to: 34 },
      { id: "udp", name: "UDP", summary: input.isResponse ? "53 → 54122" : "54122 → 53", tone: "green", from: 34, to: 42 },
      {
        id: "dns",
        name: input.isPoisoned ? "DNS (Respons Palsu)" : "DNS",
        summary: input.isResponse ? `A ${input.answerIp}` : "Query A bank.example.com",
        tone: input.isPoisoned ? "red" : "violet",
        from: dnsStart,
        to: bytes.length,
      },
    ],
    fields: [
      {
        layerId: "dns",
        name: "Transaction ID",
        value: `0x${input.txId.toString(16).padStart(4, "0")}`,
        note: input.isPoisoned
          ? "Penyerang menebak/membalap Transaction ID sebelum server DNS asli membalas."
          : "ID pencocokan query dan response DNS.",
        from: dnsStart,
        to: dnsStart + 2,
        isExample: true,
      },
      {
        layerId: "dns",
        name: "Query Domain",
        value: "bank.example.com (Type A)",
        from: dnsStart + 12,
        to: dnsStart + 12 + domainBytes.length,
      },
      ...(input.isResponse && input.answerIp
        ? [
            {
              layerId: "dns",
              name: "Alamat IP Jawaban",
              value: input.answerIp,
              note: input.isPoisoned
                ? "IP jahat milik penyerang di-cache oleh resolver selama TTL!"
                : "IP resmi server bank.",
              from: bytes.length - 4,
              to: bytes.length,
            },
          ]
        : []),
    ],
  };
}
