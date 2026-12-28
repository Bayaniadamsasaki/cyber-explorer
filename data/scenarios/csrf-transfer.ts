import type { ScenarioDefinition } from "@/types/scenario";

const CSRF_HEAD =
  "POST /api/transfer HTTP/1.1\nHost: bank.example.com\nOrigin: https://evil-promo.example\nCookie: session=valid_victim_cookie\nContent-Type: application/x-www-form-urlencoded";
const CSRF_BODY = "to_account=99900123&amount=5000000";
const CSRF_ORIGIN = "Origin: https://evil-promo.example";
const CSRF_IDX = CSRF_HEAD.indexOf(CSRF_ORIGIN);

export const csrfTransferScenario: ScenarioDefinition = {
  id: "csrf-transfer",
  name: "CSRF Transfer",
  subtitle: "Aksi paksa lewat cookie sesi korban",
  category: "auth",
  severity: "high",
  primaryPhase: 4,
  tags: ["OWASP A01", "CWE-352", "MITRE T1185"],
  overview: {
    fullName: "Cross-Site Request Forgery (CSRF) pada Transaksi",
    description:
      "Ketika aplikasi hanya mengandalkan cookie sesi yang dikirim otomatis oleh browser tanpa token CSRF atau atribut SameSite, situs jahat dapat memicu browser korban mengirim permintaan POST sensitif ke bank.",
    facts: [
      { label: "Kategori", value: "Autentikasi & Sesi (OWASP A01)" },
      { label: "Kelemahan", value: "CWE-352 (CSRF)" },
      { label: "Kondisi", value: "Cookie tanpa SameSite + tanpa Anti-CSRF" },
      { label: "Mitigasi", value: "SameSite=Lax/Strict + X-CSRF-Token" },
    ],
  },
  legend: [
    { tone: "blue", label: "Umpan Halaman Jahat" },
    { tone: "red", label: "Request Paksa + Cookie" },
    { tone: "green", label: "Ditolak 403 CSRF" },
    { tone: "violet", label: "Alert Origin Mismatch" },
  ],
  mitigation: {
    title: "Aktifkan SameSite=Lax/Strict pada cookie & verifikasi Anti-CSRF token",
    language: "typescript",
    vulnerableSnippet: `// Rentan: hanya cek cookie sesi tanpa Origin / CSRF token
app.post("/api/transfer", requireSessionCookie, transferHandler);`,
    secureSnippet: `// Aman: Cookie SameSite=Lax + validasi header X-CSRF-Token & Origin
res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax" });
if (req.headers["x-csrf-token"] !== req.session.csrfToken) {
  return res.status(403).json({ error: "Token CSRF tidak valid" });
}`,
    explanation:
      "SameSite mencegah browser mengirim cookie pada request lintas situs, sedangkan Anti-CSRF token memastikan hanya formulir dari origin resmi yang memiliki nilai rahasia per-sesi.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "victim-browser", "internet", "web-server", "database"],
      nodeLabels: {
        attacker: { name: "Situs Jahat", address: "evil-promo.example" },
        "victim-browser": { name: "Browser Korban", address: "192.0.2.15" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "web-server": { name: "Server Bank", address: "203.0.113.10" },
        database: { name: "Buku Besar DB", address: "10.0.20.30" },
      },
      latency: {
        "attacker-victim-browser": 0.015,
        "victim-browser-internet": 0.015,
        "internet-web-server": 0.018,
        "web-server-database": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "Korban Membuka Situs Pancingan",
          summary: "Halaman memuat formulir POST tersembunyi ke Bank",
          detail:
            "Korban yang sedang login di bank membuka tautan promosi. Halaman jahat menyisipkan form auto-submit mengarah ke bank.example.com/api/transfer.",
          killChainPhase: 3,
          focusNodes: ["attacker", "victim-browser"],
          nodeStates: {
            attacker: { badge: "FORM PALSU", tone: "attacker" },
          },
          facts: [
            { label: "Origin Asal", value: "evil-promo.example" },
            { label: "Status Korban", value: "Sudah login di Bank" },
          ],
        },
        {
          index: 1,
          title: "Browser Mengirim Cookie Otomatis",
          summary: "Permintaan lintas situs membawa cookie sesi sah",
          detail:
            "Karena cookie sesi tidak memiliki flag SameSite dan endpoint tidak memeriksa Anti-CSRF token, Server Bank menganggap request tersebut sah dari korban dan mengeksekusi transfer.",
          killChainPhase: 4,
          focusNodes: ["victim-browser", "internet", "web-server", "database"],
          nodeStates: {
            "victim-browser": { badge: "AUTO POST", tone: "compromised" },
            "web-server": { badge: "TERTIPU", tone: "compromised" },
            database: { badge: "SALDO BERKURANG", tone: "compromised" },
          },
          facts: [
            { label: "Header Origin", value: "evil-promo.example (diabaikan)" },
            { label: "Dampak", value: "Transfer Rp 5.000.000 berhasil" },
          ],
        },
      ],
      events: [
        {
          id: "csrf-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          to: "victim-browser",
          tone: "blue",
          packetLabel: "HTML Form Auto-Submit → bank.example.com",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "192.0.2.15",
            protocol: "HTTPS",
            info: "Situs jahat mengirim halaman dengan form CSRF tersembunyi",
            sizeLabel: "620 B",
            status: "suspicious",
          },
        },
        {
          id: "csrf-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "victim-browser",
          via: ["internet"],
          to: "web-server",
          tone: "red",
          packetLabel: "POST /api/transfer (Cookie ikut otomatis!)",
          row: {
            no: 2,
            timeSec: 0.06,
            source: "192.0.2.15",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "POST /api/transfer dengan Cookie sesi korban & Origin asing",
            sizeLabel: "410 B",
            status: "exploit",
          },
          inspector: {
            kind: "http",
            seenOn: "Browser Korban → Server Bank",
            direction: "request",
            rawHead: CSRF_HEAD,
            rawBody: CSRF_BODY,
            highlights: [
              {
                start: CSRF_IDX,
                end: CSRF_IDX + CSRF_ORIGIN.length,
                label: "Origin Lintas Situs Tidak Diperiksa",
                tone: "danger",
                explanation:
                  "Header Origin jelas berasal dari situs luar, namun server tetap menerima request karena cookie sesi valid ikut terkirim otomatis.",
              },
            ],
          },
        },
        {
          id: "csrf-atk-3",
          stepIndex: 1,
          type: "packet",
          from: "web-server",
          to: "database",
          tone: "red",
          packetLabel: "UPDATE accounts SET balance = ...",
          quick: true,
          row: {
            no: 3,
            timeSec: 0.095,
            source: "203.0.113.10",
            destination: "10.0.20.30",
            protocol: "PGSQL",
            info: "Transaksi transfer dicatat ke rekening penyerang",
            sizeLabel: "144 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Transaksi Tanpa Izin Dieksekusi",
        subtitle: "Ambient authority cookie disalahgunakan",
        summary:
          "Browser selalu menyertakan cookie biasa untuk domain tujuan meski request dipicu oleh situs lain.",
        facts: [
          { label: "Akar Masalah", value: "Tanpa CSRF Token & SameSite" },
          { label: "Perbaikan", value: "SameSite=Lax + X-CSRF-Token" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "victim-browser", "web-server", "siem"],
      nodeLabels: {
        attacker: { name: "Situs Jahat", address: "evil-promo.example" },
        "victim-browser": { name: "Browser Korban", address: "192.0.2.15" },
        "web-server": { name: "Server Bank", address: "203.0.113.10" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-victim-browser": 0.015,
        "victim-browser-web-server": 0.02,
        "web-server-siem": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "SameSite & Token CSRF Memblokir Aksi",
          summary: "Request tanpa token rahasia ditolak 403",
          detail:
            "Cookie sesi dengan SameSite=Lax ditahan oleh browser pada POST lintas situs, dan Server Bank tetap menolak request karena header X-CSRF-Token tidak ada.",
          killChainPhase: 4,
          focusNodes: ["victim-browser", "web-server", "siem"],
          nodeStates: {
            "web-server": { badge: "403 TOLAK", tone: "defense" },
            siem: { badge: "CSRF BLOCKED", tone: "defense" },
          },
          facts: [
            { label: "Cookie Terkirim?", value: "Tidak (SameSite=Lax)" },
            { label: "X-CSRF-Token", value: "Tidak ada → 403" },
          ],
        },
      ],
      events: [
        {
          id: "csrf-def-1",
          stepIndex: 0,
          type: "packet",
          from: "victim-browser",
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /api/transfer (Tanpa Cookie & CSRF Token)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "192.0.2.15",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "Browser menahan cookie SameSite=Lax pada form lintas situs",
            sizeLabel: "290 B",
            status: "suspicious",
          },
        },
        {
          id: "csrf-def-2",
          stepIndex: 0,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert: CSRF_TOKEN_MISSING_ORIGIN_MISMATCH",
          row: {
            no: 2,
            timeSec: 0.024,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "Diblokir POST dari Origin evil-promo.example",
            sizeLabel: "224 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Middleware Anti-CSRF",
            action: "BLOCK",
            severity: "medium",
            ruleId: "AUTH-CSRF-001",
            ruleName: "Tolak Request Mutasi Tanpa Token CSRF Valid",
            matchedInput: "Origin: https://evil-promo.example | X-CSRF-Token: <kosong>",
            explanation:
              "Situs pihak ketiga tidak bisa membaca token CSRF atau menembus cookie SameSite=Lax sehingga transfer palsu gagal sebelum menyentuh basis data.",
          },
        },
        {
          id: "csrf-def-3",
          stepIndex: 0,
          type: "block",
          from: "web-server",
          to: "victim-browser",
          tone: "green",
          packetLabel: "403 Forbidden (Invalid CSRF)",
          row: {
            no: 3,
            timeSec: 0.042,
            source: "203.0.113.10",
            destination: "192.0.2.15",
            protocol: "HTTPS",
            info: "HTTP/1.1 403 Forbidden",
            sizeLabel: "148 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "Serangan CSRF Diblokir",
        subtitle: "Saldo korban tetap aman",
        summary:
          "Kombinasi SameSite cookie dan verifikasi Anti-CSRF token menjamin aksi sensitif hanya berasal dari halaman resmi aplikasi.",
        facts: [
          { label: "Kontrol 1", value: "SameSite=Lax / Strict" },
          { label: "Kontrol 2", value: "Synchronizer X-CSRF-Token" },
        ],
      },
    },
  },
};
