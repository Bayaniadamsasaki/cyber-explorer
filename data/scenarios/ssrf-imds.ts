import type { ScenarioDefinition } from "@/types/scenario";

const SSRF_RAW_HEAD =
  "POST /api/fetch-preview HTTP/1.1\nHost: app.example.com\nContent-Type: application/json\nUser-Agent: Mozilla/5.0\nContent-Length: 58";
const SSRF_RAW_BODY = '{"url":"http://169.254.169.254/latest/meta-data/iam/"}';
const SSRF_TARGET_TOKEN = "http://169.254.169.254/latest/meta-data/iam/";
const SSRF_START = SSRF_RAW_BODY.indexOf(SSRF_TARGET_TOKEN);

export const ssrfImdsScenario: ScenarioDefinition = {
  id: "ssrf-imds",
  name: "SSRF → IMDS",
  subtitle: "Pencurian kredensial metadata cloud",
  category: "cloud",
  severity: "critical",
  primaryPhase: 4,
  tags: ["OWASP A10", "CWE-918", "MITRE T1552.005"],
  overview: {
    fullName: "Server-Side Request Forgery ke Cloud Instance Metadata",
    description:
      "Ketika backend web mengambil URL dari input pengguna tanpa memvalidasi rentang IP tujuan, penyerang dapat memanfaatkan server sebagai perantara untuk mengakses endpoint privat atau link-local—seperti 169.254.169.254—demi mencuri kredensial IAM sementara.",
    facts: [
      { label: "Kategori", value: "Cloud / AppSec (OWASP A10)" },
      { label: "Kelemahan", value: "CWE-918 (SSRF)" },
      { label: "ATT&CK", value: "T1552.005 (Cloud Instance Metadata API)" },
      { label: "IP Target", value: "169.254.169.254 (Link-Local)" },
      { label: "Mitigasi", value: "IMDSv2 + Allowlist IP Egress" },
    ],
  },
  legend: [
    { tone: "blue", label: "Normal / Intai" },
    { tone: "amber", label: "Pivot Mencurigakan" },
    { tone: "red", label: "Eksploitasi / Bocor" },
    { tone: "green", label: "Diblokir / Aman" },
    { tone: "violet", label: "Telemetri / Alert" },
  ],
  mitigation: {
    title: "Terapkan allowlist URL + blokir CIDR privat + wajibkan IMDSv2",
    language: "typescript",
    vulnerableSnippet: `// Rentan: langsung mengambil URL apa pun dari klien
export async function fetchPreview(url: string) {
  const res = await fetch(url);
  return await res.text();
}`,
    secureSnippet: `// Aman: resolve DNS, tolak CIDR RFC1918/link-local, matikan redirect
export async function fetchPreview(rawUrl: string) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("Wajib HTTPS");
  await assertPublicHostNotLinkLocal(url.hostname); // blokir 169.254.0.0/16, 10.0.0.0/8, 127.0.0.0/8
  const res = await fetch(url, { redirect: "error" });
  return await res.text();
}`,
    explanation:
      "Validasi protokol dan alamat IP hasil resolusi DNS tepat sebelum koneksi dibuka (mencegah DNS rebinding), serta wajibkan token sesi AWS IMDSv2 (PUT /latest/api/token) di lapisan infrastruktur.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "internet", "web-server", "cloud-imds"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "web-server": { name: "Aplikasi Web", address: "203.0.113.10" },
        "cloud-imds": { name: "Cloud IMDSv1", address: "169.254.169.254" },
      },
      latency: {
        "attacker-internet": 0.015,
        "internet-web-server": 0.02,
        "web-server-cloud-imds": 0.002,
      },
      steps: [
        {
          index: 0,
          title: "Uji Endpoint Pratinjau URL",
          summary: "Penyerang menemukan fitur fetch URL di server",
          detail:
            "Penyerang menemukan endpoint /api/fetch-preview yang menerima field JSON url dan mengembalikan isi halaman yang diambil server ke pengguna.",
          killChainPhase: 1,
          focusNodes: ["attacker", "internet", "web-server"],
          nodeStates: {
            attacker: { badge: "INTAI", tone: "attacker" },
          },
          facts: [
            { label: "Endpoint", value: "POST /api/fetch-preview" },
            { label: "Input", value: "JSON { url }" },
            { label: "Lanjut", value: "Uji alamat link-local" },
          ],
        },
        {
          index: 1,
          title: "Sisipkan URL Metadata Link-Local",
          summary: "Payload diarahkan ke 169.254.169.254",
          detail:
            "Alih-alih situs eksternal, penyerang memasukkan alamat metadata cloud link-local 169.254.169.254 ke dalam body request.",
          killChainPhase: 3,
          focusNodes: ["attacker", "internet", "web-server"],
          nodeStates: {
            attacker: { badge: "EKSPLOIT", tone: "attacker" },
            "web-server": { badge: "MEMPROSES", tone: "target" },
          },
          facts: [
            { label: "Payload", value: "169.254.169.254" },
            { label: "Batas Kepercayaan", value: "Menembus jaringan internal VPC" },
          ],
        },
        {
          index: 2,
          title: "Server Melakukan Pivot ke IMDSv1",
          summary: "Aplikasi Web mengambil metadata atas nama penyerang",
          detail:
            "Karena IMDSv1 hanya meminta HTTP GET biasa dari dalam instance dan aplikasi tidak memeriksa rentang CIDR, server mengambil kredensial IAM role.",
          killChainPhase: 4,
          focusNodes: ["web-server", "cloud-imds"],
          nodeStates: {
            "web-server": { badge: "PIVOT", tone: "compromised" },
            "cloud-imds": { badge: "TERBUKA", tone: "compromised" },
          },
          facts: [
            { label: "Autentikasi", value: "Tidak ada (IMDSv1)" },
            { label: "Data Bocor", value: "AccessKeyId + Secret + Token" },
          ],
        },
        {
          index: 3,
          title: "Eksfiltrasi Kredensial IAM",
          summary: "Kunci role sementara bocor di respons HTTP",
          detail:
            "Endpoint pratinjau yang rentan memantulkan JSON IMDS mentah kembali ke penyerang, memberikan kredensial cloud sementara untuk pergerakan lateral.",
          killChainPhase: 7,
          focusNodes: ["attacker", "internet", "web-server", "cloud-imds"],
          nodeStates: {
            attacker: { badge: "KUNCI DICURI", tone: "attacker" },
            "web-server": { badge: "BOCOR", tone: "compromised" },
          },
          facts: [
            { label: "Dampak", value: "Kompromi IAM Role" },
            { label: "Radius Dampak", value: "S3 / Secrets / API Internal" },
          ],
        },
      ],
      events: [
        {
          id: "ssrf-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "web-server",
          tone: "blue",
          packetLabel: "POST /api/fetch-preview (uji)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/fetch-preview {"url":"https://example.com"}',
            sizeLabel: "312 B",
            status: "normal",
          },
        },
        {
          id: "ssrf-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "web-server",
          tone: "amber",
          packetLabel: "Payload SSRF → 169.254.169.254",
          row: {
            no: 2,
            timeSec: 0.042,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
            sizeLabel: "338 B",
            status: "suspicious",
          },
          inspector: {
            kind: "http",
            seenOn: "Tepi Publik → Aplikasi Web",
            direction: "request",
            rawHead: SSRF_RAW_HEAD,
            rawBody: SSRF_RAW_BODY,
            highlights: [
              {
                start: SSRF_RAW_HEAD.length + 2 + SSRF_START,
                end: SSRF_RAW_HEAD.length + 2 + SSRF_START + SSRF_TARGET_TOKEN.length,
                label: "Target SSRF Link-Local",
                tone: "danger",
                explanation:
                  "169.254.169.254 tidak bisa diakses dari internet, tetapi dapat dijangkau langsung dari dalam instance komputasi cloud.",
              },
            ],
            decodedSections: [
              {
                title: "Rincian Parser URL",
                entries: [
                  {
                    key: "Skema",
                    value: "http:",
                    tone: "amber",
                    note: "Protokol plaintext diizinkan tanpa pembatasan.",
                  },
                  {
                    key: "Host",
                    value: "169.254.169.254",
                    tone: "red",
                    note: "Alamat IPv4 metadata link-local (RFC 3927).",
                  },
                  { key: "Path", value: "/latest/meta-data/iam/", tone: "red" },
                ],
              },
            ],
          },
        },
        {
          id: "ssrf-atk-3",
          stepIndex: 2,
          type: "packet",
          from: "web-server",
          to: "cloud-imds",
          tone: "red",
          packetLabel: "GET /latest/meta-data/iam/security-credentials/",
          row: {
            no: 3,
            timeSec: 0.046,
            source: "203.0.113.10",
            destination: "169.254.169.254",
            protocol: "HTTP",
            info: "GET /latest/meta-data/iam/security-credentials/prod-role",
            sizeLabel: "184 B",
            status: "exploit",
          },
        },
        {
          id: "ssrf-atk-4",
          stepIndex: 2,
          type: "packet",
          from: "cloud-imds",
          to: "web-server",
          tone: "red",
          packetLabel: "200 OK (AccessKeyId + Token)",
          quick: true,
          row: {
            no: 4,
            timeSec: 0.048,
            source: "169.254.169.254",
            destination: "203.0.113.10",
            protocol: "HTTP",
            info: "200 OK { AccessKeyId, SecretAccessKey, Token }",
            sizeLabel: "1.4 KB",
            status: "exploit",
          },
        },
        {
          id: "ssrf-atk-5",
          stepIndex: 3,
          type: "packet",
          from: "web-server",
          via: ["internet"],
          to: "attacker",
          tone: "red",
          packetLabel: "200 OK (Kredensial IAM Bocor)",
          row: {
            no: 5,
            timeSec: 0.088,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "200 OK body pratinjau berisi kredensial IAM sementara",
            sizeLabel: "1.6 KB",
            status: "exploit",
          },
          inspector: {
            kind: "http",
            seenOn: "Aplikasi Web → Penyerang",
            direction: "response",
            rawHead: "HTTP/1.1 200 OK\nContent-Type: application/json",
            rawBody:
              '{\n  "Code": "Success",\n  "AccessKeyId": "ASIAEXAMPLEKEYID1234",\n  "SecretAccessKey": "example-redacted-secret",\n  "Token": "IQoJb3JpZ2luX2V4YW1wbGU..."\n}',
            highlights: [],
            decodedSections: [
              {
                title: "Ringkasan Aset Terkompromi",
                entries: [
                  { key: "Tipe Kredensial", value: "Sesi STS Sementara", tone: "red" },
                  {
                    key: "Dampak",
                    value: "Penyerang dapat mengambil alih IAM Role EC2 dari luar",
                    tone: "red",
                  },
                ],
              },
            ],
          },
        },
      ],
      outro: {
        title: "Kredensial IAM Berhasil Dicuri",
        subtitle: "Fetch server tanpa validasi membocorkan metadata VPC",
        summary:
          "Karena aplikasi mempercayai URL klien dan host menerima GET IMDSv1 tanpa token sesi, permintaan eksternal langsung menembus metadata internal. Aktifkan mode BERTAHAN di atas untuk melihat cara IMDSv2 + filter CIDR mencegahnya.",
        facts: [
          { label: "Akar Masalah", value: "Tanpa validasi CIDR + IMDSv1" },
          { label: "Lapisan Perbaikan", value: "Allowlist App + Host IMDSv2" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "waf", "web-server", "cloud-imds", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        waf: { name: "Penjaga Egress", address: "203.0.113.5" },
        "web-server": { name: "Aplikasi Web", address: "203.0.113.10" },
        "cloud-imds": { name: "Cloud IMDSv2", address: "169.254.169.254" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.018,
        "waf-web-server": 0.004,
        "web-server-cloud-imds": 0.002,
        "web-server-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "Penyerang Mengirim Payload SSRF",
          summary: "URL link-local yang sama dikirim ke API pratinjau",
          detail:
            "Penyerang mengirim payload 169.254.169.254 yang identik melalui proxy tepi menuju Aplikasi Web yang sudah diperkeras.",
          killChainPhase: 3,
          focusNodes: ["attacker", "waf", "web-server"],
          nodeStates: {
            attacker: { badge: "PAYLOAD", tone: "attacker" },
            waf: { badge: "PERIKSA", tone: "defense" },
          },
          facts: [
            { label: "Pertahanan 1", value: "Blokir CIDR di Aplikasi" },
            { label: "Pertahanan 2", value: "Wajib Token IMDSv2" },
          ],
        },
        {
          index: 1,
          title: "Aplikasi Memblokir CIDR Link-Local",
          summary: "Penjaga DNS/IP menolak 169.254.0.0/16 sebelum fetch",
          detail:
            "Sebelum membuka soket keluar, backend memeriksa alamat IP hasil DNS dan menolak rentang link-local RFC 3927, IP privat RFC 1918, dan loopback, lalu mencatat kejadian ke SIEM.",
          killChainPhase: 4,
          focusNodes: ["web-server", "siem", "cloud-imds"],
          nodeStates: {
            "web-server": { badge: "DITOLAK", tone: "defense" },
            "cloud-imds": { badge: "KHUSUS IMDSv2", tone: "defense" },
            siem: { badge: "PERINGATAN", tone: "defense" },
          },
          facts: [
            { label: "Status HTTP", value: "403 Forbidden" },
            { label: "Status IMDSv2", value: "401 jika tanpa token PUT" },
          ],
        },
        {
          index: 2,
          title: "Permintaan Ditolak & SOC Diperingatkan",
          summary: "Nol trafik internal mencapai IMDS",
          detail:
            "Penyerang menerima respons 403 generik tanpa bocoran topologi internal, sementara SIEM menandai percobaan SSRF untuk ditindaklanjuti tim SOC.",
          killChainPhase: 7,
          focusNodes: ["attacker", "waf", "web-server", "siem"],
          nodeStates: {
            attacker: { badge: "403 DIBLOKIR", tone: "neutral" },
            "web-server": { badge: "AMAN", tone: "defense" },
          },
          facts: [
            { label: "Kebocoran Kredensial", value: "Tidak ada (0 byte)" },
            { label: "Deteksi", value: "Aturan SIEM real-time" },
          ],
        },
      ],
      events: [
        {
          id: "ssrf-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["waf"],
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /api/fetch-preview (169.254.169.254)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
            sizeLabel: "338 B",
            status: "suspicious",
          },
        },
        {
          id: "ssrf-def-2",
          stepIndex: 1,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert SIEM: SSRF_LINK_LOCAL_BLOCKED",
          row: {
            no: 2,
            timeSec: 0.024,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "DIBLOKIR target SSRF 169.254.169.254 (RFC3927)",
            sizeLabel: "256 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Penjaga Egress App + IMDSv2",
            action: "BLOCK",
            severity: "high",
            ruleId: "APPSEC-SSRF-002",
            ruleName: "Blokir Target Egress Non-Publik & Link-Local",
            matchedInput: "http://169.254.169.254/latest/meta-data/iam/",
            explanation:
              "Penjaga egress mendeteksi rentang link-local 169.254.0.0/16 dan membatalkan koneksi keluar. Kalaupun lolos, IMDSv2 tetap menolak GET tanpa header X-aws-ec2-metadata-token.",
            mitigationHint: "Aktifkan HttpTokens=required dan HopLimit=1 pada instance cloud.",
          },
        },
        {
          id: "ssrf-def-3",
          stepIndex: 2,
          type: "block",
          from: "web-server",
          via: ["waf"],
          to: "attacker",
          tone: "green",
          packetLabel: "403 Forbidden (Target dilarang)",
          row: {
            no: 3,
            timeSec: 0.042,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 403 Forbidden (Target URL tidak diizinkan)",
            sizeLabel: "192 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "SSRF Berhasil Dicegah Berlapis",
        subtitle: "Defense-in-depth menghentikan pivot aplikasi & akses metadata",
        summary:
          "Kombinasi validasi IP keluar di kode aplikasi dan kewajiban token IMDSv2 di lapisan cloud mencegah pencurian metadata bahkan jika salah satu lapisan salah konfigurasi.",
        facts: [
          { label: "Perbaikan Lapisan 7", value: "Allowlist CIDR & Skema" },
          { label: "Perbaikan Infra", value: "IMDSv2 (HttpTokens=required)" },
        ],
      },
    },
  },
};
