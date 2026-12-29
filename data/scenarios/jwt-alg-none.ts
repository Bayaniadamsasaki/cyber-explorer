import type { ScenarioDefinition } from "@/types/scenario";
import { jwtAlgNoneAttackBranch } from "./standalone/jwt-alg-none-attack";

export const jwtAlgNoneScenario: ScenarioDefinition = {
  id: "jwt-alg-none",
  name: "JWT alg: none",
  subtitle: "Pemalsuan token tanpa tanda tangan",
  category: "auth",
  severity: "critical",
  primaryPhase: 5,
  tags: ["OWASP A07", "CWE-347", "MITRE T1550.001"],
  overview: {
    fullName: "Serangan JWT Algorithm 'none' & Eskalasi Hak Akses",
    description:
      "Jika pustaka verifikasi JWT mempercayai header 'alg' di dalam token mentah dari klien, penyerang dapat mengganti algoritma menjadi 'none', mengubah klaim role menjadi 'admin', lalu menghapus bagian tanda tangan kriptografi.",
    facts: [
      { label: "Kategori", value: "Autentikasi & IAM (OWASP A07)" },
      { label: "Kelemahan", value: "CWE-347 (Verifikasi Signature Salah)" },
      { label: "ATT&CK", value: "T1550.001 (Application Access Token)" },
      { label: "Struktur", value: "Header.Payload.(Signature Kosong)" },
      { label: "Mitigasi", value: "Pin Algoritma (algorithms: ['RS256'])" },
    ],
  },
  legend: [
    { tone: "amber", label: "Token Dimodifikasi" },
    { tone: "red", label: "Akses Admin Palsu" },
    { tone: "green", label: "Ditolak 401" },
    { tone: "violet", label: "Audit IAM / SIEM" },
  ],
  mitigation: {
    title: "Selalu tentukan daftar algoritma yang diizinkan di sisi server",
    language: "typescript",
    vulnerableSnippet: `// Rentan: percaya penuh pada header "alg" dari token klien
const claims = jwt.decode(token); // atau verify tanpa opsi algorithms`,
    secureSnippet: `// Aman: wajibkan algoritma RS256 dan tolak alg=none secara eksplisit
const claims = jwt.verify(token, PUBLIC_KEY, {
  algorithms: ["RS256"],
  issuer: "https://auth.example.com",
});`,
    explanation:
      "Jangan pernah menggunakan jwt.decode() untuk otorisasi atau membiarkan token menentukan algoritmanya sendiri. Selalu ikat jwt.verify() ke algoritma asimetris/HMAC tertentu.",
  },
  branches: {
    attack: jwtAlgNoneAttackBranch,
    defend: {
      nodes: ["attacker", "waf", "web-server", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "API Gateway", address: "203.0.113.10" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.015,
        "waf-web-server": 0.004,
        "web-server-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "Verifikator Menolak alg=none",
          summary: "Whitelist RS256 menolak token tak bertanda tangan",
          detail:
            "API Gateway mengunci jwt.verify() hanya untuk algoritma RS256. Token dengan alg=none langsung gagal verifikasi dan memicu alert IAM.",
          killChainPhase: 5,
          focusNodes: ["attacker", "waf", "web-server", "siem"],
          nodeStates: {
            "web-server": { badge: "401 DITOLAK", tone: "defense" },
            siem: { badge: "TOKEN PALSU", tone: "defense" },
          },
          facts: [
            { label: "Policy", value: "algorithms: ['RS256']" },
            { label: "Status", value: "401 Unauthorized" },
          ],
        },
      ],
      events: [
        {
          id: "jwt-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["waf"],
          to: "web-server",
          tone: "amber",
          packetLabel: "Bearer JWT (alg: none)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "GET /api/admin/users dengan JWT alg=none",
            sizeLabel: "386 B",
            status: "suspicious",
          },
        },
        {
          id: "jwt-def-2",
          stepIndex: 0,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert IAM: JWT_DISALLOWED_ALG",
          row: {
            no: 2,
            timeSec: 0.022,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "Ditolak JWT alg=none (hanya RS256 diizinkan)",
            sizeLabel: "215 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "JWT Auth Verifier",
            action: "BLOCK",
            severity: "high",
            ruleId: "AUTH-JWT-ALG-PIN",
            ruleName: "Tolak Algoritma JWT Di Luar Allowlist RS256",
            matchedInput: 'Header {"alg":"none","typ":"JWT"}',
            explanation:
              "Penegakan allowlist algoritma di sisi server memastikan token tidak bisa menurunkan tingkat kriptografi ke 'none' atau HS256 (key confusion).",
          },
        },
        {
          id: "jwt-def-3",
          stepIndex: 0,
          type: "block",
          from: "web-server",
          via: ["waf"],
          to: "attacker",
          tone: "green",
          packetLabel: "401 Invalid Signature / Algorithm",
          row: {
            no: 3,
            timeSec: 0.04,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 401 Unauthorized",
            sizeLabel: "152 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "Pemalsuan JWT Digagalkan",
        subtitle: "Pinning algoritma menutup celah downgrade",
        summary:
          "Dengan mengunci algoritma verifikasi di server dan menolak token tanpa tanda tangan valid, eskalasi hak akses gagal total.",
        facts: [
          { label: "Kontrol", value: "Algorithm Pinning (RS256)" },
          { label: "Hasil", value: "401 + Alert SIEM" },
        ],
      },
    },
  },
};
