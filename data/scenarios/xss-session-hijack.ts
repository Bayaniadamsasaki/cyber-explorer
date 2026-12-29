import type { ScenarioDefinition } from "@/types/scenario";
import { xssSessionHijackAttackBranch } from "./standalone/xss-session-hijack-attack";

export const xssSessionHijackScenario: ScenarioDefinition = {
  id: "xss-session-hijack",
  name: "Stored XSS",
  subtitle: "Injeksi skrip & pembajakan sesi",
  category: "web",
  severity: "high",
  primaryPhase: 4,
  tags: ["OWASP A03", "CWE-79", "MITRE T1185"],
  overview: {
    fullName: "Stored Cross-Site Scripting (XSS) ke Pembajakan Sesi",
    description:
      "Penyerang menyimpan payload HTML/JavaScript berbahaya di basis data aplikasi (misalnya kolom komentar). Setiap korban yang membuka halaman tersebut akan mengeksekusi skrip di browser-nya dan mengirim cookie sesi ke server penyerang.",
    facts: [
      { label: "Kategori", value: "Web / AppSec (OWASP A03)" },
      { label: "Kelemahan", value: "CWE-79 (Improper Neutralization)" },
      { label: "ATT&CK", value: "T1185 (Browser Session Hijacking)" },
      { label: "Vektor", value: "Komentar HTML tanpa escaping" },
      { label: "Mitigasi", value: "Output Encoding + CSP + HttpOnly" },
    ],
  },
  legend: [
    { tone: "amber", label: "Payload Skrip" },
    { tone: "red", label: "Eksekusi / Curi Cookie" },
    { tone: "green", label: "Diblokir CSP / Escaped" },
    { tone: "violet", label: "Alert CSP / SIEM" },
  ],
  mitigation: {
    title: "Lakukan HTML escaping otomatis + Cookie HttpOnly + CSP ketat",
    language: "typescript",
    vulnerableSnippet: `// Rentan: menyuntikkan input mentah ke DOM
commentBox.innerHTML = comment.text;`,
    secureSnippet: `// Aman: render sebagai teks murni + Cookie HttpOnly + header CSP
commentBox.textContent = comment.text;
// Set-Cookie: session=...; HttpOnly; Secure; SameSite=Lax
// Content-Security-Policy: default-src 'self'; script-src 'self'`,
    explanation:
      "Rendering dengan textContent/JSX escaping mencegah tag <script> dieksekusi sebagai kode. Flag HttpOnly membuat document.cookie tidak terbaca JavaScript, dan CSP memblokir skrip inline maupun pengiriman ke domain luar.",
  },
  branches: {
    attack: xssSessionHijackAttackBranch,
    defend: {
      nodes: ["attacker", "waf", "web-server", "victim-browser", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "Forum Web", address: "203.0.113.10" },
        "victim-browser": { name: "Browser Korban", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.015,
        "waf-web-server": 0.004,
        "web-server-victim-browser": 0.02,
        "victim-browser-siem": 0.018,
      },
      steps: [
        {
          index: 0,
          title: "HTML Escaped & Header CSP Aktif",
          summary: "<script> diubah menjadi &lt;script&gt;",
          detail:
            "Aplikasi melakukan encoding entitas HTML saat render dan mengirim header Content-Security-Policy serta cookie HttpOnly.",
          killChainPhase: 4,
          focusNodes: ["web-server", "victim-browser"],
          nodeStates: {
            "web-server": { badge: "ESCAPED + CSP", tone: "defense" },
            "victim-browser": { badge: "AMAN", tone: "defense" },
          },
          facts: [
            { label: "Encoding", value: "&lt;script&gt; tampil sebagai teks" },
            { label: "Cookie Flag", value: "HttpOnly; Secure" },
          ],
        },
        {
          index: 1,
          title: "Laporan Pelanggaran CSP Terkirim",
          summary: "Browser menolak eksekusi & melapor ke endpoint report",
          detail:
            "Kalaupun ada celah injeksi markup, CSP memblokir inline script dan connect-src 'self' mencegah eksfiltrasi sambil mengirim telemetry ke SIEM.",
          killChainPhase: 7,
          focusNodes: ["victim-browser", "siem"],
          nodeStates: {
            siem: { badge: "CSP REPORT", tone: "defense" },
          },
          facts: [
            { label: "Eksekusi Skrip", value: "Diblokir" },
            { label: "Kebocoran Cookie", value: "0 byte" },
          ],
        },
      ],
      events: [
        {
          id: "xss-def-1",
          stepIndex: 0,
          type: "packet",
          from: "web-server",
          via: ["waf"],
          to: "victim-browser",
          tone: "green",
          packetLabel: "200 OK (Escaped + CSP + HttpOnly)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "203.0.113.10",
            destination: "192.0.2.15",
            protocol: "HTTPS",
            info: "Komentar di-escape aman + header CSP aktif",
            sizeLabel: "4.3 KB",
            status: "blocked",
          },
        },
        {
          id: "xss-def-2",
          stepIndex: 1,
          type: "alert",
          from: "victim-browser",
          to: "siem",
          tone: "violet",
          packetLabel: "CSP Violation Report → SIEM",
          row: {
            no: 2,
            timeSec: 0.045,
            source: "192.0.2.15",
            destination: "10.0.99.50",
            protocol: "HTTPS",
            info: "CSP memblokir inline script & eksfiltrasi",
            sizeLabel: "320 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Browser Content Security Policy",
            action: "BLOCK",
            severity: "medium",
            ruleId: "CSP-INLINE-BLOCK",
            ruleName: "Blokir Inline Script & Outbound Exfil",
            matchedInput: "script-src 'self'; connect-src 'self'",
            explanation:
              "Output encoding menonaktifkan tag HTML, HttpOnly menyembunyikan cookie dari JS, dan CSP menjadi jaring pengaman terakhir di browser.",
          },
        },
      ],
      outro: {
        title: "XSS Dicegah Berlapis",
        subtitle: "Output encoding + CSP + HttpOnly menghentikan pembajakan",
        summary:
          "Dengan tiga lapis pertahanan ini, payload komentar hanya tampil sebagai teks biasa dan sesi pengguna tetap terlindungi.",
        facts: [
          { label: "Lapisan 1", value: "Contextual HTML Escaping" },
          { label: "Lapisan 2 & 3", value: "HttpOnly Cookie + CSP" },
        ],
      },
    },
  },
};
