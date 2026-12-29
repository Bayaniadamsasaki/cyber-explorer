import { parseIpv4, parseMac, uint16Bytes } from "@/engine/wire/utils";
import type { WireHexPayload } from "@/types/inspector";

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
    0x04, 0x62, 0x61, 0x6e, 0x6b,
    0x07, 0x65, 0x78, 0x61, 0x6d, 0x70, 0x6c, 0x65,
    0x03, 0x63, 0x6f, 0x6d,
    0x00,
    0x00, 0x01, 0x00, 0x01,
  ];
  const answerBytes =
    input.isResponse && input.answerIp
      ? [0xc0, 0x0c, 0x00, 0x01, 0x00, 0x01, 0x00, 0x01, 0x51, 0x80, 0x00, 0x04, ...parseIpv4(input.answerIp)]
      : [];
  const dnsHeader = [
    ...uint16Bytes(input.txId),
    input.isResponse ? 0x81 : 0x01,
    input.isResponse ? 0x80 : 0x00,
    0x00, 0x01,
    0x00, input.isResponse ? 0x01 : 0x00,
    0x00, 0x00, 0x00, 0x00,
  ];
  const dns = [...dnsHeader, ...domainBytes, ...answerBytes];
  const udpLen = 8 + dns.length;
  const ipLen = 20 + udpLen;

  const ip = [
    0x45, 0x00, ...uint16Bytes(ipLen),
    0x22, 0x11, 0x00, 0x00,
    0x40, 0x11, 0x00, 0x00,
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
