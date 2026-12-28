import { buildDnsWirePayload } from "@/engine/wire-builder";
import type { ScenarioDefinition } from "@/types/scenario";

export const dnsPoisoningScenario: ScenarioDefinition = {
  id: "dns-poisoning",
  name: "DNS Poisoning",
  subtitle: "Pembajakan resolusi domain ke IP palsu",
  category: "network",
  severity: "high",
  primaryPhase: 6,
  tags: ["CWE-350", "MITRE T1584.001", "UDP/53"],
  overview: {
    fullName: "DNS Cache Poisoning & Perlindungan DNSSEC",
    description:
      "DNS klasik berjalan di atas UDP tanpa tanda tangan kriptografi. Jika penyerang berhasil membalap respons DNS server asli dengan menebak Transaction ID, resolver akan menyimpan IP palsu ke dalam cache untuk semua klien.",
    facts: [
      { label: "Kategori", value: "Keamanan Jaringan (DNS)" },
      { label: "Kelemahan", value: "CWE-350 (Ketergantungan Reverse/DNS)" },
      { label: "Protokol", value: "UDP Port 53 (Plaintext)" },
      { label: "Mitigasi", value: "DNSSEC + DNS over HTTPS (DoH)" },
    ],
  },
  legend: [
    { tone: "blue", label: "Query DNS Sah" },
    { tone: "red", label: "Balasan DNS Palsu" },
    { tone: "green", label: "Tervalidasi DNSSEC" },
    { tone: "violet", label: "Audit DNS / SIEM" },
  ],
  mitigation: {
    title: "Aktifkan validasi DNSSEC + enkripsi transport DNS over HTTPS/TLS",
    language: "yaml",
    vulnerableSnippet: `# Resolver standar: menerima jawaban UDP/53 tanpa validasi RRSIG
dnssec-validation: no`,
    secureSnippet: `# Resolver terproteksi: wajib verifikasi tanda tangan kriptografi RRSIG
dnssec-validation: auto
use-caps-for-id: yes
upstream-protocol: doh # DNS over HTTPS (port 443)`,
    explanation:
      "DNSSEC menandatangani setiap record DNS secara kriptografis (RRSIG), sehingga balasan palsu dari penyerang otomatis ditolak karena tanda tangannya tidak cocok.",
  },
  branches: {
    attack: {
      nodes: ["victim-browser", "dns", "attacker", "c2-server"],
      nodeLabels: {
        "victim-browser": { name: "Browser Korban", address: "192.0.2.15" },
        dns: { name: "Resolver DNS", address: "198.51.100.53" },
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        "c2-server": { name: "Server Phishing", address: "198.51.100.99" },
      },
      latency: {
        "victim-browser-dns": 0.004,
        "attacker-dns": 0.003,
        "victim-browser-c2-server": 0.015,
      },
      steps: [
        {
          index: 0,
          title: "Korban Menanyakan IP Bank",
          summary: "Resolver mengirim query UDP tanpa autentikasi",
          detail:
            "Browser korban menanyakan alamat IP bank.example.com ke Resolver DNS lokal.",
          killChainPhase: 1,
          focusNodes: ["victim-browser", "dns"],
          nodeStates: {
            dns: { badge: "MENUNGGU", tone: "neutral" },
          },
          facts: [
            { label: "Domain", value: "bank.example.com" },
            { label: "Transport", value: "UDP/53 Plaintext" },
          ],
        },
        {
          index: 1,
          title: "Penyerang Membalap Balasan DNS",
          summary: "Jawaban palsu menunjuk ke 198.51.100.99 masuk cache",
          detail:
            "Penyerang membanjiri resolver dengan balasan DNS palsu sebelum server otoritatif membalas. Resolver menyimpan IP Server Phishing selama durasi TTL.",
          killChainPhase: 6,
          focusNodes: ["attacker", "dns"],
          nodeStates: {
            attacker: { badge: "RACE WIN", tone: "attacker" },
            dns: { badge: "TERACUNI", tone: "compromised" },
          },
          facts: [
            { label: "IP Palsu", value: "198.51.100.99" },
            { label: "Status Cache", value: "Diracuni (TTL 86400s)" },
          ],
        },
        {
          index: 2,
          title: "Korban Terhubung ke Server Phishing",
          summary: "Alamat benar, tujuan diarahkan ke server jahat",
          detail:
            "Resolver mengembalikan IP palsu kepada korban sehingga trafik korban langsung menuju server phishing milik penyerang.",
          killChainPhase: 7,
          focusNodes: ["victim-browser", "dns", "c2-server"],
          nodeStates: {
            "c2-server": { badge: "HIJACKED", tone: "attacker" },
          },
          facts: [
            { label: "Dampak", value: "Pengalihan trafik total" },
            { label: "Korban", value: "Seluruh klien resolver tersebut" },
          ],
        },
      ],
      events: [
        {
          id: "dns-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "victim-browser",
          to: "dns",
          tone: "blue",
          packetLabel: "DNS Query A bank.example.com",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "192.0.2.15",
            destination: "198.51.100.53",
            protocol: "DNS",
            info: "Standard query A bank.example.com",
            sizeLabel: "76 B",
            status: "normal",
          },
          inspector: buildDnsWirePayload({
            seenOn: "Klien → Resolver DNS",
            srcIp: "192.0.2.15",
            dstIp: "198.51.100.53",
            txId: 0x4b12,
            isResponse: false,
          }),
        },
        {
          id: "dns-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "attacker",
          to: "dns",
          tone: "red",
          packetLabel: "DNS Palsu: A → 198.51.100.99",
          row: {
            no: 2,
            timeSec: 0.008,
            source: "198.51.100.44",
            destination: "198.51.100.53",
            protocol: "DNS",
            info: "Forged response A bank.example.com → 198.51.100.99",
            sizeLabel: "92 B",
            status: "exploit",
          },
          inspector: buildDnsWirePayload({
            seenOn: "Penyerang → Resolver DNS (Race Condition)",
            srcIp: "198.51.100.44",
            dstIp: "198.51.100.53",
            txId: 0x4b12,
            isResponse: true,
            answerIp: "198.51.100.99",
            isPoisoned: true,
          }),
        },
        {
          id: "dns-atk-3",
          stepIndex: 2,
          type: "packet",
          from: "dns",
          to: "victim-browser",
          tone: "red",
          packetLabel: "Jawaban Cache: 198.51.100.99",
          quick: true,
          row: {
            no: 3,
            timeSec: 0.012,
            source: "198.51.100.53",
            destination: "192.0.2.15",
            protocol: "DNS",
            info: "Resolver mengembalikan IP palsu dari cache",
            sizeLabel: "92 B",
            status: "exploit",
          },
        },
        {
          id: "dns-atk-4",
          stepIndex: 2,
          type: "packet",
          from: "victim-browser",
          to: "c2-server",
          tone: "red",
          packetLabel: "Koneksi Korban → Server Phishing",
          row: {
            no: 4,
            timeSec: 0.032,
            source: "192.0.2.15",
            destination: "198.51.100.99",
            protocol: "HTTPS",
            info: "Browser korban tersambung ke server palsu",
            sizeLabel: "240 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Resolusi DNS Berhasil Dibajak",
        subtitle: "Resolver menerima jawaban UDP tanpa bukti keaslian",
        summary:
          "Tanpa DNSSEC, resolver hanya mencocokkan port dan Transaction ID 16-bit yang dapat ditebak lewat teknik flooding.",
        facts: [
          { label: "Akar Masalah", value: "UDP DNS tanpa kriptografi" },
          { label: "Perbaikan", value: "Validasi RRSIG (DNSSEC) + DoH" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "dns", "victim-browser", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        dns: { name: "Resolver DNSSEC", address: "198.51.100.53" },
        "victim-browser": { name: "Browser Korban", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-dns": 0.003,
        "dns-victim-browser": 0.004,
        "dns-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "DNSSEC Menolak Jawaban Palsu",
          summary: "Signature RRSIG tidak valid sehingga cache tetap bersih",
          detail:
            "Resolver DNSSEC memeriksa tanda tangan digital RRSIG terhadap kunci publik zona. Jawaban palsu tanpa RRSIG sah langsung dibuang dan dicatat ke SIEM.",
          killChainPhase: 6,
          focusNodes: ["attacker", "dns", "siem"],
          nodeStates: {
            dns: { badge: "BOGUS DROP", tone: "defense" },
            siem: { badge: "DNSSEC FAIL", tone: "defense" },
          },
          facts: [
            { label: "Validasi", value: "RRSIG Gagal (BOGUS)" },
            { label: "Cache Resolver", value: "Tetap terlindungi" },
          ],
        },
      ],
      events: [
        {
          id: "dns-def-1",
          stepIndex: 0,
          type: "block",
          from: "attacker",
          to: "dns",
          tone: "green",
          packetLabel: "Balasan Palsu Ditolak (RRSIG Invalid)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "198.51.100.53",
            protocol: "DNSSEC",
            info: "Jawaban palsu ditolak karena tanpa signature RRSIG valid",
            sizeLabel: "92 B",
            status: "blocked",
          },
        },
        {
          id: "dns-def-2",
          stepIndex: 0,
          type: "alert",
          from: "dns",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert DNSSEC_VALIDATION_BOGUS",
          row: {
            no: 2,
            timeSec: 0.005,
            source: "198.51.100.53",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "Percobaan DNS spoofing pada bank.example.com digagalkan",
            sizeLabel: "210 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Unbound DNSSEC Validator",
            action: "BLOCK",
            severity: "high",
            ruleId: "NET-DNSSEC-BOGUS",
            ruleName: "Tolak Record DNS Tanpa RRSIG Sah",
            matchedInput: "bank.example.com A 198.51.100.99 (tanpa RRSIG)",
            explanation:
              "Setiap jawaban DNS pada zona bertanda tangan DNSSEC wajib lolos verifikasi rantai kepercayaan dari root DNSKEY.",
          },
        },
      ],
      outro: {
        title: "Peracunan DNS Digagalkan DNSSEC",
        subtitle: "Integritas resolusi domain terjaga secara kriptografis",
        summary:
          "Meskipun penyerang menang dalam kecepatan UDP, resolver tidak akan pernah menyimpan IP yang tidak bertanda tangan RRSIG sah.",
        facts: [
          { label: "Kontrol", value: "DNSSEC (RRSIG + DNSKEY)" },
          { label: "Transport Aman", value: "DNS over HTTPS (DoH)" },
        ],
      },
    },
  },
};
