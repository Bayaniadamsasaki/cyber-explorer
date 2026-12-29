import { buildArpWirePayload } from "@/engine/wire-builder";
import type { ScenarioBranch } from "@/types/scenario";

const VICTIM_MAC = "00:00:5e:00:53:10";
const ROUTER_MAC = "00:00:5e:00:53:01";
const ATTACKER_MAC = "00:00:5e:00:53:66";

export const arpSpoofingAttackBranch: ScenarioBranch = {
  nodes: ["victim-browser", "router", "attacker"],
  nodeLabels: {
    "victim-browser": { name: "Host Korban", address: "192.0.2.15" },
    router: { name: "Gateway", address: "192.0.2.1" },
    attacker: { name: "Host Jahat", address: "192.0.2.66" },
  },
  latency: {
    "victim-browser-router": 0.002,
    "attacker-victim-browser": 0.002,
    "attacker-router": 0.002,
  },
  steps: [
    {
      index: 0,
      title: "Resolusi ARP Normal",
      summary: "Korban memetakan IP gateway ke MAC router asli",
      detail:
        "Awalnya, korban menyiarkan ARP Request menanyakan pemilik 192.0.2.1 dan menyimpan alamat MAC router yang asli.",
      killChainPhase: 1,
      focusNodes: ["victim-browser", "router"],
      nodeStates: {
        router: { badge: "GW ASLI", tone: "neutral" },
      },
      facts: [
        { label: "IP Gateway", value: "192.0.2.1" },
        { label: "MAC Asli", value: ROUTER_MAC },
      ],
    },
    {
      index: 1,
      title: "Suntikkan Balasan ARP Palsu",
      summary: "Penyerang mengklaim 192.0.2.1 berada di MAC penyerang",
      detail:
        "Penyerang mengirim ARP Reply tanpa diminta (Opcode 2) langsung ke korban untuk menyatakan bahwa 192.0.2.1 kini berada di alamat MAC penyerang.",
      killChainPhase: 6,
      focusNodes: ["attacker", "victim-browser"],
      nodeStates: {
        attacker: { badge: "SPOOFING", tone: "attacker" },
        "victim-browser": { badge: "TERACUNI", tone: "compromised" },
      },
      facts: [
        { label: "Opcode", value: "2 (Balasan Sepihak)" },
        { label: "Pengirim Palsu", value: `192.0.2.1 → ${ATTACKER_MAC}` },
      ],
    },
    {
      index: 2,
      title: "Trafik Dibelokkan (MITM)",
      summary: "Korban mengirim frame gateway melalui penyerang",
      detail:
        "Setiap paket keluar dari korban menuju internet kini melewati kartu jaringan penyerang terlebih dahulu, memungkinkan penyadapan atau manipulasi paket.",
      killChainPhase: 7,
      focusNodes: ["victim-browser", "attacker", "router"],
      nodeStates: {
        attacker: { badge: "MITM AKTIF", tone: "attacker" },
      },
      facts: [
        { label: "Posisi", value: "On-path Layer-2 MITM" },
        { label: "Risiko", value: "Penyadapan / pembajakan DNS" },
      ],
    },
  ],
  events: [
    {
      id: "arp-atk-1",
      stepIndex: 0,
      type: "packet",
      from: "victim-browser",
      to: "router",
      tone: "amber",
      packetLabel: "ARP Siapa pemilik 192.0.2.1?",
      row: {
        no: 1,
        timeSec: 0.0,
        source: VICTIM_MAC,
        destination: "ff:ff:ff:ff:ff:ff",
        protocol: "ARP",
        info: "Siapa punya 192.0.2.1? Beri tahu 192.0.2.15",
        sizeLabel: "42 B",
        status: "normal",
      },
      inspector: buildArpWirePayload({
        seenOn: "Ethernet Lokal VLAN 10",
        srcMac: VICTIM_MAC,
        dstMac: "ff:ff:ff:ff:ff:ff",
        opcode: 1,
        senderMac: VICTIM_MAC,
        senderIp: "192.0.2.15",
        targetMac: "00:00:00:00:00:00",
        targetIp: "192.0.2.1",
      }),
    },
    {
      id: "arp-atk-2",
      stepIndex: 1,
      type: "packet",
      from: "attacker",
      to: "victim-browser",
      tone: "red",
      packetLabel: "ARP Palsu: 192.0.2.1 ada di :66",
      row: {
        no: 2,
        timeSec: 0.015,
        source: ATTACKER_MAC,
        destination: VICTIM_MAC,
        protocol: "ARP",
        info: `192.0.2.1 berada di ${ATTACKER_MAC} (balasan palsu)`,
        sizeLabel: "42 B",
        status: "exploit",
      },
      inspector: buildArpWirePayload({
        seenOn: "Ethernet Lokal VLAN 10",
        srcMac: ATTACKER_MAC,
        dstMac: VICTIM_MAC,
        opcode: 2,
        senderMac: ATTACKER_MAC,
        senderIp: "192.0.2.1",
        targetMac: VICTIM_MAC,
        targetIp: "192.0.2.15",
        isSpoofed: true,
      }),
    },
    {
      id: "arp-atk-3",
      stepIndex: 2,
      type: "packet",
      from: "victim-browser",
      to: "attacker",
      tone: "red",
      packetLabel: "Trafik korban dialihkan ke Penyerang",
      row: {
        no: 3,
        timeSec: 0.025,
        source: "192.0.2.15",
        destination: "192.0.2.66",
        protocol: "TCP",
        info: "Frame keluar dikirim ke MAC gateway yang telah diracuni",
        sizeLabel: "74 B",
        status: "exploit",
      },
    },
  ],
  outro: {
    title: "Cache ARP Berhasil Diracuni",
    subtitle: "ARP stateless memungkinkan pemalsuan alamat MAC",
    summary:
      "Karena ARP klasik tidak memverifikasi identitas pengirim, satu balasan palsu berukuran 42 byte sudah cukup untuk membajak rute default korban.",
    facts: [
      { label: "Ukuran Frame", value: "42 byte" },
      { label: "Pertahanan Switch", value: "Dynamic ARP Inspection" },
    ],
  },
};
