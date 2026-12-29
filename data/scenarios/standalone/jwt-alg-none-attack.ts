import type { ScenarioBranch } from "@/types/scenario";

const JWT_HEAD =
  "GET /api/admin/users HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMDAxIiwicm9sZSI6ImFkbWluIn0.";
const JWT_TOKEN =
  "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMDAxIiwicm9sZSI6ImFkbWluIn0.";
const JWT_START = JWT_HEAD.indexOf(JWT_TOKEN);

export const jwtAlgNoneAttackBranch: ScenarioBranch = {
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
};
