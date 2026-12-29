import type { ScenarioBranch } from "@/types/scenario";

const SSRF_RAW_HEAD =
  "POST /api/fetch-preview HTTP/1.1\nHost: app.example.com\nContent-Type: application/json\nUser-Agent: Mozilla/5.0\nContent-Length: 58";
const SSRF_RAW_BODY = '{"url":"http://169.254.169.254/latest/meta-data/iam/"}';
const SSRF_TARGET_TOKEN = "http://169.254.169.254/latest/meta-data/iam/";
const SSRF_START = SSRF_RAW_BODY.indexOf(SSRF_TARGET_TOKEN);

export const ssrfImdsAttackBranch: ScenarioBranch = {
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
        no: 1, timeSec: 0.0, source: "198.51.100.44", destination: "203.0.113.10", protocol: "HTTPS",
        info: 'POST /api/fetch-preview {"url":"https://example.com"}',
        sizeLabel: "312 B", status: "normal",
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
        no: 2, timeSec: 0.042, source: "198.51.100.44", destination: "203.0.113.10", protocol: "HTTPS",
        info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
        sizeLabel: "338 B", status: "suspicious",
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
        no: 3, timeSec: 0.046, source: "203.0.113.10", destination: "169.254.169.254", protocol: "HTTP",
        info: "GET /latest/meta-data/iam/security-credentials/prod-role",
        sizeLabel: "184 B", status: "exploit",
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
        no: 4, timeSec: 0.048, source: "169.254.169.254", destination: "203.0.113.10", protocol: "HTTP",
        info: "200 OK { AccessKeyId, SecretAccessKey, Token }",
        sizeLabel: "1.4 KB", status: "exploit",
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
        no: 5, timeSec: 0.088, source: "203.0.113.10", destination: "198.51.100.44", protocol: "HTTPS",
        info: "200 OK body pratinjau berisi kredensial IAM sementara",
        sizeLabel: "1.6 KB", status: "exploit",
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
};
