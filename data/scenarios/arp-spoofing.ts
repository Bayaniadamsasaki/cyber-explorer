import { buildArpWirePayload } from "@/engine/wire-builder";
import type { ScenarioDefinition } from "@/types/scenario";

const VICTIM_MAC = "00:00:5e:00:53:10";
const ROUTER_MAC = "00:00:5e:00:53:01";
const ATTACKER_MAC = "00:00:5e:00:53:66";

export const arpSpoofingScenario: ScenarioDefinition = {
  id: "arp-spoofing",
  name: "ARP Spoofing",
  subtitle: "Peracunan cache Layer-2 & MITM",
  category: "network",
  severity: "high",
  primaryPhase: 6,
  tags: ["CWE-290", "MITRE T1557.002", "Layer 2"],
  overview: {
    fullName: "ARP Cache Poisoning (Man-in-the-Middle)",
    description:
      "ARP bersifat stateless dan tanpa autentikasi: host mana pun di segmen Ethernet lokal dapat mengirim balasan ARP palsu yang mengklaim IP gateway. Korban akan menimpa tabel ARP-nya dan menyalurkan trafik keluar melalui penyerang.",
    facts: [
      { label: "Kategori", value: "Keamanan Jaringan (Layer 2)" },
      { label: "ATT&CK", value: "T1557.002 (ARP Cache Poisoning)" },
      { label: "EtherType", value: "0x0806 (ARP)" },
      { label: "Ukuran Frame", value: "42 byte (Eth II + ARP)" },
      { label: "Mitigasi", value: "Dynamic ARP Inspection (DAI)" },
    ],
  },
  legend: [
    { tone: "amber", label: "ARP Sah" },
    { tone: "red", label: "Balasan ARP Palsu" },
    { tone: "green", label: "Dijatuhkan DAI" },
    { tone: "violet", label: "Telemetri Switch" },
  ],
  mitigation: {
    title: "Aktifkan DHCP Snooping + Dynamic ARP Inspection (DAI) pada switch akses",
    language: "nginx",
    vulnerableSnippet: `# Switch L2 bawaan: meneruskan semua ARP reply di VLAN tanpa cek
interface GigabitEthernet0/1
 switchport mode access`,
    secureSnippet: `# Switch L2 aman: validasi IP-ke-MAC ARP terhadap tabel DHCP Snooping
ip dhcp snooping
ip arp inspection vlan 10
interface GigabitEthernet0/24
 ip arp inspection trust   # hanya uplink menuju gateway asli`,
    explanation:
      "Dengan Dynamic ARP Inspection (DAI), port akses tak tepercaya tidak bisa mengklaim IP milik host lain atau gateway; frame palsu langsung dijatuhkan.",
  },
  branches: {
    attack: {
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
    },
    defend: {
      nodes: ["attacker", "router", "victim-browser", "siem"],
      nodeLabels: {
        attacker: { name: "Host Jahat", address: "192.0.2.66" },
        router: { name: "Switch DAI + GW", address: "192.0.2.1" },
        "victim-browser": { name: "Host Korban", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-router": 0.002,
        "router-victim-browser": 0.002,
        "router-siem": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "Switch Mencegat ARP Palsu",
          summary: "DAI mencocokkan IP/MAC pengirim dengan tabel binding",
          detail:
            "Saat host jahat mengirim ARP Reply yang mengklaim 192.0.2.1, switch dengan fitur DAI memeriksa tabel DHCP Snooping dan menemukan ketidaksesuaian.",
          killChainPhase: 6,
          focusNodes: ["attacker", "router", "siem"],
          nodeStates: {
            router: { badge: "BLOKIR DAI", tone: "defense" },
            siem: { badge: "PELANGGARAN PORT", tone: "defense" },
          },
          facts: [
            { label: "MAC Seharusnya", value: ROUTER_MAC },
            { label: "MAC Diklaim", value: ATTACKER_MAC },
          ],
        },
      ],
      events: [
        {
          id: "arp-def-1",
          stepIndex: 0,
          type: "block",
          from: "attacker",
          to: "router",
          tone: "green",
          packetLabel: "ARP Palsu Dijatuhkan oleh DAI",
          row: {
            no: 1,
            timeSec: 0.0,
            source: ATTACKER_MAC,
            destination: VICTIM_MAC,
            protocol: "ARP",
            info: "DIJATUHKAN oleh Dynamic ARP Inspection (binding IP/MAC tidak sah)",
            sizeLabel: "42 B",
            status: "blocked",
          },
          inspector: buildArpWirePayload({
            seenOn: "Port Akses Tak Tepercaya Gi0/1 (DIJATUHKAN)",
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
          id: "arp-def-2",
          stepIndex: 0,
          type: "alert",
          from: "router",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert DAI_INVALID_ARP_PACKET",
          row: {
            no: 2,
            timeSec: 0.004,
            source: "192.0.2.1",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "SW_DAI-4-DHCP_SNOOPING_DENY pada port Gi0/1",
            sizeLabel: "196 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Switch Dynamic ARP Inspection",
            action: "BLOCK",
            severity: "high",
            ruleId: "SW_DAI-4-DHCP_SNOOPING_DENY",
            ruleName: "Binding IP-ke-MAC ARP Tidak Valid pada Port Tak Tepercaya",
            matchedInput: `Pengirim 192.0.2.1 @ ${ATTACKER_MAC}`,
            explanation:
              "Switch akses memverifikasi isi paket ARP terhadap database DHCP Snooping dan menjatuhkan frame palsu sebelum mencapai Host Korban.",
          },
        },
      ],
      outro: {
        title: "Peracunan ARP Diblokir di Switch",
        subtitle: "Tabel ARP korban tetap bersih",
        summary:
          "Dynamic ARP Inspection mencegah pemalsuan Layer-2 langsung di port akses dan memicu peringatan pelanggaran port seketika.",
        facts: [
          { label: "Kontrol", value: "DHCP Snooping + DAI" },
          { label: "Cache Korban", value: "Tidak berubah" },
        ],
      },
    },
  },
};
