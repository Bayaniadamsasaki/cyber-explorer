import type { ScenarioDefinition } from "@/types/scenario";

const SSRF_INT_HEAD =
  "POST /api/webhooks/test HTTP/1.1\nHost: app.example.com\nContent-Type: application/json\nContent-Length: 56";
const SSRF_INT_BODY = '{"webhookUrl":"http://10.0.10.20:8080/admin/export"}';
const SSRF_INT_FULL = `${SSRF_INT_HEAD}\n\n${SSRF_INT_BODY}`;
const SSRF_INT_TOKEN = "http://10.0.10.20:8080/admin/export";
const SSRF_INT_IDX = SSRF_INT_FULL.indexOf(SSRF_INT_TOKEN);

export const ssrfInternalScenario: ScenarioDefinition = {
  id: "ssrf-internal",
  name: "SSRF Internal",
  subtitle: "Pivot ke API internal & port scan via webhook",
  category: "web",
  severity: "high",
  primaryPhase: 4,
  tags: ["OWASP A10", "CWE-918", "MITRE T1190"],
  overview: {
    fullName: "Server-Side Request Forgery ke Layanan & Admin API Internal",
    description:
      "Fitur seperti webhook tester, konverter PDF, atau impor tautan sering memanggil URL yang diberikan pengguna dari server. Tanpa blokir IP privat (RFC 1918/loopback) dan autentikasi antar-layanan, penyerang dapat memindai port internal dan mengakses Admin API privat di balik firewall.",
    facts: [
      { label: "Kategori", value: "Web / AppSec (OWASP A10)" },
      { label: "Kelemahan", value: "CWE-918 (SSRF Internal Pivot)" },
      { label: "ATT&CK", value: "T1190 (Exploit Public-Facing App)" },
      { label: "Target", value: "RFC 1918 (10.0.0.0/8) & 127.0.0.1" },
      { label: "Mitigasi", value: "Allowlist Domain + Blokir IP Privat + mTLS" },
    ],
  },
  legend: [
    { tone: "amber", label: "Probe / Payload SSRF" },
    { tone: "red", label: "Pivot Internal / Bocor" },
    { tone: "green", label: "Diblokir / Aman" },
    { tone: "violet", label: "Alert SIEM" },
  ],
  mitigation: {
    title: "Validasi DNS + blokir CIDR privat RFC 1918/loopback + wajibkan mTLS internal",
    language: "typescript",
    vulnerableSnippet: `// Rentan: langsung fetch URL webhook dari input pengguna
export async function testWebhook(webhookUrl: string) {
  const res = await fetch(webhookUrl, { method: "POST" });
  return await res.text();
}`,
    secureSnippet: `// Aman: resolve DNS, tolak IP privat/loopback, dan izinkan hanya HTTPS publik
export async function testWebhook(rawUrl: string) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("Wajib HTTPS");
  const ips = await dns.lookup(url.hostname, { all: true });
  if (ips.some((entry) => isPrivateOrLoopbackIp(entry.address))) {
    throw new Error("Target IP internal dilarang");
  }
  return await fetch(url, { method: "POST", redirect: "error" });
}`,
    explanation:
      "Memeriksa hasil resolusi DNS tepat sebelum koneksi mencegah akses ke 127.0.0.1, 10.0.0.0/8, 172.16.0.0/12, dan 192.168.0.0/16 sekaligus menahan DNS rebinding; di jaringan internal, API admin juga wajib memakai mTLS/token layanan.",
  },
  branches: {
    attack: {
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
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/webhooks/test {"webhookUrl":"http://10.0.10.20:8080/admin/export"}',
            sizeLabel: "326 B",
            status: "suspicious",
          },
          inspector: {
            kind: "http",
            seenOn: "Penyerang → Webhook API",
            direction: "request",
            rawHead: SSRF_INT_HEAD,
            rawBody: SSRF_INT_BODY,
            highlights:
              SSRF_INT_IDX >= 0
                ? [
                    {
                      start: SSRF_INT_IDX,
                      end: SSRF_INT_IDX + SSRF_INT_TOKEN.length,
                      label: "Target SSRF Subnet Privat",
                      tone: "danger",
                      explanation:
                        "10.0.10.20:8080 adalah alamat privat RFC 1918 yang hanya dapat dijangkau dari dalam jaringan internal server.",
                    },
                  ]
                : [],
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
            no: 2,
            timeSec: 0.033,
            source: "203.0.113.10",
            destination: "10.0.10.20",
            protocol: "HTTP",
            info: "POST http://10.0.10.20:8080/admin/export",
            sizeLabel: "194 B",
            status: "exploit",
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
            no: 3,
            timeSec: 0.036,
            source: "10.0.10.20",
            destination: "10.0.20.30",
            protocol: "PGSQL",
            info: "Query ekspor akun admin & token API",
            sizeLabel: "128 B",
            status: "exploit",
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
            no: 4,
            timeSec: 0.039,
            source: "10.0.20.30",
            destination: "10.0.10.20",
            protocol: "PGSQL",
            info: "250 baris kredensial admin dikembalikan",
            sizeLabel: "4.2 KB",
            status: "exploit",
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
            no: 5,
            timeSec: 0.078,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "200 OK preview respons Admin API internal terkirim ke klien",
            sizeLabel: "4.5 KB",
            status: "exploit",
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
    },
    defend: {
      nodes: ["attacker", "waf", "web-server", "app-server", "siem"],
      nodePositions: {
        attacker: { x: 150, y: 330 },
        waf: { x: 410, y: 200 },
        "web-server": { x: 680, y: 200 },
        "app-server": { x: 920, y: 200 },
        siem: { x: 680, y: 440 },
      },
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        waf: { name: "WAF & Egress Guard", address: "203.0.113.5" },
        "web-server": { name: "Webhook API (Aman)", address: "203.0.113.10" },
        "app-server": { name: "Admin API (mTLS)", address: "10.0.10.20:8080" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.016,
        "waf-web-server": 0.004,
        "web-server-app-server": 0.003,
        "web-server-siem": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "Penyerang Mengirim URL Privat ke Webhook",
          summary: "Payload 10.0.10.20:8080 dikirim melewati WAF tepi",
          detail:
            "Penyerang mengirim alamat internal yang sama ke endpoint /api/webhooks/test yang telah dilengkapi validasi egress dan proteksi CIDR.",
          killChainPhase: 3,
          focusNodes: ["attacker", "waf", "web-server"],
          nodeStates: {
            attacker: { badge: "SSRF PROBE", tone: "attacker" },
            waf: { badge: "INSPEKSI", tone: "defense" },
          },
          facts: [
            { label: "Pertahanan 1", value: "Blokir RFC 1918 & Loopback" },
            { label: "Pertahanan 2", value: "Admin API wajib mTLS" },
          ],
        },
        {
          index: 1,
          title: "Egress Guard Menolak CIDR RFC 1918",
          summary: "Koneksi ke 10.0.0.0/8 dibatalkan & alert dikirim ke SIEM",
          detail:
            "Sebelum membuka soket, parser URL & DNS guard mendeteksi 10.0.10.20 termasuk rentang privat RFC 1918, membatalkan request, dan mencatat insiden ke SIEM.",
          killChainPhase: 4,
          focusNodes: ["web-server", "siem", "app-server"],
          nodeStates: {
            "web-server": { badge: "CIDR BLOKIR", tone: "defense" },
            "app-server": { badge: "TERLINDUNGI", tone: "defense" },
            siem: { badge: "PERINGATAN", tone: "defense" },
          },
          facts: [
            { label: "Status HTTP", value: "403 Forbidden" },
            { label: "Kebijakan Zero Trust", value: "Admin API tolak non-mTLS" },
          ],
        },
        {
          index: 2,
          title: "Pivot Digagalkan & SOC Diperingatkan",
          summary: "Nol paket internal mencapai Admin API",
          detail:
            "Penyerang hanya mendapat respons 403 generik tanpa bisa mendeteksi port terbuka atau layanan internal, sementara SOC mendapat telemetri percobaan SSRF.",
          killChainPhase: 7,
          focusNodes: ["attacker", "waf", "web-server"],
          nodeStates: {
            attacker: { badge: "403 DIBLOKIR", tone: "neutral" },
            "web-server": { badge: "AMAN", tone: "defense" },
          },
          facts: [
            { label: "Kebocoran Data", value: "0 byte" },
            { label: "Status Layanan", value: "Admin API tetap terisolasi" },
          ],
        },
      ],
      events: [
        {
          id: "ssrf-int-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["waf"],
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /webhooks/test (10.0.10.20:8080)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/webhooks/test {"webhookUrl":"http://10.0.10.20:8080/..."}',
            sizeLabel: "326 B",
            status: "suspicious",
          },
        },
        {
          id: "ssrf-int-def-2",
          stepIndex: 1,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert SIEM: SSRF_RFC1918_BLOCKED",
          row: {
            no: 2,
            timeSec: 0.022,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "DIBLOKIR target SSRF privat 10.0.10.20:8080 (RFC1918)",
            sizeLabel: "252 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Webhook Egress Guard + Zero Trust",
            action: "BLOCK",
            severity: "high",
            ruleId: "APPSEC-SSRF-918",
            ruleName: "Blokir Target Egress RFC 1918, Loopback & Non-HTTPS",
            matchedInput: "http://10.0.10.20:8080/admin/export",
            explanation:
              "Penjaga egress menolak alamat privat 10.0.0.0/8 serta skema HTTP non-TLS sebelum soket dibuka, dan Admin API internal mewajibkan sertifikat klien mTLS.",
            mitigationHint:
              "Gunakan proxy egress khusus (Smokescreen/Envoy) untuk seluruh fitur webhook keluar.",
          },
        },
        {
          id: "ssrf-int-def-3",
          stepIndex: 2,
          type: "block",
          from: "web-server",
          via: ["waf"],
          to: "attacker",
          tone: "green",
          packetLabel: "403 Forbidden (URL internal ditolak)",
          row: {
            no: 3,
            timeSec: 0.038,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 403 Forbidden (Target jaringan privat dilarang)",
            sizeLabel: "184 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "SSRF Internal Berhasil Dicegah",
        subtitle: "Validasi CIDR + DNS + Zero Trust mTLS menghentikan pivot VPC",
        summary:
          "Kombinasi pembatasan skema/CIDR di egress dan autentikasi mTLS pada Admin API membuat server publik tidak bisa dipakai memindai atau menembus layanan privat.",
        facts: [
          { label: "Filter Egress", value: "Allowlist HTTPS + Blokir RFC 1918" },
          { label: "Jaringan Internal", value: "Zero Trust mTLS" },
        ],
      },
    },
  },
};
