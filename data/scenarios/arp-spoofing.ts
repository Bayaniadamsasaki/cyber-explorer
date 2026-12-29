import { buildArpWirePayload } from "@/engine/wire-builder";
import type { ScenarioDefinition } from "@/types/scenario";
import { arpSpoofingAttackBranch } from "./standalone/arp-spoofing-attack";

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
    attack: arpSpoofingAttackBranch,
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
