import type { ScenarioDefinition } from "@/types/scenario";

const SQLI_HEAD =
  "POST /login HTTP/1.1\nHost: portal.example.com\nContent-Type: application/x-www-form-urlencoded";
const SQLI_BODY = "username=admin' OR '1'='1' --&password=anything";
const SQLI_PAYLOAD = "admin' OR '1'='1' --";
const SQLI_IDX = SQLI_BODY.indexOf(SQLI_PAYLOAD);

export const sqliAuthBypassScenario: ScenarioDefinition = {
  id: "sqli-auth-bypass",
  name: "SQL Injection",
  subtitle: "Bypass login lewat penggabungan string",
  category: "web",
  severity: "critical",
  primaryPhase: 3,
  tags: ["OWASP A03", "CWE-89", "MITRE T1190"],
  overview: {
    fullName: "Bypass Autentikasi dengan SQL Injection",
    description:
      "Saat input pengguna digabungkan langsung ke dalam string query SQL tanpa parameter terikat, tanda kutip dan operator logika mengubah struktur sintaks query sehingga basis data meloloskan login tanpa memeriksa kata sandi.",
    facts: [
      { label: "Kategori", value: "Web / AppSec (OWASP A03)" },
      { label: "Kelemahan", value: "CWE-89 (SQL Injection)" },
      { label: "ATT&CK", value: "T1190 (Eksploitasi Aplikasi Publik)" },
      { label: "Target", value: "PostgreSQL / Query Autentikasi" },
      { label: "Mitigasi", value: "Parameterized Query ($1, $2)" },
    ],
  },
  legend: [
    { tone: "amber", label: "Input Tak Tepercaya" },
    { tone: "red", label: "SQL Termutasi / Eksploit" },
    { tone: "green", label: "Terparameterisasi / Diblokir" },
    { tone: "violet", label: "Telemetri WAF / DB" },
  ],
  mitigation: {
    title: "Ganti interpolasi string dengan parameterized queries",
    language: "sql",
    vulnerableSnippet: `-- Rentan: input mengubah struktur sintaks SQL
const sql = "SELECT id, role FROM users WHERE username = '" + user + "' AND pass = '" + pass + "'";`,
    secureSnippet: `-- Aman: database mengompilasi query sebelum mengikat nilai
const res = await db.query(
  "SELECT id, role FROM users WHERE username = $1 AND pass_hash = $2",
  [user, hashedPass]
);`,
    explanation:
      "Parameterized query mengirim struktur SQL dan nilai input secara terpisah, sehingga tanda kutip di dalam input diperlakukan murni sebagai teks data—bukan perintah SQL.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "internet", "web-server", "database"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "web-server": { name: "API Login", address: "203.0.113.10" },
        database: { name: "DB Pengguna", address: "10.0.20.30" },
      },
      latency: {
        "attacker-internet": 0.014,
        "internet-web-server": 0.016,
        "web-server-database": 0.003,
      },
      steps: [
        {
          index: 0,
          title: "Kirim Payload Tautologi",
          summary: "Sisipkan kutip dan OR '1'='1' pada username",
          detail:
            "Penyerang mengirim admin' OR '1'='1' -- pada formulir login untuk menutup literal string SQL dan mengomentari sisa pengecekan kata sandi.",
          killChainPhase: 3,
          focusNodes: ["attacker", "internet", "web-server"],
          nodeStates: {
            attacker: { badge: "SQLI", tone: "attacker" },
          },
          facts: [
            { label: "Vektor", value: "POST /login (username)" },
            { label: "Token Komentar", value: "-- memotong pengecekan password" },
          ],
        },
        {
          index: 1,
          title: "Query Gabungan Mengenai DB",
          summary: "Basis data mengevaluasi WHERE ... OR TRUE",
          detail:
            "API Login merangkai string query tidak aman dan mengirimkannya ke PostgreSQL. Karena '1'='1' selalu bernilai benar, klausa WHERE mengembalikan baris admin tanpa memeriksa password.",
          killChainPhase: 4,
          focusNodes: ["web-server", "database"],
          nodeStates: {
            "web-server": { badge: "SQL RENTAN", tone: "compromised" },
            database: { badge: "TERTEMBUS", tone: "compromised" },
          },
          facts: [
            { label: "SQL Dieksekusi", value: "WHERE username='admin' OR '1'='1' --" },
            { label: "Baris Cocok", value: "id=1, role=admin" },
          ],
        },
        {
          index: 2,
          title: "Cookie Sesi Admin Diterbitkan",
          summary: "Penyerang masuk tanpa kata sandi yang valid",
          detail:
            "API Login menganggap baris yang dikembalikan sebagai autentikasi sah dan mengirim Set-Cookie berisi token sesi administrator.",
          killChainPhase: 5,
          focusNodes: ["attacker", "internet", "web-server", "database"],
          nodeStates: {
            attacker: { badge: "SESI ADMIN", tone: "attacker" },
          },
          facts: [
            { label: "Dampak", value: "Bypass Autentikasi Penuh" },
            { label: "Hak Akses", value: "role=admin" },
          ],
        },
      ],
      events: [
        {
          id: "sqli-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /login (admin' OR '1'='1' --)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "POST /login username=admin' OR '1'='1' --",
            sizeLabel: "245 B",
            status: "suspicious",
          },
          inspector: {
            kind: "http",
            seenOn: "Tepi Publik → API Login",
            direction: "request",
            rawHead: SQLI_HEAD,
            rawBody: SQLI_BODY,
            highlights: [
              {
                start: SQLI_HEAD.length + 2 + SQLI_IDX,
                end: SQLI_HEAD.length + 2 + SQLI_IDX + SQLI_PAYLOAD.length,
                label: "Injeksi Tautologi SQL",
                tone: "danger",
                explanation:
                  "Tanda kutip menutup literal string; OR '1'='1' memaksa kondisi benar; '--' mengabaikan pengecekan AND password=...",
              },
            ],
            decodedSections: [
              {
                title: "Perubahan Struktur Query (AST)",
                entries: [
                  { key: "Seharusnya", value: "WHERE username = ? AND pass = ?", tone: "green" },
                  {
                    key: "Aktual",
                    value: "WHERE username = 'admin' OR '1'='1' --' AND pass = 'anything'",
                    tone: "red",
                  },
                ],
              },
            ],
          },
        },
        {
          id: "sqli-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "web-server",
          to: "database",
          tone: "red",
          packetLabel: "SELECT ... WHERE username='admin' OR '1'='1'",
          row: {
            no: 2,
            timeSec: 0.031,
            source: "203.0.113.10",
            destination: "10.0.20.30",
            protocol: "PGSQL",
            info: "Query: SELECT id, role FROM users WHERE username='admin' OR '1'='1' --",
            sizeLabel: "162 B",
            status: "exploit",
          },
        },
        {
          id: "sqli-atk-3",
          stepIndex: 1,
          type: "packet",
          from: "database",
          to: "web-server",
          tone: "red",
          packetLabel: "Baris: { id: 1, role: 'admin' }",
          quick: true,
          row: {
            no: 3,
            timeSec: 0.034,
            source: "10.0.20.30",
            destination: "203.0.113.10",
            protocol: "PGSQL",
            info: "DataRow: id=1, username=admin, role=admin",
            sizeLabel: "96 B",
            status: "exploit",
          },
        },
        {
          id: "sqli-atk-4",
          stepIndex: 2,
          type: "packet",
          from: "web-server",
          via: ["internet"],
          to: "attacker",
          tone: "red",
          packetLabel: "302 Found + Set-Cookie: session=admin",
          row: {
            no: 4,
            timeSec: 0.064,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 302 Found (Terautentikasi sebagai admin)",
            sizeLabel: "290 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Autentikasi Berhasil Ditembus",
        subtitle: "Data dan perintah tercampur dalam satu string SQL",
        summary:
          "Karena mesin SQL menafsirkan tanda kutip dari penyerang sebagai sintaks perintah, verifikasi kata sandi berhasil dilewati.",
        facts: [
          { label: "Akar Masalah", value: "Penggabungan string pada SQL" },
          { label: "Perbaikan Utama", value: "Prepared statements ($1, $2)" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "waf", "web-server", "database", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "API Login", address: "203.0.113.10" },
        database: { name: "DB Pengguna", address: "10.0.20.30" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.015,
        "waf-web-server": 0.004,
        "web-server-database": 0.003,
        "web-server-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "Parameterized Query Menetralkan Input",
          summary: "Input dikirim ke API sebagai parameter terikat $1",
          detail:
            "Kalaupun melewati filter tepi, API Login mengirim username sebagai parameter $1. PostgreSQL mencari secara harfiah pengguna bernama \"admin' OR '1'='1' --\".",
          killChainPhase: 4,
          focusNodes: ["web-server", "database"],
          nodeStates: {
            "web-server": { badge: "IKAT $1", tone: "defense" },
            database: { badge: "0 BARIS", tone: "defense" },
          },
          facts: [
            { label: "Protokol", value: "PGSQL Parse + Bind" },
            { label: "Baris Cocok", value: "0" },
          ],
        },
        {
          index: 1,
          title: "Login Ditolak & Percobaan Dicatat",
          summary: "Respons 401 dikembalikan; alert dikirim ke SIEM",
          detail:
            "Autentikasi gagal bersih dengan status 401 Unauthorized sementara telemetri mencatat pola SQL mencurigakan.",
          killChainPhase: 7,
          focusNodes: ["attacker", "waf", "web-server", "siem"],
          nodeStates: {
            attacker: { badge: "401 DITOLAK", tone: "neutral" },
            siem: { badge: "TERCATAT", tone: "defense" },
          },
          facts: [
            { label: "Respons", value: "401 Unauthorized" },
            { label: "Bisa Ditembus?", value: "Tidak" },
          ],
        },
      ],
      events: [
        {
          id: "sqli-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["waf"],
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /login (admin' OR '1'='1' --)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "POST /login username=admin' OR '1'='1' --",
            sizeLabel: "245 B",
            status: "suspicious",
          },
        },
        {
          id: "sqli-def-2",
          stepIndex: 0,
          type: "packet",
          from: "web-server",
          to: "database",
          tone: "green",
          packetLabel: "Bind $1 = string harfiah",
          row: {
            no: 2,
            timeSec: 0.022,
            source: "203.0.113.10",
            destination: "10.0.20.30",
            protocol: "PGSQL",
            info: "Parse: SELECT ... WHERE username = $1 | Bind $1 = \"admin' OR '1'='1' --\"",
            sizeLabel: "178 B",
            status: "normal",
          },
        },
        {
          id: "sqli-def-3",
          stepIndex: 1,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "Telemetri SIEM: SQLI_PATTERN_OBSERVED",
          row: {
            no: 3,
            timeSec: 0.027,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "Login gagal aman; signature tautologi SQL tercatat",
            sizeLabel: "210 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Prepared Statement + Telemetri Auth",
            action: "BLOCK",
            severity: "medium",
            ruleId: "AUTH-SQLI-PARAM",
            ruleName: "Parameterized Query Mencegah Injeksi Sintaks",
            matchedInput: "admin' OR '1'='1' --",
            explanation:
              "Protokol extended query PostgreSQL memisahkan fase Parse (struktur SQL) dari Bind (nilai parameter), sehingga manipulasi sintaks mustahil terjadi.",
          },
        },
        {
          id: "sqli-def-4",
          stepIndex: 1,
          type: "block",
          from: "web-server",
          via: ["waf"],
          to: "attacker",
          tone: "green",
          packetLabel: "401 Unauthorized",
          row: {
            no: 4,
            timeSec: 0.045,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 401 Unauthorized (Kredensial tidak valid)",
            sizeLabel: "148 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "Injeksi Berhasil Dinetralkan",
        subtitle: "Kode dan data tetap terpisah sepenuhnya",
        summary:
          "Prepared statements membuat SQL injection mustahil secara struktural meskipun input mengandung tanda kutip atau operator logika.",
        facts: [
          { label: "Mekanisme", value: "Extended Query Parse + Bind" },
          { label: "Hasil", value: "0 baris cocok, kembali 401" },
        ],
      },
    },
  },
};
