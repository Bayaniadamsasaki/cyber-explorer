import type { ScenarioDefinition } from "@/types/scenario";
import { ssrfImdsAttackBranch } from "./standalone/ssrf-imds-attack";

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
    attack: ssrfImdsAttackBranch,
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
