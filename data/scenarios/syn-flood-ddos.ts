import { buildTcpSynWirePayload } from "@/engine/wire-builder";
import type { ScenarioDefinition } from "@/types/scenario";

export const synFloodDdosScenario: ScenarioDefinition = {
  id: "syn-flood-ddos",
  name: "SYN Flood DDoS",
  subtitle: "Menghabiskan backlog koneksi TCP",
  category: "network",
  severity: "high",
  primaryPhase: 7,
  tags: ["CWE-400", "MITRE T1498", "TCP/SYN"],
  overview: {
    fullName: "TCP SYN Flood Denial of Service & SYN Cookies",
    description:
      "Penyerang membanjiri server dengan ribuan paket TCP SYN menggunakan alamat IP sumber palsu dan tidak pernah membalas ACK terakhir. Tabel koneksi half-open (SYN backlog) server penuh sehingga pengguna sah gagal terhubung.",
    facts: [
      { label: "Kategori", value: "Keamanan Jaringan (L4 DoS)" },
      { label: "Kelemahan", value: "CWE-400 (Konsumsi Sumber Daya)" },
      { label: "ATT&CK", value: "T1498 (Network Denial of Service)" },
      { label: "Target", value: "TCP SYN Backlog Queue" },
      { label: "Mitigasi", value: "TCP SYN Cookies + Edge Rate Limit" },
    ],
  },
  legend: [
    { tone: "red", label: "Banjir TCP SYN Palsu" },
    { tone: "amber", label: "SYN-ACK Menggantung" },
    { tone: "green", label: "Mitigasi SYN Cookies" },
    { tone: "violet", label: "Telemetri DDoS" },
  ],
  mitigation: {
    title: "Aktifkan kernel tcp_syncookies + proteksi proxy tepi",
    language: "nginx",
    vulnerableSnippet: `# Rentan: setiap SYN langsung mengalokasikan memori di kernel backlog
net.ipv4.tcp_syncookies = 0
net.ipv4.tcp_max_syn_backlog = 512`,
    secureSnippet: `# Aman: kernel menunda alokasi memori sampai ACK ketiga valid diterima
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_synack_retries = 2`,
    explanation:
      "SYN Cookies menyandikan parameter koneksi ke dalam Initial Sequence Number (ISN) milik server tanpa menyimpan state di RAM sampai klien benar-benar menyelesaikan 3-way handshake.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "internet", "web-server", "victim-browser"],
      nodeLabels: {
        attacker: { name: "Botnet / Penyerang", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "web-server": { name: "Server Web", address: "203.0.113.10" },
        "victim-browser": { name: "Pengguna Sah", address: "192.0.2.15" },
      },
      latency: {
        "attacker-internet": 0.012,
        "internet-web-server": 0.014,
        "victim-browser-internet": 0.015,
      },
      steps: [
        {
          index: 0,
          title: "Banjir Paket TCP SYN Palsu",
          summary: "Ribuan paket SYN dikirim dengan IP sumber acak",
          detail:
            "Penyerang mengirim gelombang paket TCP SYN ke port 443 dengan alamat IP sumber yang dipalsukan sehingga setiap permintaan memesan slot memori di SYN queue server.",
          killChainPhase: 4,
          focusNodes: ["attacker", "internet", "web-server"],
          nodeStates: {
            attacker: { badge: "FLOOD SYN", tone: "attacker" },
            "web-server": { badge: "BACKLOG PENUH", tone: "target" },
          },
          facts: [
            { label: "Laju Paket", value: "50.000 SYN/detik (simulasi)" },
            { label: "State Server", value: "SYN_RECV menumpuk" },
          ],
        },
        {
          index: 1,
          title: "Pengguna Sah Gagal Terhubung",
          summary: "Tabel koneksi penuh menolak klien normal",
          detail:
            "Server membalas SYN-ACK ke IP palsu yang tidak pernah membalas ACK. Ketika pengguna sah mencoba masuk, antrean penuh dan koneksi timeout.",
          killChainPhase: 7,
          focusNodes: ["victim-browser", "internet", "web-server"],
          nodeStates: {
            "web-server": { badge: "LAYANAN DOWN", tone: "compromised" },
            "victim-browser": { badge: "TIMEOUT", tone: "compromised" },
          },
          facts: [
            { label: "Dampak", value: "Denial of Service (DoS)" },
            { label: "Availability", value: "0% untuk klien baru" },
          ],
        },
      ],
      events: [
        {
          id: "syn-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "web-server",
          tone: "red",
          packetLabel: "TCP SYN Flood (Spoofed Src IP ×1000)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "TCP",
            info: "44120 → 443 [SYN] Seq=1 (IP sumber palsu)",
            sizeLabel: "54 B",
            status: "exploit",
          },
          inspector: buildTcpSynWirePayload({
            seenOn: "Ingress Server Web",
            srcMac: "00:00:5e:00:53:44",
            dstMac: "00:00:5e:00:53:10",
            srcIp: "198.51.100.44",
            dstIp: "203.0.113.10",
            srcPort: 44120,
            dstPort: 443,
            isFlood: true,
          }),
        },
        {
          id: "syn-atk-2",
          stepIndex: 0,
          type: "packet",
          from: "web-server",
          via: ["internet"],
          to: "attacker",
          tone: "amber",
          packetLabel: "SYN-ACK menggantung (tanpa ACK balik)",
          quick: true,
          row: {
            no: 2,
            timeSec: 0.026,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "TCP",
            info: "443 → 44120 [SYN, ACK] menunggu di SYN_RECV",
            sizeLabel: "54 B",
            status: "suspicious",
          },
        },
        {
          id: "syn-atk-3",
          stepIndex: 1,
          type: "packet",
          from: "victim-browser",
          via: ["internet"],
          to: "web-server",
          tone: "red",
          packetLabel: "Pengguna Sah [SYN] → Ditolak / Timeout",
          row: {
            no: 3,
            timeSec: 0.12,
            source: "192.0.2.15",
            destination: "203.0.113.10",
            protocol: "TCP",
            info: "Koneksi pengguna sah gagal karena SYN backlog penuh",
            sizeLabel: "54 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Server Mengalami Denial of Service",
        subtitle: "Antrean half-open TCP habis oleh paket palsu",
        summary:
          "Mengalokasikan memori sebelum 3-way handshake selesai membuat server rentan terhadap serangan asimetris.",
        facts: [
          { label: "Akar Masalah", value: "State disimpan sebelum ACK ke-3" },
          { label: "Perbaikan", value: "SYN Cookies (stateless handshake)" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "waf", "web-server", "victim-browser", "siem"],
      nodeLabels: {
        attacker: { name: "Botnet / Penyerang", address: "198.51.100.44" },
        waf: { name: "SYN Proxy / Edge", address: "203.0.113.5" },
        "web-server": { name: "Server Web", address: "203.0.113.10" },
        "victim-browser": { name: "Pengguna Sah", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.012,
        "waf-web-server": 0.004,
        "victim-browser-waf": 0.015,
        "waf-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "SYN Proxy & SYN Cookies Aktif",
          summary: "Edge menantang SYN tanpa memakan RAM server",
          detail:
            "Edge Proxy membalas SYN menggunakan cryptographic SYN Cookie (ISN). Koneksi palsu tidak pernah dikirim ke Server Web dan pengguna sah tetap dilayani normal.",
          killChainPhase: 7,
          focusNodes: ["attacker", "waf", "victim-browser", "web-server", "siem"],
          nodeStates: {
            waf: { badge: "SYN COOKIE", tone: "defense" },
            "web-server": { badge: "100% SEHAT", tone: "defense" },
            "victim-browser": { badge: "TERHUBUNG", tone: "defense" },
          },
          facts: [
            { label: "Alokasi RAM", value: "0 byte untuk SYN palsu" },
            { label: "Ketersediaan", value: "Pengguna sah tetap online" },
          ],
        },
      ],
      events: [
        {
          id: "syn-def-1",
          stepIndex: 0,
          type: "block",
          from: "attacker",
          to: "waf",
          tone: "green",
          packetLabel: "SYN Flood ditahan SYN Proxy (0B RAM)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.5",
            protocol: "TCP",
            info: "SYN flood dijawab stateless SYN Cookie, tidak diteruskan ke backend",
            sizeLabel: "54 B",
            status: "blocked",
          },
        },
        {
          id: "syn-def-2",
          stepIndex: 0,
          type: "alert",
          from: "waf",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert DDOS_SYN_FLOOD_MITIGATED",
          row: {
            no: 2,
            timeSec: 0.015,
            source: "203.0.113.5",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "Mitigasi SYN flood aktif pada edge proxy",
            sizeLabel: "204 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Edge SYN Proxy / Kernel SYN Cookies",
            action: "BLOCK",
            severity: "high",
            ruleId: "NET-DDOS-SYNCOOKIE",
            ruleName: "Stateless TCP SYN Cookie Validation",
            matchedInput: "Lonjakan 50k SYN/s tanpa ACK balasan",
            explanation:
              "Hanya klien yang mampu mengembalikan ACK dengan sequence number hash cookie yang diteruskan ke Server Web.",
          },
        },
        {
          id: "syn-def-3",
          stepIndex: 0,
          type: "packet",
          from: "victim-browser",
          via: ["waf"],
          to: "web-server",
          tone: "green",
          packetLabel: "Pengguna Sah Handshake Lengkap → 200 OK",
          row: {
            no: 3,
            timeSec: 0.032,
            source: "192.0.2.15",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "Pengguna sah lolos SYN Cookie dan mengakses web normal",
            sizeLabel: "320 B",
            status: "normal",
          },
        },
      ],
      outro: {
        title: "SYN Flood Berhasil Diredam",
        subtitle: "Layanan tetap tersedia bagi pengguna sah",
        summary:
          "SYN Cookies menghilangkan kebutuhan state memori untuk koneksi setengah terbuka sehingga serangan banjir SYN kehilangan daya rusaknya.",
        facts: [
          { label: "Kontrol", value: "TCP SYN Cookies + Edge Proxy" },
          { label: "Uptime", value: "Tetap terjaga" },
        ],
      },
    },
  },
};
