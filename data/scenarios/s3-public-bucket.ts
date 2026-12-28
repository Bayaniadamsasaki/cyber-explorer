import type { ScenarioDefinition } from "@/types/scenario";

const S3_HEAD =
  "GET /?list-type=2 HTTP/1.1\nHost: prod-backups.storage.example\nUser-Agent: aws-cli/2.15";
const S3_HOST = "Host: prod-backups.storage.example";

export const s3PublicBucketScenario: ScenarioDefinition = {
  id: "s3-public-bucket",
  name: "Bucket Cloud Publik",
  subtitle: "Kebocoran arsip akibat ACL/Policy terbuka",
  category: "cloud",
  severity: "critical",
  primaryPhase: 7,
  tags: ["OWASP A01", "CWE-732", "MITRE T1530"],
  overview: {
    fullName: "Mis-konfigurasi Object Storage Publik & Kebocoran Data",
    description:
      "Ketika bucket object storage diberi izin baca publik (Principal: '*') tanpa Block Public Access, siapa saja di internet dapat melakukan listing isi bucket dan mengunduh backup basis data atau dokumen sensitif secara anonim.",
    facts: [
      { label: "Kategori", value: "Cloud / Infra (OWASP A01)" },
      { label: "Kelemahan", value: "CWE-732 (Izin Akses Terlalu Longgar)" },
      { label: "ATT&CK", value: "T1530 (Data from Cloud Storage)" },
      { label: "Mitigasi", value: "Block Public Access + Enkripsi KMS" },
    ],
  },
  legend: [
    { tone: "amber", label: "Listing Anonim" },
    { tone: "red", label: "Unduh Backup Sensitif" },
    { tone: "green", label: "Ditolak 403 AccessDenied" },
    { tone: "violet", label: "Alert CloudTrail" },
  ],
  mitigation: {
    title: "Aktifkan Block Public Access + batasi IAM Principal & wajibkan KMS",
    language: "json",
    vulnerableSnippet: `{
  "Effect": "Allow",
  "Principal": "*",
  "Action": ["s3:GetObject", "s3:ListBucket"],
  "Resource": ["arn:aws:s3:::prod-backups/*"]
}`,
    secureSnippet: `{
  "BlockPublicAcls": true,
  "IgnorePublicAcls": true,
  "BlockPublicPolicy": true,
  "RestrictPublicBuckets": true
}`,
    explanation:
      "Mengaktifkan S3 Block Public Access di level akun/bucket menimpa policy publik yang tidak sengaja terpasang, sementara enkripsi KMS membatasi dekripsi hanya untuk role berizin.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "internet", "app-server"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "app-server": { name: "Object Storage", address: "prod-backups" },
      },
      latency: {
        "attacker-internet": 0.015,
        "internet-app-server": 0.02,
      },
      steps: [
        {
          index: 0,
          title: "Enumerasi & Listing Bucket Publik",
          summary: "Penyerang menemukan bucket dapat di-list tanpa login",
          detail:
            "Penyerang memindai subdomain/nama bucket umum dan mengirim GET /?list-type=2 secara anonim. Storage mengembalikan daftar XML semua file backup.",
          killChainPhase: 1,
          focusNodes: ["attacker", "internet", "app-server"],
          nodeStates: {
            attacker: { badge: "ENUMERASI", tone: "attacker" },
            "app-server": { badge: "PUBLIC ACL", tone: "target" },
          },
          facts: [
            { label: "Autentikasi", value: "Tidak ada (Anonim)" },
            { label: "Temuan", value: "db-dump-2026.sql.gz" },
          ],
        },
        {
          index: 1,
          title: "Unduh Massal Arsip Basis Data",
          summary: "Backup terunduh langsung tanpa kredensial IAM",
          detail:
            "Karena Principal='*' mengizinkan GetObject, seluruh backup produksi terunduh oleh penyerang melalui internet publik.",
          killChainPhase: 7,
          focusNodes: ["attacker", "internet", "app-server"],
          nodeStates: {
            "app-server": { badge: "DATA BOCOR", tone: "compromised" },
            attacker: { badge: "EXFIL SELESAI", tone: "attacker" },
          },
          facts: [
            { label: "Dampak", value: "Kebocoran Data Pelanggan" },
            { label: "Ukuran", value: "420 MB arsip SQL" },
          ],
        },
      ],
      events: [
        {
          id: "s3-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "app-server",
          tone: "amber",
          packetLabel: "GET /?list-type=2 (Anonim)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "prod-backups",
            protocol: "HTTPS",
            info: "ListObjectsV2 anonim pada bucket prod-backups",
            sizeLabel: "198 B",
            status: "suspicious",
          },
          inspector: {
            kind: "http",
            seenOn: "Internet → Object Storage",
            direction: "request",
            rawHead: S3_HEAD,
            highlights: [
              {
                start: S3_HEAD.indexOf(S3_HOST),
                end: S3_HEAD.indexOf(S3_HOST) + S3_HOST.length,
                label: "Bucket Terbuka ke Publik",
                tone: "danger",
                explanation:
                  "Tidak ada header Authorization/Signature v4, namun bucket tetap mengizinkan pembacaan daftar file.",
              },
            ],
          },
        },
        {
          id: "s3-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "app-server",
          via: ["internet"],
          to: "attacker",
          tone: "red",
          packetLabel: "200 OK (db-dump-2026.sql.gz · 420 MB)",
          row: {
            no: 2,
            timeSec: 0.06,
            source: "prod-backups",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "GET /db-dump-2026.sql.gz berhasil tanpa kredensial",
            sizeLabel: "420 MB",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Kebocoran Data Cloud Terjadi",
        subtitle: "Kebijakan Principal: '*' membuka arsip privat",
        summary:
          "Kesalahan konfigurasi akses publik adalah salah satu penyebab kebocoran data cloud paling sering dan paling mudah dicegah.",
        facts: [
          { label: "Akar Masalah", value: "Bucket Policy Principal: '*'" },
          { label: "Perbaikan", value: "Block Public Access + KMS" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "internet", "app-server", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "app-server": { name: "Private Storage", address: "prod-backups" },
        siem: { name: "CloudTrail / SIEM", address: "10.0.99.50" },
      },
      latency: {
        "attacker-internet": 0.015,
        "internet-app-server": 0.02,
        "app-server-siem": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "Block Public Access Menolak Anonim",
          summary: "Request tanpa IAM SigV4 langsung diblokir 403",
          detail:
            "Kebijakan Block Public Access menolak semua akses anonim dan CloudTrail mencatat percobaan akses tak berizin ke SIEM.",
          killChainPhase: 7,
          focusNodes: ["attacker", "internet", "app-server", "siem"],
          nodeStates: {
            "app-server": { badge: "PRIVATE ONLY", tone: "defense" },
            siem: { badge: "CLOUDTRAIL", tone: "defense" },
          },
          facts: [
            { label: "Status", value: "403 AccessDenied" },
            { label: "Enkripsi", value: "SSE-KMS Aktif" },
          ],
        },
      ],
      events: [
        {
          id: "s3-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          via: ["internet"],
          to: "app-server",
          tone: "amber",
          packetLabel: "GET /?list-type=2 (Anonim)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "prod-backups",
            protocol: "HTTPS",
            info: "Permintaan anonim menuju bucket terproteksi",
            sizeLabel: "198 B",
            status: "suspicious",
          },
        },
        {
          id: "s3-def-2",
          stepIndex: 0,
          type: "alert",
          from: "app-server",
          to: "siem",
          tone: "violet",
          packetLabel: "CloudTrail: AccessDenied Logged",
          row: {
            no: 2,
            timeSec: 0.036,
            source: "prod-backups",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "CloudTrail mencatat ListObjectsV2 anonim ditolak 403",
            sizeLabel: "240 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Cloud Storage IAM + CloudTrail",
            action: "BLOCK",
            severity: "high",
            ruleId: "CLOUD-S3-BPA-01",
            ruleName: "Block Public Access & Require SigV4 Auth",
            matchedInput: "Anonymous GetObject/ListBucket on prod-backups",
            explanation:
              "Pengaturan BlockPublicPolicy mencegah bucket terekspos ke publik dan mewajibkan tanda tangan IAM SigV4.",
          },
        },
        {
          id: "s3-def-3",
          stepIndex: 0,
          type: "block",
          from: "app-server",
          via: ["internet"],
          to: "attacker",
          tone: "green",
          packetLabel: "403 AccessDenied",
          row: {
            no: 3,
            timeSec: 0.055,
            source: "prod-backups",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 403 AccessDenied",
            sizeLabel: "172 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "Storage Cloud Aman Terisolasi",
        subtitle: "Akses publik diblokir di level akun",
        summary:
          "Block Public Access bersama audit CloudTrail memastikan arsip sensitif tidak pernah dapat diakses secara anonim.",
        facts: [
          { label: "Kontrol", value: "Block Public Access + IAM" },
          { label: "Kebocoran", value: "0 byte" },
        ],
      },
    },
  },
};
