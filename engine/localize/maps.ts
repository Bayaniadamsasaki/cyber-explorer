import type { WireHexPayload } from "@/types/inspector";

const NODE_TEXT_EN_REPLACEMENTS: Record<string, string> = {
  Penyerang: "Attacker",
  "Jalur Publik": "Public Path",
  "Browser Korban": "Victim Browser",
  "Router Tepi": "Edge Router",
  "Aplikasi Web": "Web App",
  "API Internal": "Internal API",
  "Basis Data": "Database",
  "Resolver DNS": "DNS Resolver",
  "Server C2": "C2 Server",
  "Endpoint Korban": "Victim Endpoint",
  "Email Korban": "Victim Email",
  "Ponsel Korban": "Victim Phone",
  "Kolektor Penyerang": "Attacker Collector",
  "Switch L2": "L2 Switch",
};

const WIRE_TEXT_EN_MAP: Record<string, string> = {
  "ARP (Balasan Palsu / Spoofed)": "ARP (Spoofed Reply)",
  "Siapa pemilik IP?": "Who has IP?",
  "Berada di MAC": "Is at MAC",
  "MAC Tujuan": "Destination MAC",
  "MAC Sumber": "Source MAC",
  "Frame broadcast yang dikirim ke semua host dalam segmen L2.":
    "Broadcast frame sent to all hosts on the local L2 segment.",
  "Alamat hardware Layer-2 tujuan di switch lokal.":
    "Destination Layer-2 hardware address on the local switch.",
  "Kartu jaringan yang memancarkan frame ini.":
    "Network interface emitting this frame.",
  "Menandakan isi frame adalah pesan ARP.":
    "Indicates the frame payload is an ARP message.",
  "ARP Reply tanpa permintaan: menimpa cache ARP korban secara sepihak.":
    "Unsolicited ARP Reply: overwrites the victim ARP cache unilaterally.",
  "Kode operasi ARP.": "ARP operation code.",
  "Alamat MAC Pengirim": "Sender MAC Address",
  "Penyerang menyisipkan MAC miliknya sambil mengklaim IP gateway.":
    "Attacker injects its own MAC while claiming the gateway IP.",
  "Alamat hardware pengirim.": "Sender hardware address.",
  "Alamat IP Pengirim": "Sender IP Address",
  "Identitas palsu: mengaku sebagai default gateway!":
    "Spoofed identity: impersonating the default gateway!",
  "Alamat IPv4 pengirim.": "Sender IPv4 address.",
  "Alamat MAC Target": "Target MAC Address",
  "Alamat IP Target": "Target IP Address",
  "IP Sumber": "Source IP",
  "IP sumber dipalsukan secara acak agar server mengirim SYN-ACK ke host yang tidak pernah meminta.":
    "Source IP is spoofed randomly so the server sends SYN-ACK to hosts that never initiated a handshake.",
  "IP Tujuan": "Destination IP",
  "Port Sumber → Tujuan": "Source → Destination Port",
  "Flags TCP": "TCP Flags",
  "Meminta alokasi slot half-open connection di tabel SYN backlog server.":
    "Requests a half-open connection slot in the server SYN backlog table.",
  "DNS (Respons Palsu)": "DNS (Spoofed Response)",
  "Penyerang menebak/membalap Transaction ID sebelum server DNS asli membalas.":
    "Attacker guesses/races the Transaction ID before the authoritative DNS server responds.",
  "ID pencocokan query dan response DNS.":
    "DNS query and response correlation ID.",
  "Alamat IP Jawaban": "Answer IP Address",
  "IP jahat milik penyerang di-cache oleh resolver selama TTL!":
    "Attacker malicious IP is cached by the resolver for the entire TTL!",
  "IP resmi server bank.": "Legitimate bank server IP.",
};

export function translateWireText(text: string): string {
  if (WIRE_TEXT_EN_MAP[text]) return WIRE_TEXT_EN_MAP[text];
  return text
    .replace("Segmen 1 (Router)", "Segment 1 (Router)")
    .replace("Router → Target", "Router → Target")
    .replace("Penyerang → Resolver", "Attacker → Resolver")
    .replace("Penyerang → ", "Attacker → ")
    .replace("Penyerang", "Attacker")
    .replace("Jalur Publik", "Public Path")
    .replace("Browser Korban", "Victim Browser")
    .replace("Basis Data", "Database");
}

export function translateWirePayloadToEn(wire: WireHexPayload): WireHexPayload {
  return {
    ...wire,
    seenOn: translateWireText(wire.seenOn),
    layers: wire.layers.map((layer) => ({
      ...layer,
      name: WIRE_TEXT_EN_MAP[layer.name] ?? layer.name,
      summary: layer.summary
        ? WIRE_TEXT_EN_MAP[layer.summary] ?? layer.summary
        : undefined,
    })),
    fields: wire.fields.map((field) => ({
      ...field,
      name: WIRE_TEXT_EN_MAP[field.name] ?? field.name,
      note: field.note
        ? WIRE_TEXT_EN_MAP[field.note] ?? field.note
        : undefined,
    })),
  };
}

export function translateNodeLabel(
  entry: { name: string; address: string },
  override?: { name?: string; address?: string }
): { name: string; address: string } {
  return {
    name: override?.name ?? NODE_TEXT_EN_REPLACEMENTS[entry.name] ?? entry.name,
    address:
      override?.address ??
      NODE_TEXT_EN_REPLACEMENTS[entry.address] ??
      entry.address,
  };
}
