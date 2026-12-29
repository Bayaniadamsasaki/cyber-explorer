import type { ScenarioDefinition } from "@/types/scenario";

export const c2LateralMovementScenario: ScenarioDefinition = {
  id: "c2-lateral-movement",
  name: "Beacon C2 & Lateral",
  subtitle: "Deteksi SOC & isolasi Zero Trust",
  category: "defense",
  severity: "critical",
  primaryPhase: 6,
  tags: ["MITRE T1071", "MITRE T1021", "Zero Trust"],
  overview: {
    fullName: "Beaconing Command & Control serta Pergerakan Lateral ke AD",
    description:
      "Setelah workstation terinfeksi malware, agen mengirim sinyal beacon berkala ke server C2 eksternal lalu mencoba bergerak secara lateral ke Domain Controller. Simulasi ini menunjukkan perbedaan jaringan datar vs segmentasi Zero Trust + EDR.",
    facts: [
      { label: "Kategori", value: "Pertahanan / Blue Team SOC" },
      { label: "ATT&CK", value: "T1071 (C2) + T1021 (Lateral Movement)" },
      { label: "Target Akhir", value: "Domain Controller (AD)" },
      { label: "Mitigasi", value: "EDR Isolate + Egress Filtering + ZTNA" },
    ],
  },
  legend: [
    { tone: "amber", label: "C2 Beacon Keluar" },
    { tone: "red", label: "Gerak Lateral SMB/LDAP" },
    { tone: "green", label: "Isolasi Host & ZTNA" },
    { tone: "violet", label: "Korelasi EDR / SIEM" },
  ],
  mitigation: {
    title: "Terapkan mikrosegmentasi Zero Trust + isolasi otomatis EDR",
    language: "yaml",
    vulnerableSnippet: `# Jaringan datar: workstation bebas menghubungi port 445/389 ke DC & egress bebas
allow: workstation -> any:any`,
    secureSnippet: `# Zero Trust + EDR: blokir SMB antar-endpoint, izinkan egress via proxy terverifikasi
policy:
  workstation_egress: allowlist_proxy_only
  lateral_smb_445: deny
  edr_auto_contain_on: "C2_BEACON_PERIODIC"`,
    explanation:
      "Membatasi akses lateral (port 445/3389) dari workstation dan mengaktifkan karantina otomatis EDR saat pola beacon C2 terdeteksi memutus rantai serangan sebelum Domain Controller jatuh.",
  },
  branches: {
    attack: {
      nodes: ["victim-browser", "router", "internet", "c2-server", "domain-controller"],
      nodePositions: {
        "victim-browser": { x: 160, y: 350 },
        router: { x: 420, y: 210 },
        internet: { x: 680, y: 150 },
        "c2-server": { x: 940, y: 210 },
        "domain-controller": { x: 720, y: 470 },
      },
      nodeLabels: {
        "victim-browser": { name: "Endpoint Terinfeksi", address: "192.0.2.15" },
        router: { name: "Router Tepi", address: "192.0.2.1" },
        internet: { name: "Internet", address: "Jalur Publik" },
        "c2-server": { name: "Server C2", address: "198.51.100.99" },
        "domain-controller": { name: "Domain Controller", address: "10.0.0.10" },
      },
      latency: {
        "victim-browser-router": 0.002,
        "router-internet": 0.015,
        "internet-c2-server": 0.02,
        "victim-browser-domain-controller": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "Malware Mengirim Beacon ke C2",
          summary: "Koneksi HTTPS berkala keluar ke Server C2",
          detail:
            "Endpoint terinfeksi menghubungi server Command & Control eksternal untuk mengunduh instruksi dan alat pencuri kredensial.",
          killChainPhase: 6,
          focusNodes: ["victim-browser", "router", "internet", "c2-server"],
          nodeStates: {
            "victim-browser": { badge: "BEACON", tone: "compromised" },
            "c2-server": { badge: "PERINTAH", tone: "attacker" },
          },
          facts: [
            { label: "Interval", value: "Setiap 30 detik (jitter 10%)" },
            { label: "Egress Filter", value: "Tidak dibatasi" },
          ],
        },
        {
          index: 1,
          title: "Pergerakan Lateral ke Domain Controller",
          summary: "Penyerang memanfaatkan kredensial lokal via SMB",
          detail:
            "Dengan jaringan datar tanpa mikrosegmentasi, penyerang menyebarkan eksekusi jarak jauh via SMB (445) menuju Domain Controller untuk mengambil kendali seluruh domain.",
          killChainPhase: 7,
          focusNodes: ["victim-browser", "domain-controller"],
          nodeStates: {
            "domain-controller": { badge: "TERKOMPROMI", tone: "compromised" },
          },
          facts: [
            { label: "Protokol", value: "SMB / Kerberos (445)" },
            { label: "Dampak", value: "Domain Admin Takeover" },
          ],
        },
      ],
      events: [
        {
          id: "c2-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "victim-browser",
          via: ["router", "internet"],
          to: "c2-server",
          tone: "amber",
          packetLabel: "HTTPS Beacon → 198.51.100.99",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "192.0.2.15",
            destination: "198.51.100.99",
            protocol: "HTTPS",
            info: "C2 Check-in periodik dari endpoint terinfeksi",
            sizeLabel: "280 B",
            status: "suspicious",
          },
        },
        {
          id: "c2-atk-2",
          stepIndex: 0,
          type: "packet",
          from: "c2-server",
          via: ["internet", "router"],
          to: "victim-browser",
          tone: "amber",
          packetLabel: "Task: Dump LSASS & Lateral SMB",
          quick: true,
          row: {
            no: 2,
            timeSec: 0.045,
            source: "198.51.100.99",
            destination: "192.0.2.15",
            protocol: "HTTPS",
            info: "C2 mengirim perintah pergerakan lateral",
            sizeLabel: "1.1 KB",
            status: "exploit",
          },
        },
        {
          id: "c2-atk-3",
          stepIndex: 1,
          type: "packet",
          from: "victim-browser",
          to: "domain-controller",
          tone: "red",
          packetLabel: "SMB Lateral Execution → 10.0.0.10:445",
          row: {
            no: 3,
            timeSec: 0.12,
            source: "192.0.2.15",
            destination: "10.0.0.10",
            protocol: "SMB2",
            info: "Autentikasi lateral & eksekusi service di Domain Controller",
            sizeLabel: "640 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Domain Controller Berhasil Dikuasai",
        subtitle: "Egress bebas & jaringan datar mempercepat eskalasi",
        summary:
          "Tanpa pemantauan beacon keluar dan pembatasan SMB internal, satu endpoint terinfeksi dapat menjatuhkan seluruh Active Directory.",
        facts: [
          { label: "Akar Masalah", value: "Flat LAN + tanpa EDR containment" },
          { label: "Perbaikan", value: "Zero Trust + Egress Proxy" },
        ],
      },
    },
    defend: {
      nodes: ["victim-browser", "router", "siem", "domain-controller"],
      nodePositions: {
        "victim-browser": { x: 160, y: 350 },
        router: { x: 450, y: 200 },
        siem: { x: 760, y: 200 },
        "domain-controller": { x: 640, y: 460 },
      },
      nodeLabels: {
        "victim-browser": { name: "Endpoint (Diisolasi)", address: "192.0.2.15" },
        router: { name: "ZTNA / Firewall", address: "192.0.2.1" },
        siem: { name: "EDR + SIEM SOC", address: "10.0.99.50" },
        "domain-controller": { name: "Domain Controller", address: "10.0.0.10" },
      },
      latency: {
        "victim-browser-router": 0.002,
        "router-siem": 0.003,
        "victim-browser-domain-controller": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "SIEM Mendeteksi Pola Beacon & Isolasi Host",
          summary: "Firewall memutus egress C2 dan memblokir SMB lateral",
          detail:
            "EDR dan Firewall ZTNA mendeteksi pola beacon C2 yang tidak terdaftar, langsung mengarantina endpoint secara otomatis serta memblokir seluruh trafik SMB ke Domain Controller.",
          killChainPhase: 6,
          focusNodes: ["victim-browser", "router", "siem", "domain-controller"],
          nodeStates: {
            "victim-browser": { badge: "KARANTINA EDR", tone: "defense" },
            router: { badge: "DENY 445", tone: "defense" },
            siem: { badge: "CONTAINED", tone: "defense" },
            "domain-controller": { badge: "TERLINDUNGI", tone: "defense" },
          },
          facts: [
            { label: "Respon Otomatis", value: "Host Isolation < 2 detik" },
            { label: "Status AD", value: "Aman (0 sesi lateral)" },
          ],
        },
      ],
      events: [
        {
          id: "c2-def-1",
          stepIndex: 0,
          type: "block",
          from: "victim-browser",
          to: "router",
          tone: "green",
          packetLabel: "Egress C2 Diblokir Egress Policy",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "192.0.2.15",
            destination: "198.51.100.99",
            protocol: "HTTPS",
            info: "Koneksi ke IP C2 tak dikenal diputus oleh Firewall ZTNA",
            sizeLabel: "64 B",
            status: "blocked",
          },
        },
        {
          id: "c2-def-2",
          stepIndex: 0,
          type: "alert",
          from: "router",
          to: "siem",
          tone: "violet",
          packetLabel: "EDR Auto-Contain: Host 192.0.2.15 Diisolasi",
          row: {
            no: 2,
            timeSec: 0.005,
            source: "192.0.2.1",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "EDR mengarantina endpoint & memblokir SMB port 445 ke AD",
            sizeLabel: "256 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "EDR + ZTNA Micro-Segmentation",
            action: "BLOCK",
            severity: "critical",
            ruleId: "SOC-EDR-C2-CONTAIN",
            ruleName: "Isolasi Host Otomatis pada Deteksi C2 & Blokir SMB Lateral",
            matchedInput: "Periodic HTTPS Beacon → 198.51.100.99 + SMB 445 Probe",
            explanation:
              "Kebijakan Zero Trust membatasi komunikasi east-west antar workstation dan server inti, sementara EDR memutus jaringan host terinfeksi sebelum eskalasi.",
          },
        },
      ],
      outro: {
        title: "Serangan Terhenti Sebelum Gerak Lateral",
        subtitle: "Zero Trust & EDR Containment melindungi Domain Controller",
        summary:
          "Kombinasi egress allowlist, blokir SMB east-west, dan karantina EDR otomatis membatasi insiden hanya pada satu perangkat.",
        facts: [
          { label: "Kontrol", value: "EDR Isolation + ZTNA" },
          { label: "Dampak Bisnis", value: "Domain Controller Aman" },
        ],
      },
    },
  },
};
