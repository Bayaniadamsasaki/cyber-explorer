import type { ScenarioDefinition } from "@/types/scenario";

const JWT_HEAD =
  "GET /api/admin/users HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMDAxIiwicm9sZSI6ImFkbWluIn0.";
const JWT_TOKEN =
  "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMDAxIiwicm9sZSI6ImFkbWluIn0.";
const JWT_START = JWT_HEAD.indexOf(JWT_TOKEN);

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
    attack: {
      nodes: ["attacker", "internet", "web-server", "app-server"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "web-server": { name: "API Gateway", address: "203.0.113.10" },
        "app-server": { name: "Layanan Admin", address: "10.0.10.20" },
      },
      latency: {
        "attacker-internet": 0.015,
        "internet-web-server": 0.017,
        "web-server-app-server": 0.003,
      },
      steps: [
        {
          index: 0,
          title: "Modifikasi Header & Klaim JWT",
          summary: "Ubah alg menjadi 'none' dan role menjadi 'admin'",
          detail:
            "Penyerang men-decode token user biasa, mengubah header menjadi {\"alg\":\"none\"}, menaikkan role ke \"admin\", lalu menghapus signature di belakang titik kedua.",
          killChainPhase: 2,
          focusNodes: ["attacker"],
          nodeStates: {
            attacker: { badge: "TOKEN PALSU", tone: "attacker" },
          },
          facts: [
            { label: "Header Baru", value: '{"alg":"none","typ":"JWT"}' },
            { label: "Payload Baru", value: '{"sub":"1001","role":"admin"}' },
          ],
        },
        {
          index: 1,
          title: "API Gateway Menerima Token Kosong",
          summary: "Verifikator melewati pengecekan signature",
          detail:
            "Karena API Gateway membaca header alg=none dari token tanpa membatasi algoritma yang diizinkan, token tanpa tanda tangan dianggap sah.",
          killChainPhase: 5,
          focusNodes: ["attacker", "internet", "web-server", "app-server"],
          nodeStates: {
            "web-server": { badge: "BYPASS VERIFY", tone: "compromised" },
            "app-server": { badge: "AKSES ADMIN", tone: "compromised" },
          },
          facts: [
            { label: "Endpoint", value: "GET /api/admin/users" },
            { label: "Role Terbaca", value: "admin" },
          ],
        },
      ],
      events: [
        {
          id: "jwt-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "web-server",
          tone: "amber",
          packetLabel: "Bearer JWT (alg: none, role: admin)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "GET /api/admin/users dengan JWT alg=none tanpa signature",
            sizeLabel: "386 B",
            status: "exploit",
          },
          inspector: {
            kind: "http",
            seenOn: "Tepi Publik → API Gateway",
            direction: "request",
            rawHead: JWT_HEAD,
            highlights: [
              {
                start: JWT_START,
                end: JWT_START + JWT_TOKEN.length,
                label: "Token JWT Palsu (Signature Kosong)",
                tone: "danger",
                explanation:
                  "Perhatikan bagian setelah titik kedua kosong. Server rentan mengizinkan verifikasi kosong ketika alg bernilai 'none'.",
              },
            ],
            decodedSections: [
              {
                title: "Hasil Decode JWT",
                entries: [
                  { key: "Header", value: '{"alg":"none","typ":"JWT"}', tone: "red", note: "Menonaktifkan validasi kriptografi." },
                  { key: "Payload", value: '{"sub":"1001","role":"admin"}', tone: "amber", note: "Hak akses dinaikkan oleh penyerang." },
                  { key: "Signature", value: "<KOSONG>", tone: "red" },
                ],
              },
            ],
          },
        },
        {
          id: "jwt-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "web-server",
          to: "app-server",
          tone: "red",
          packetLabel: "Teruskan request (X-Role: admin)",
          row: {
            no: 2,
            timeSec: 0.035,
            source: "203.0.113.10",
            destination: "10.0.10.20",
            protocol: "HTTP",
            info: "Gateway mempercayai klaim role=admin tanpa signature",
            sizeLabel: "210 B",
            status: "exploit",
          },
        },
        {
          id: "jwt-atk-3",
          stepIndex: 1,
          type: "packet",
          from: "web-server",
          via: ["internet"],
          to: "attacker",
          tone: "red",
          packetLabel: "200 OK (Daftar Seluruh Pengguna)",
          row: {
            no: 3,
            timeSec: 0.072,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 200 OK (Data sensitif admin bocor)",
            sizeLabel: "3.8 KB",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Eskalasi Hak Akses Berhasil",
        subtitle: "Klaim token dipercaya tanpa verifikasi kriptografi",
        summary:
          "Penyerang dapat menjadi siapa saja hanya dengan mengubah teks Base64URL pada payload JWT ketika algoritma tidak dikunci di server.",
        facts: [
          { label: "Akar Masalah", value: "Algoritma diambil dari header token" },
          { label: "Perbaikan", value: "algorithms: ['RS256'] wajib" },
        ],
      },
    },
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
