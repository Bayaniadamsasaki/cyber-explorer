import type { CompactEnTranslation } from "../types";

export const NETWORK_PACK_EN_1: Record<string, CompactEnTranslation> = {
  "tcp-syn-scan": {
    subtitle: "Open port mapping (half-open)",
    fullName: "Stealth TCP SYN Port Scanning & IDS Detection",
    description:
      "An attacker sends SYN packets across thousands of ports to map active services from SYN-ACK (open) or RST (closed) replies, then tears down the handshake with RST so connections are never fully logged by applications.",
    targetLabel: "Public Perimeter Server",
    mitigationSummary: "Default-Deny Firewall + Port Scan IDS",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Path" },
      "web-server": { name: "Target Host" },
    },
    attackFlow: {
      step1Title: "Send SYN Probes to Ports 22, 80, 443, 3306",
      step1Summary: "Fast half-open scan without completing the ACK handshake",
      step1Detail:
        "The scanner dispatches SYN packets sequentially across common service ports.",
      step1Badge: "SYN SCAN",
      step2Title: "Open Service Map Discovered",
      step2Summary: "Ports 22 & 3306 respond with SYN-ACK",
      step2Detail:
        "The attacker confirms SSH and MySQL are reachable from the internet.",
      step2Badge: "PORT MAP",
      packet1Label: "TCP [SYN] → Ports 22, 80, 3306, 6379",
      packet1Info: "Half-open SYN probes across target ports",
      packet1Size: "54 B",
      packet2Label: "SYN-ACK (22, 80, 3306 Open) → RST",
      packet2Info: "Open ports reply with SYN-ACK before the scanner sends RST",
      packet2Size: "54 B",
      outroTitle: "Attack Surface Mapped",
      outroSubtitle: "Internal ports exposed to the public internet",
      outroSummary:
        "Enforce a default-deny firewall policy to close every port except 80/443.",
    },
    defendFlow: {
      stepTitle: "Default-Deny Firewall & Scanner Block",
      stepSummary: "Non-public ports are silently dropped & scanner IP is banned",
      stepDetail:
        "The firewall drops traffic to non-web ports while the IDS triggers a port-scan threshold rule.",
      guardBadge: "DROP + IDS",
      sensor: "Suricata IDS + Firewall",
      ruleName: "Detect & Block Horizontal/Vertical Port Scan",
      matchedInput: "25+ port SYNs in < 2s from 198.51.100.44",
      explanation:
        "Silently dropping packets without sending RST forces the scanner to time out while the IPS blocks the source IP.",
      mitigationHint:
        "Bind databases and SSH strictly to VPN or private subnet interfaces.",
      blockPacketLabel: "SILENT DROP + IP Blocked by IPS",
      blockInfo: "Closed ports stay silent; scanner IP is blacklisted",
      outroTitle: "Port Scanning Mitigated",
      outroSubtitle: "Attack surface remains minimal",
      outroSummary:
        "Strict firewall rules and IPS throttling disrupt attacker reconnaissance.",
    },
    mitigation: {
      title: "Enforce default-deny firewall rules for non-public ports",
      vulnerableSnippet: `# Exposed to public: 22, 80, 443, 3306, 6379`,
      secureSnippet: `# Only allow public HTTPS; restrict admin/DB ports to VPN/private subnets
ufw default deny incoming
ufw allow 443/tcp`,
      explanation:
        "Closing management and database ports from the internet prevents direct exploitation.",
    },
  },

  "bgp-hijack": {
    subtitle: "Rogue AS route announcement (more-specific prefix)",
    fullName: "BGP Prefix Hijacking & RPKI Validation",
    description:
      "A malicious or misconfigured Autonomous System (AS) announces a more-specific /24 prefix belonging to another organization. Internet BGP routers trust the announcement and divert global traffic.",
    targetLabel: "BGP Backbone Router",
    mitigationSummary: "RPKI Route Origin Validation (ROV)",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "BGP Transit" },
      router: { name: "Victim Router" },
    },
    attackFlow: {
      step1Title: "Announce Rogue /24 Prefix to Transit",
      step1Summary: "AS 64599 claims 203.0.113.0/24",
      step1Detail:
        "Because BGP relies on inter-peer trust without cryptographic validation, a /24 announcement overrides a legitimate /22.",
      step1Badge: "BGP ANNOUNCE",
      step2Title: "Global Traffic Diverted",
      step2Summary: "Longest-prefix match selects the attacker path",
      step2Detail:
        "Backbone routers forward packets destined for 203.0.113.10 into the attacker's AS.",
      step2Badge: "ROUTE HIJACK",
      packet1Label: "BGP UPDATE: 203.0.113.0/24 via AS 64599",
      packet1Info: "More-specific prefix announcement without a valid ROA",
      packet1Size: "128 B",
      packet2Label: "Victim Traffic Flows Through Attacker AS",
      packet2Info: "Routers update their FIB to point toward the rogue path",
      packet2Size: "1.4 KB",
      outroTitle: "BGP Route Successfully Hijacked",
      outroSubtitle: "Longest-prefix match outranks the legitimate route",
      outroSummary:
        "Publish RPKI ROAs for your prefixes and enable RPKI ROV drop-invalid filtering on BGP routers.",
    },
    defendFlow: {
      stepTitle: "RPKI ROV Rejects Invalid Origin",
      stepSummary: "Router verifies the originating AS against the ROA",
      stepDetail:
        "The BGP router checks its RPKI cache; since AS 64599 is not an authorized origin in the ROA, the route is marked Invalid and dropped.",
      guardBadge: "RPKI ROV",
      sensor: "BGP RPKI Validator",
      ruleName: "Drop BGP Prefix Announcements with RPKI Invalid Status",
      matchedInput: "Prefix 203.0.113.0/24 by AS 64599 (ROA: AS 64511)",
      explanation:
        "RPKI Route Origin Validation cryptographically proves which AS is authorized to originate an IP prefix.",
      mitigationHint:
        "Also enforce IRR prefix filters (PeeringDB/RADB) on BGP peering sessions.",
      blockPacketLabel: "BGP UPDATE Rejected (RPKI Invalid)",
      blockInfo: "Legitimate route remains intact in the routing table",
      outroTitle: "BGP Hijack Blocked by RPKI",
      outroSubtitle: "Rogue route dropped before entering the FIB",
      outroSummary:
        "RPKI ROV safeguards internet routing integrity across Autonomous Systems.",
    },
    mitigation: {
      title: "Enforce RPKI Route Origin Validation (drop-invalid) on BGP routers",
      vulnerableSnippet: `# Router accepts all BGP UPDATEs without RPKI validation`,
      secureSnippet: `route-map RPKI-FILTER deny 10
 match rpki invalid
route-map RPKI-FILTER permit 20
 match rpki valid`,
      explanation:
        "Routes with an invalid RPKI signature are immediately discarded from the BGP RIB.",
    },
  },

  "dhcp-starvation": {
    subtitle: "Exhaust IP pool & deploy a Rogue DHCP server",
    fullName: "DHCP Starvation & Rogue DHCP Server Spoofing",
    description:
      "An attacker floods thousands of DHCP DISCOVER packets with spoofed MAC addresses until the IP pool is exhausted, then starts a Rogue DHCP server to hand out a malicious gateway and DNS to new clients.",
    targetLabel: "LAN Segment & DHCP Server",
    mitigationSummary: "DHCP Snooping + Port Security",
    nodeNames: {
      router: { name: "LAN Switch" },
      dns: { name: "Legitimate DHCP Server" },
    },
    attackFlow: {
      step1Title: "Exhaust IP Pool with Random MACs",
      step1Summary: "Thousands of DHCP DISCOVERs lease every available IP",
      step1Detail:
        "The legitimate DHCP server runs out of free addresses and can no longer serve new clients.",
      step1Badge: "POOL EXHAUSTED",
      step2Title: "Rogue DHCP Assigns Spoofed Gateway",
      step2Summary: "New clients use the attacker as their router & DNS",
      step2Detail:
        "The attacker replies faster with a DHCP OFFER pointing to its own gateway IP.",
      step2Badge: "ROGUE OFFER",
      packet1Label: "DHCP DISCOVER × 250 (Random Chaddr)",
      packet1Info: "Drains available IP leases on the DHCP server",
      packet1Size: "342 B",
      packet2Label: "Rogue DHCP OFFER (GW: Attacker)",
      packet2Info: "Client accepts forged gateway and DNS settings",
      packet2Size: "342 B",
      outroTitle: "Rogue DHCP Takeover Complete",
      outroSubtitle: "New clients are routed through the attacker gateway",
      outroSummary:
        "Enable DHCP Snooping on access switches and cap MAC addresses per port with Port Security.",
    },
    defendFlow: {
      stepTitle: "DHCP Snooping & Access Port Rate Limiting",
      stepSummary: "DHCP OFFERs from untrusted ports are dropped",
      stepDetail:
        "The switch only permits DHCP OFFER/ACK messages from trusted uplink ports and limits MAC addresses per access port.",
      guardBadge: "SNOOPING",
      sensor: "Switch DHCP Snooping",
      ruleName: "Block Rogue DHCP Servers & Rate-Limit DHCP",
      matchedInput: "DHCP OFFER on untrusted access port Gi0/5",
      explanation:
        "Client access ports should only transmit DISCOVER/REQUEST messages, never OFFER/ACK.",
      mitigationHint:
        "Pair DHCP Snooping with Port Security (max 2 MACs per port).",
      blockPacketLabel: "Rogue DHCP OFFER Dropped by Switch",
      blockInfo: "Switch rejects DHCP server traffic on untrusted ports",
      outroTitle: "DHCP Starvation & Rogue Server Stopped",
      outroSubtitle: "Only the authorized DHCP server can assign IPs",
      outroSummary:
        "DHCP Snooping and Port Security protect LAN network configuration integrity.",
    },
    mitigation: {
      title: "Enable DHCP Snooping & Port Security on access switches",
      vulnerableSnippet: `# Without DHCP Snooping: any port can act as a DHCP server`,
      secureSnippet: `ip dhcp snooping
ip dhcp snooping vlan 10
interface Gi0/1
 ip dhcp snooping limit rate 10
 switchport port-security maximum 2`,
      explanation:
        "Only trusted uplink ports are allowed to forward DHCP server replies.",
    },
  },

  "ssl-stripping": {
    subtitle: "Downgrade HTTPS to HTTP via MITM",
    fullName: "SSL Stripping Downgrade Attack & HSTS Protection",
    description:
      "From a MITM position, an attacker intercepts the initial http:// → https:// redirect and keeps serving the victim over plaintext HTTP while maintaining an HTTPS connection to the real server.",
    targetLabel: "Initial User HTTP Connection",
    mitigationSummary: "HSTS + Preload List + HTTPS-Only",
    nodeNames: {
      "victim-browser": { name: "Victim Browser" },
    },
    attackFlow: {
      step1Title: "Victim Navigates to domain.com (Port 80)",
      step1Summary: "MITM intercepts the initial HTTP request",
      step1Detail:
        "The MITM responds to the victim over plain HTTP and rewrites all https:// links to http://.",
      step1Badge: "STRIPPED",
      step2Title: "Victim Credentials Exposed in Plaintext",
      step2Summary: "MITM reads the login POST without TLS encryption",
      step2Detail:
        "The victim submits their password over unencrypted HTTP to the MITM before it is forwarded over HTTPS to the server.",
      step2Badge: "CLEARTEXT",
      packet1Label: "GET http://bank.example.com (Port 80)",
      packet1Info: "MITM suppresses the 301 redirect upgrade to HTTPS",
      packet1Size: "290 B",
      packet2Label: "POST /login (Password in Cleartext)",
      packet2Info: "Credentials travel in plaintext through the MITM",
      packet2Size: "340 B",
      outroTitle: "TLS Downgrade Successful",
      outroSubtitle: "Traffic between victim and MITM is unencrypted",
      outroSummary:
        "Send the Strict-Transport-Security (HSTS) header with includeSubDomains & preload.",
    },
    defendFlow: {
      stepTitle: "HSTS Preload Enforces HTTPS Before Request Leaves",
      stepSummary: "Browser automatically upgrades to port 443",
      stepDetail:
        "Because the domain is listed in HSTS / Preload List, the browser never sends a port 80 HTTP request onto the wire.",
      guardBadge: "HSTS PRELOAD",
      sensor: "Browser HSTS Policy",
      ruleName: "Enforce HTTPS via Strict-Transport-Security Preload",
      matchedInput:
        "Strict-Transport-Security: max-age=63072000; includeSubDomains; preload",
      explanation:
        "HSTS prevents downgrade attacks even on the very first visit when the domain is in the browser preload list.",
      mitigationHint:
        "Enable HTTPS-Only mode in browsers and set the Secure flag on all cookies.",
      blockPacketLabel: "Internal Upgrade → HTTPS:443 (TLS)",
      blockInfo: "Browser establishes an encrypted TLS session directly",
      outroTitle: "SSL Stripping Neutralized",
      outroSubtitle: "No plaintext HTTP traffic leaves the client",
      outroSummary:
        "HSTS Preload guarantees encrypted connections from the very first packet.",
    },
    mitigation: {
      title: "Configure Strict-Transport-Security header with preload",
      vulnerableSnippet: `# Only 301 redirect http -> https without an HSTS header`,
      secureSnippet: `add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;`,
      explanation:
        "HSTS instructs browsers to always connect via HTTPS for two full years.",
    },
  },
};
