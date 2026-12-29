import type { ScenarioBranch } from "@/types/scenario";

const SSRF_INT_HEAD =
  "POST /api/webhooks/test HTTP/1.1\nHost: app.example.com\nContent-Type: application/json\nContent-Length: 56";
const SSRF_INT_BODY = '{"webhookUrl":"http://10.0.10.20:8080/admin/export"}';
const SSRF_INT_FULL = `${SSRF_INT_HEAD}\n\n${SSRF_INT_BODY}`;
const SSRF_INT_TOKEN = "http://10.0.10.20:8080/admin/export";
const SSRF_INT_IDX = SSRF_INT_FULL.indexOf(SSRF_INT_TOKEN);

export const ssrfInternalAttackBranch: ScenarioBranch = {
  nodes: ["attacker", "internet", "web-server", "app-server", "database"],
  nodePositions: {
    attacker: { x: 150, y: 340 },
    internet: { x: 390, y: 210 },
    "web-server": { x: 640, y: 210 },
    "app-server": { x: 890, y: 210 },
    database: { x: 890, y: 450 },
  },
  nodeLabels: {
    attacker: { name: "Penyerang", address: "198.51.100.44" },
    internet: { name: "Internet", address: "Jalur Publik" },
    "web-server": { name: "Webhook API", address: "203.0.113.10" },
    "app-server": { name: "Admin API Internal", address: "10.0.10.20:8080" },
    database: { name: "DB Internal", address: "10.0.20.30" },
  },
  latency: {
    "attacker-internet": 0.015,
    "internet-web-server": 0.018,
    "web-server-app-server": 0.003,
    "app-server-database": 0.003,
  },
  steps: [
    {
      index: 0,
      title: "Kirim URL Internal ke Endpoint Webhook",
      summary: "Penyerang menyisipkan alamat VPC privat 10.0.10.20:8080",
      detail:
        "Alih-alih memasukkan domain webhook eksternal, penyerang mengarahkan field webhookUrl ke IP privat internal 10.0.10.20:8080/admin/export untuk menguji layanan di balik firewall.",
      killChainPhase: 3,
      focusNodes: ["attacker", "internet", "web-server"],
      nodeStates: {
        attacker: { badge: "SSRF PROBE", tone: "attacker" },
      },
      facts: [
        { label: "Endpoint", value: "POST /api/webhooks/test" },
        { label: "Target Internal", value: "http://10.0.10.20:8080/admin/export" },
      ],
    },
    {
      index: 1,
      title: "Webhook API Melakukan Pivot Internal",
      summary: "Server meneruskan request menembus batas jaringan VPC",
      detail:
        "Karena Webhook API tidak memeriksa rentang IP RFC 1918 dan berada dalam satu subnet VPC dengan Admin API, server membuka koneksi langsung ke port 8080 internal.",
      killChainPhase: 4,
      focusNodes: ["web-server", "app-server"],
      nodeStates: {
        "web-server": { badge: "PIVOT", tone: "compromised" },
        "app-server": { badge: "TANPA AUTH", tone: "target" },
      },
      facts: [
        { label: "Batas Kepercayaan", value: "Firewall luar dilewati" },
        { label: "Celah Admin API", value: "Percaya trafik subnet internal" },
      ],
    },
    {
      index: 2,
      title: "Admin API Mengambil Data Sensitif DB",
      summary: "Endpoint /admin/export mengekstrak daftar pengguna",
      detail:
        "Admin API Internal menganggap permintaan berasal dari layanan tepercaya, langsung melakukan kueri ke basis data internal dan mengembalikan data akun.",
      killChainPhase: 6,
      focusNodes: ["app-server", "database"],
      nodeStates: {
        "app-server": { badge: "TERAKSES", tone: "compromised" },
        database: { badge: "TERBACA", tone: "compromised" },
      },
      facts: [
        { label: "Kueri", value: "Export users & API keys" },
        { label: "Autentikasi", value: "Tidak ada (implicit trust)" },
      ],
    },
    {
      index: 3,
      title: "Respons Internal Bocor ke Penyerang",
      summary: "Output Admin API dipantulkan lewat respons webhook test",
      detail:
        "Endpoint uji webhook memantulkan body respons dari layanan internal ke klien, membocorkan data pengguna dan topologi jaringan privat.",
      killChainPhase: 7,
      focusNodes: ["web-server", "internet", "attacker"],
      nodeStates: {
        attacker: { badge: "DATA BOCOR", tone: "attacker" },
        "web-server": { badge: "BOCOR", tone: "compromised" },
      },
      facts: [
        { label: "Dampak", value: "Kebocoran data + pemetaan jaringan" },
        { label: "Risiko Lanjut", value: "Eksploitasi layanan internal lain" },
      ],
    },
  ],
  events: [
    {
      id: "ssrf-int-atk-1",
      stepIndex: 0,
      type: "packet",
      from: "attacker",
      via: ["internet"],
      to: "web-server",
      tone: "amber",
      packetLabel: "POST /webhooks/test → 10.0.10.20:8080",
      row: {
        no: 1, timeSec: 0.0, source: "198.51.100.44", destination: "203.0.113.10", protocol: "HTTPS",
        info: 'POST /api/webhooks/test {"webhookUrl":"http://10.0.10.20:8080/admin/export"}',
        sizeLabel: "326 B", status: "suspicious",
      },
      inspector: {
        kind: "http",
        seenOn: "Penyerang → Webhook API",
        direction: "request",
        rawHead: SSRF_INT_HEAD,
        rawBody: SSRF_INT_BODY,
        highlights: SSRF_INT_IDX >= 0 ? [{
          start: SSRF_INT_IDX, end: SSRF_INT_IDX + SSRF_INT_TOKEN.length,
          label: "Target SSRF Subnet Privat", tone: "danger",
          explanation: "10.0.10.20:8080 adalah alamat privat RFC 1918 yang hanya dapat dijangkau dari dalam jaringan internal server.",
        }] : [],
        decodedSections: [
          {
            title: "Analisis URL Target",
            entries: [
              { key: "Skema", value: "http:", tone: "amber" },
              { key: "IP Privat", value: "10.0.10.20 (RFC 1918)", tone: "red" },
              { key: "Port", value: "8080 (Admin API)", tone: "red" },
            ],
          },
        ],
      },
    },
    {
      id: "ssrf-int-atk-2",
      stepIndex: 1,
      type: "packet",
      from: "web-server",
      to: "app-server",
      tone: "red",
      packetLabel: "POST /admin/export (Pivot VPC)",
      row: {
        no: 2, timeSec: 0.033, source: "203.0.113.10", destination: "10.0.10.20", protocol: "HTTP",
        info: "POST http://10.0.10.20:8080/admin/export",
        sizeLabel: "194 B", status: "exploit",
      },
    },
    {
      id: "ssrf-int-atk-3",
      stepIndex: 2,
      type: "packet",
      from: "app-server",
      to: "database",
      tone: "red",
      packetLabel: "SELECT id, email, api_token FROM users",
      quick: true,
      row: {
        no: 3, timeSec: 0.036, source: "10.0.10.20", destination: "10.0.20.30", protocol: "PGSQL",
        info: "Query ekspor akun admin & token API",
        sizeLabel: "128 B", status: "exploit",
      },
    },
    {
      id: "ssrf-int-atk-4",
      stepIndex: 2,
      type: "packet",
      from: "database",
      to: "app-server",
      tone: "red",
      packetLabel: "Rows: admin@corp + api_key_...",
      quick: true,
      row: {
        no: 4, timeSec: 0.039, source: "10.0.20.30", destination: "10.0.10.20", protocol: "PGSQL",
        info: "250 baris kredensial admin dikembalikan",
        sizeLabel: "4.2 KB", status: "exploit",
      },
    },
    {
      id: "ssrf-int-atk-5",
      stepIndex: 3,
      type: "packet",
      from: "web-server",
      via: ["internet"],
      to: "attacker",
      tone: "red",
      packetLabel: "200 OK (Data Admin Internal Bocor)",
      row: {
        no: 5, timeSec: 0.078, source: "203.0.113.10", destination: "198.51.100.44", protocol: "HTTPS",
        info: "200 OK preview respons Admin API internal terkirim ke klien",
        sizeLabel: "4.5 KB", status: "exploit",
      },
      inspector: {
        kind: "http",
        seenOn: "Webhook API → Penyerang",
        direction: "response",
        rawHead: "HTTP/1.1 200 OK\nContent-Type: application/json",
        rawBody:
          '{\n  "upstreamStatus": 200,\n  "body": "[{\\"email\\":\\"admin@example.com\\",\\"role\\":\\"superadmin\\",\\"apiKey\\":\\"sk_live_redacted\\"}]"\n}',
        highlights: [],
        decodedSections: [
          {
            title: "Dampak Pivot Internal",
            entries: [
              { key: "Layanan Tertembus", value: "Admin API 10.0.10.20:8080", tone: "red" },
              { key: "Data Bocor", value: "Daftar superadmin & API key", tone: "red" },
            ],
          },
        ],
      },
    },
  ],
  outro: {
    title: "Jaringan Internal Berhasil Dipivot via SSRF",
    subtitle: "Input URL bebas + implicit trust internal membocorkan Admin API",
    summary:
      "Penyerang memanfaatkan server publik sebagai proxy untuk mengakses Admin API privat yang seharusnya terisolasi di balik firewall. Aktifkan mode PERTAHANAN untuk melihat mitigasi berlapisnya.",
    facts: [
      { label: "Akar Masalah", value: "Tanpa filter CIDR + tanpa mTLS internal" },
      { label: "Lapisan Perbaikan", value: "Allowlist DNS + Zero Trust mTLS" },
    ],
  },
};
