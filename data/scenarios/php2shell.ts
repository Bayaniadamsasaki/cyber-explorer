import type { ScenarioDefinition } from "@/types/scenario";
import { php2shellAttackBranch } from "./standalone/php2shell-attack";

export const php2shellScenario: ScenarioDefinition = {
  id: "php2shell",
  name: "PHP2Shell",
  subtitle: "Unggah file PHP berbahaya menjadi Web Shell",
  category: "web",
  severity: "critical",
  primaryPhase: 4,
  tags: ["OWASP A04", "CWE-434", "MITRE T1505.003"],
  overview: {
    fullName: "Unrestricted File Upload ke PHP Web Shell (PHP2Shell RCE)",
    description:
      "Ketika fitur unggah berkas hanya memeriksa header Content-Type dari klien tanpa memvalidasi ekstensi, magic bytes, dan mengizinkan eksekusi skrip di folder /uploads/, penyerang dapat mengunggah file .php berisi perintah shell untuk menjalankan Remote Code Execution (RCE) di server.",
    facts: [
      { label: "Kategori", value: "Web / AppSec (OWASP A04)" },
      { label: "Kelemahan", value: "CWE-434 (Unrestricted File Upload)" },
      { label: "ATT&CK", value: "T1505.003 (Web Shell)" },
      { label: "Ekstensi Risiko", value: ".php, .phtml, .php5, .phar" },
      { label: "Mitigasi", value: "Allowlist MIME + Non-Exec Storage" },
    ],
  },
  legend: [
    { tone: "amber", label: "Upload / Probe" },
    { tone: "red", label: "Web Shell / RCE" },
    { tone: "green", label: "Diblokir / Aman" },
    { tone: "violet", label: "Alert SIEM" },
  ],
  mitigation: {
    title: "Matikan eksekusi PHP di folder unggahan & simpan file di luar webroot",
    language: "nginx",
    vulnerableSnippet: `# Rentan: folder /uploads/ ikut diteruskan ke PHP-FPM
location ~ \\.php$ {
  include fastcgi_params;
  fastcgi_pass unix:/run/php/php-fpm.sock;
}`,
    secureSnippet: `# Aman: blokir total eksekusi skrip di direktori unggahan publik
location ~* ^/uploads/.*\\.(php|phtml|phar|cgi|pl)$ {
  return 403;
}
# + Validasi magic bytes (finfo), ganti nama UUID, & simpan di object storage`,
    explanation:
      "Mematikan handler PHP pada direktori /uploads/ mencegah skrip berjalan meskipun file berhasil masuk, sementara pengecekan magic bytes, allowlist ekstensi (.jpg/.png), dan penggantian nama ke UUID di luar webroot menutup celah upload RCE secara menyeluruh.",
  },
  branches: {
    attack: php2shellAttackBranch,
    defend: {
      nodes: ["attacker", "waf", "web-server", "siem"],
      nodeLabels: {
        attacker: { name: "Penyerang", address: "198.51.100.44" },
        waf: { name: "WAF & Upload Guard", address: "203.0.113.5" },
        "web-server": { name: "Portal Upload (Aman)", address: "203.0.113.10" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.016,
        "waf-web-server": 0.004,
        "waf-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "Penyerang Mengirim Upload shell.php",
          summary: "Payload web shell yang sama dikirim ke WAF & Upload Guard",
          detail:
            "Penyerang mengirim file multipart shell.php dengan Content-Type palsu image/jpeg melewati WAF tepi.",
          killChainPhase: 3,
          focusNodes: ["attacker", "waf"],
          nodeStates: {
            attacker: { badge: "UPLOAD .PHP", tone: "attacker" },
            waf: { badge: "INSPEKSI", tone: "defense" },
          },
          facts: [
            { label: "Lapisan 1", value: "WAF Deteksi Ekstensi & <?php" },
            { label: "Lapisan 2", value: "Cek Magic Bytes + Non-Exec" },
          ],
        },
        {
          index: 1,
          title: "WAF & Guard Memblokir Skrip PHP",
          summary: "Ekstensi .php dan signature <?php ditolak + dicatat ke SIEM",
          detail:
            "WAF mendeteksi ekstensi .php dan tag pembuka PHP pada isi file yang diklaim sebagai JPEG, memblokir unggahan sebelum menyentuh disk, serta mengirim alert ke SIEM.",
          killChainPhase: 4,
          focusNodes: ["waf", "siem", "web-server"],
          nodeStates: {
            waf: { badge: "BLOKIR", tone: "defense" },
            "web-server": { badge: "NON-EXEC", tone: "defense" },
            siem: { badge: "PERINGATAN", tone: "defense" },
          },
          facts: [
            { label: "Status HTTP", value: "403 Forbidden" },
            { label: "Policy Folder", value: "Eksekusi PHP dimatikan di /uploads/" },
          ],
        },
        {
          index: 2,
          title: "Upload Ditolak & Server Terlindungi",
          summary: "Tidak ada file berbahaya yang tersimpan atau dieksekusi",
          detail:
            "Penyerang menerima 403 Forbidden. Bahkan seandainya file gambar poliglot berhasil diunggah, folder penyimpanan menonaktifkan PHP-FPM dan menamai ulang file dengan UUID.",
          killChainPhase: 7,
          focusNodes: ["attacker", "waf", "web-server"],
          nodeStates: {
            attacker: { badge: "403 DIBLOKIR", tone: "neutral" },
            "web-server": { badge: "AMAN", tone: "defense" },
          },
          facts: [
            { label: "File Tersimpan", value: "0 byte (Ditolak)" },
            { label: "Risiko RCE", value: "Nol (Handler PHP Nonaktif)" },
          ],
        },
      ],
      events: [
        {
          id: "php2shell-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          to: "waf",
          tone: "amber",
          packetLabel: "POST /upload.php (shell.php)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.5",
            protocol: "HTTPS",
            info: 'POST /upload.php multipart filename="shell.php"',
            sizeLabel: "412 B",
            status: "suspicious",
          },
        },
        {
          id: "php2shell-def-2",
          stepIndex: 1,
          type: "alert",
          from: "waf",
          to: "siem",
          tone: "violet",
          packetLabel: "Alert SIEM: PHP_WEBSHELL_UPLOAD_BLOCKED",
          row: {
            no: 2,
            timeSec: 0.02,
            source: "203.0.113.5",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "DIBLOKIR upload web shell PHP (CWE-434) dari 198.51.100.44",
            sizeLabel: "268 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "WAF + Upload File Guard",
            action: "BLOCK",
            severity: "critical",
            ruleId: "APPSEC-UPLOAD-434",
            ruleName: "Blokir Unggahan Ekstensi & Payload PHP Web Shell",
            matchedInput: 'filename="shell.php" | <?php echo shell_exec($_GET["cmd"]); ?>',
            explanation:
              "Upload Guard memverifikasi ekstensi terhadap allowlist (.jpg, .png, .webp) dan memeriksa magic bytes gambar (FF D8 FF). Ketidakcocokan MIME dan tag <?php memicu pemblokiran instan.",
            mitigationHint:
              "Simpan unggahan di luar webroot / S3 privat, ganti nama ke UUID, dan nonaktifkan PHP-FPM di folder /uploads/.",
          },
        },
        {
          id: "php2shell-def-3",
          stepIndex: 2,
          type: "block",
          from: "waf",
          to: "attacker",
          tone: "green",
          packetLabel: "403 Forbidden (Tipe file dilarang)",
          row: {
            no: 3,
            timeSec: 0.035,
            source: "203.0.113.5",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 403 Forbidden (Ekstensi & isi file tidak sah)",
            sizeLabel: "188 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "PHP2Shell Berhasil Dicegah",
        subtitle: "Validasi magic bytes + folder non-executable menutup celah RCE",
        summary:
          "Dengan menolak ekstensi skrip, memeriksa signature biner file (magic bytes), dan mematikan eksekusi PHP di direktori unggahan, skrip Web Shell tidak pernah bisa tersimpan maupun dijalankan.",
        facts: [
          { label: "Validasi Input", value: "Allowlist Ekstensi + Magic Bytes" },
          { label: "Hardening Server", value: "Non-Exec /uploads/ + UUID Rename" },
        ],
      },
    },
  },
};
