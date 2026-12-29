import type { ScenarioDefinition } from "@/types/scenario";
import { ssrfInternalAttackBranch } from "./standalone/ssrf-internal-attack";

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
    attack: ssrfInternalAttackBranch,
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
