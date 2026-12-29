import type { CompactEnTranslation } from "./types";

export const NETWORK_PACK_EN: Record<string, CompactEnTranslation> = {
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
      internet: { name: "BGP Transit" },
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

  "dns-tunneling": {
    subtitle: "Exfiltrate data via DNS TXT subdomains",
    fullName: "Data Exfiltration via DNS Tunneling",
    description:
      "When a firewall blocks outbound HTTP/SSH but permits DNS on port 53, malware encodes stolen data in Hex/Base32 as subdomain labels in DNS queries sent to an attacker-controlled authoritative server.",
    targetLabel: "DNS Resolver & Egress Firewall",
    mitigationSummary: "DNS Inspection + Subdomain Entropy Alerting",
    nodeNames: {
      "victim-browser": { name: "Infected Host" },
      dns: { name: "DNS Resolver" },
    },
    attackFlow: {
      step1Title: "Send Long Encoded Subdomain Queries",
      step1Summary: "4a6f686e...c2.example carries exfiltrated chunks",
      step1Detail:
        "Malware splits stolen files into 60-character subdomain labels and fires thousands of TXT queries.",
      step1Badge: "HEX SUBDOMAIN",
      step2Title: "C2 Reassembles Exfiltrated Chunks",
      step2Summary: "Firewall treats the traffic as ordinary DNS lookups",
      step2Detail:
        "The resolver forwards queries to the attacker's authoritative server, which reconstructs the stolen data.",
      step2Badge: "DNS EXFIL",
      packet1Label: "DNS TXT 6a736f6e...c2.example",
      packet1Info: "High-entropy DNS query carrying encoded payload",
      packet1Size: "148 B",
      packet2Label: "TXT Response (Next C2 Command)",
      packet2Info: "Bidirectional C2 channel operating over UDP/53",
      packet2Size: "210 B",
      outroTitle: "Covert DNS Channel Established",
      outroSubtitle:
        "Data leaks over port 53 undetected by port-based firewall rules",
      outroSummary:
        "Monitor subdomain label length and Shannon entropy, and block direct client DNS bypassing monitored resolvers.",
    },
    defendFlow: {
      stepTitle: "DNS Firewall Detects High Entropy & Blocks Domain",
      stepSummary: "Long randomized label queries are immediately sinkholed",
      stepDetail:
        "DNS analytics flag a surge of abnormally long unique queries to a newly seen domain and block it via RPZ.",
      guardBadge: "DNS RPZ",
      sensor: "Protective DNS / SIEM",
      ruleName: "Block DNS Tunneling (High Entropy & Volume)",
      matchedInput: "1,200 unique >50-char subdomains to *.c2.example",
      explanation:
        "Normal human DNS lookups are repetitive and short; tunneling generates thousands of unique high-entropy subdomains.",
      mitigationHint:
        "Block direct UDP/TCP 53 from workstations; force all queries through an internal RPZ-enabled resolver.",
      blockPacketLabel: "NXDOMAIN Sinkhole + SOC Alert",
      blockInfo: "Tunneling domain blocked by RPZ",
      outroTitle: "DNS Tunneling Severed",
      outroSubtitle: "Port 53 exfiltration stopped",
      outroSummary:
        "Protective DNS (RPZ) and entropy detection close covert DNS exfiltration channels.",
    },
    mitigation: {
      title: "Force DNS through internal resolvers + enable RPZ & entropy detection",
      vulnerableSnippet: `allow_direct_udp_53_from_workstations: true`,
      secureSnippet: `workstation_dns_only_via: "10.0.0.53"\ndns_rpz_block_high_entropy: true\nalert_subdomain_length_gt: 48`,
      explanation:
        "Centralizing DNS traffic enables deep inspection and C2 domain blocking.",
    },
  },

  "icmp-smurf-ddos": {
    subtitle: "Reflect amplified traffic using a spoofed victim IP",
    fullName: "Reflection / Amplification Flood (ICMP & UDP)",
    description:
      "An attacker sends small requests (e.g., ICMP/NTP/DNS) to public reflectors with the source IP spoofed to the victim's IP, causing reflectors to flood the victim with vastly larger responses.",
    targetLabel: "Target Network & Open Reflectors",
    mitigationSummary: "BCP 38 Ingress Filtering + Rate Limiting",
    nodeNames: {
      attacker: { name: "Attacker" },
      dns: { name: "Open Reflector" },
      "web-server": { name: "Victim Server" },
      router: { name: "BCP 38 Router" },
    },
    attackFlow: {
      step1Title: "Send Small Requests with Spoofed Victim IP",
      step1Summary: "Spoofed src=203.0.113.10 sent to open reflector",
      step1Detail:
        "The reflector receives a tiny packet but sees the victim's IP as the apparent sender.",
      step1Badge: "SPOOF SRC",
      step2Title: "Reflector Floods Victim (20× Amplification)",
      step2Summary: "Victim bandwidth is saturated by unsolicited replies",
      step2Detail:
        "The victim server is overwhelmed with thousands of oversized responses it never requested.",
      step2Badge: "LINK SATURATED",
      packet1Label: "Small Query (Spoofed Src: Victim)",
      packet1Info: "64 B sent to reflector with forged victim source IP",
      packet1Size: "64 B",
      packet2Label: "Amplified Response → Victim Server",
      packet2Info: "Reflector floods victim with oversized responses",
      packet2Size: "1.4 KB × N",
      outroTitle: "Victim Bandwidth Exhausted",
      outroSubtitle: "IP spoofing fuels reflection amplification",
      outroSummary:
        "Deploy BCP 38 (uRPF) on ISP edge routers so packets with spoofed source IPs never leave the origin network.",
    },
    defendFlow: {
      stepTitle: "BCP 38 (uRPF) & Edge Scrubbing Center",
      stepSummary: "Spoofed-IP packets dropped at source; reflection traffic scrubbed",
      stepDetail:
        "Strict Unicast Reverse Path Forwarding (uRPF) verifies the source IP matches the routing table for the incoming interface.",
      guardBadge: "BCP 38 / uRPF",
      sensor: "Edge Router + DDoS Scrubber",
      ruleName: "Block Spoofed Source IPs via Strict uRPF",
      matchedInput:
        "Packet arriving on external interface claiming an internal prefix",
      explanation:
        "BCP 38 stops IP spoofing at the source network, while scrubbing centers filter unsolicited reflection responses.",
      mitigationHint:
        "Disable IP directed-broadcasts and rate-limit ICMP/NTP monlist responses on all servers.",
      blockPacketLabel: "Packet Dropped (uRPF Source Check Fail)",
      blockInfo: "Spoofed-source packet discarded by edge router",
      outroTitle: "Amplification DDoS Neutralized",
      outroSubtitle: "IP spoofing prevented & flood traffic scrubbed",
      outroSummary:
        "Combining uRPF with reflector hardening prevents traffic amplification.",
    },
    mitigation: {
      title: "Enable Unicast RPF (BCP 38) on router interfaces",
      vulnerableSnippet: `# Router interface forwards packets without validating source IP`,
      secureSnippet: `interface GigabitEthernet0/0
 ip verify unicast source reachable-via rx`,
      explanation:
        "uRPF ensures incoming packets only use source IPs whose return route matches the receiving interface.",
    },
  },

  "ssh-bruteforce": {
    subtitle: "Automated password guessing on port 22",
    fullName: "SSH Password Brute Force & Fail2Ban / Key-Only Auth",
    description:
      "Internet-scanning bots probe port 22 and rapidly try hundreds of default username/password pairs such as root/admin every minute.",
    targetLabel: "OpenSSH Daemon (Port 22)",
    mitigationSummary: "SSH Key-Only + Fail2Ban + Bastion/VPN",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Path" },
      "web-server": { name: "Linux Server" },
    },
    attackFlow: {
      step1Title: "Bots Spray Common Passwords at Port 22",
      step1Summary: "Repeated root login attempts with dictionary passwords",
      step1Detail:
        "Bots test weak credentials in parallel because PasswordAuthentication remains enabled.",
      step1Badge: "SSH SPRAY",
      step2Title: "Weak Password Account Compromised",
      step2Summary: "Interactive shell access obtained",
      step2Detail:
        "As soon as one account matches a weak password, the attacker gains direct server shell access.",
      step2Badge: "SHELL ACCESS",
      packet1Label: "SSH2_MSG_USERAUTH_REQUEST (password)",
      packet1Info: "Repeated password login attempts on port 22",
      packet1Size: "180 B",
      packet2Label: "SSH2_MSG_USERAUTH_SUCCESS (Shell)",
      packet2Info: "Weak-password login succeeded",
      packet2Size: "140 B",
      outroTitle: "Server Compromised via Weak SSH Password",
      outroSubtitle: "Port 22 exposed with password authentication enabled",
      outroSummary:
        "Disable PasswordAuthentication, require Ed25519 SSH keys, and deploy Fail2Ban.",
    },
    defendFlow: {
      stepTitle: "Key-Only Auth + Fail2Ban Auto-Ban",
      stepSummary: "Password auth rejected & attacker IP banned",
      stepDetail:
        "sshd_config accepts only Ed25519 cryptographic keys, and Fail2Ban bans offending IPs after 3 failed attempts.",
      guardBadge: "KEY ONLY",
      sensor: "OpenSSH + Fail2Ban + SIEM",
      ruleName: "Disable Password Auth & Ban IP via Fail2Ban",
      matchedInput: "Failed password for invalid user admin (5x)",
      explanation:
        "Without password authentication, dictionary brute-forcing fails immediately during auth method negotiation.",
      mitigationHint:
        "Place SSH behind WireGuard/Tailscale or a hardened bastion host.",
      blockPacketLabel: "Permission denied (publickey) · IP Banned",
      blockInfo: "Password method rejected & source IP banned",
      outroTitle: "SSH Brute Force Completely Blocked",
      outroSubtitle: "Only Ed25519 private keys are accepted",
      outroSummary:
        "Key-based authentication combined with Fail2Ban secures remote server access.",
    },
    mitigation: {
      title: "Disable PasswordAuthentication in /etc/ssh/sshd_config",
      vulnerableSnippet: `PermitRootLogin yes\nPasswordAuthentication yes`,
      secureSnippet: `PermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes`,
      explanation:
        "The server accepts only public keys explicitly listed in ~/.ssh/authorized_keys.",
    },
  },

  "snmp-public-leak": {
    subtitle: "Topology data leaked via 'public' community string",
    fullName: "SNMPv2c Default Community String Information Disclosure",
    description:
      "Network devices leave SNMPv2c exposed with the default 'public' community string, leaking routing tables, interface lists, and firmware versions in plaintext.",
    targetLabel: "Router / Switch Appliance (UDP 161)",
    mitigationSummary: "Upgrade to SNMPv3 (AuthPriv) + ACL",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Path" },
    },
    attackFlow: {
      step1Title: "Run snmpwalk with 'public' String",
      step1Summary: "Testing the default community string on UDP/161",
      step1Detail:
        "The attacker queries the device MIB tree using the well-known default string 'public'.",
      step1Badge: "SNMPWALK",
      step2Title: "Routing Tables & System Info Exposed",
      step2Summary: "Full network configuration leaked",
      step2Detail:
        "SNMPv2c returns all interfaces, internal IP addresses, and running processes in plaintext.",
      step2Badge: "MIB LEAKED",
      packet1Label: "SNMP GetNextRequest (community='public')",
      packet1Info: "MIB query using default community string",
      packet1Size: "96 B",
      packet2Label: "SNMP GetResponse (Interface & IP Table)",
      packet2Info: "Internal device telemetry sent unencrypted",
      packet2Size: "1.1 KB",
      outroTitle: "Network Inventory Leaked via SNMP",
      outroSubtitle: "Plaintext community strings are trivial to guess",
      outroSummary:
        "Migrate to SNMPv3 authPriv mode (SHA-256 + AES-128) and restrict access to NMS management IPs.",
    },
    defendFlow: {
      stepTitle: "SNMPv3 AuthPriv + NMS-Only Management ACL",
      stepSummary: "SNMPv2c disabled & non-management subnet packets dropped",
      stepDetail:
        "The router disables SNMPv1/v2c, enforces SNMPv3 authentication/encryption, and blocks UDP 161 from outside the NMS IP range.",
      guardBadge: "SNMPv3 + ACL",
      sensor: "Router ACL + SIEM",
      ruleName: "Block Plaintext SNMPv2 & Default Community Strings",
      matchedInput: "UDP/161 community='public' from non-NMS IP",
      explanation:
        "SNMPv3 provides per-user authentication and payload encryption, while ACLs lock down management access.",
      mitigationHint:
        "Rotate all default credentials before connecting devices to production networks.",
      blockPacketLabel: "UDP/161 Dropped by Management ACL",
      blockInfo: "SNMP requests from outside the NMS IP range are rejected",
      outroTitle: "Device Telemetry Protected",
      outroSubtitle: "Only encrypted SNMPv3 NMS queries can read the MIB",
      outroSummary:
        "Removing SNMPv2 and enforcing management ACLs prevents infrastructure reconnaissance.",
    },
    mitigation: {
      title: "Disable SNMPv2c 'public' and enforce SNMPv3 authPriv",
      vulnerableSnippet: `snmp-server community public RO`,
      secureSnippet: `no snmp-server community public
snmp-server group NMS_GRP v3 priv
snmp-server access-list 10 # monitoring server IP only`,
      explanation:
        "v3 priv encrypts all management telemetry across the network.",
    },
  },

  "llmnr-poisoning": {
    subtitle: "Capture NTLMv2 hashes on LAN via Responder",
    fullName: "LLMNR / NBT-NS Multicast Poisoning (Responder NTLMv2 Capture)",
    description:
      "When a Windows workstation fails to resolve a mistyped server name via DNS, it broadcasts LLMNR/NBT-NS queries on the LAN. An attacker spoofs a reply claiming to be that host and captures the NTLMv2 authentication hash.",
    targetLabel: "Windows Workstation on Corporate LAN",
    mitigationSummary: "Disable LLMNR/NBT-NS + Require SMB Signing",
    nodeNames: {
      "victim-browser": { name: "Windows Host" },
      router: { name: "LAN Switch" },
      attacker: { name: "Attacker Responder" },
    },
    attackFlow: {
      step1Title: "Workstation Broadcasts LLMNR Query (UDP 5355)",
      step1Summary:
        "Share name \\\\filesrv-typo fails DNS and falls back to LAN broadcast",
      step1Detail:
        "The Windows host falls back to LLMNR multicast (224.0.0.252) to ask the local subnet who owns that hostname.",
      step1Badge: "LLMNR QUERY",
      step2Title: "Responder Replies & Captures NTLMv2 Hash",
      step2Summary:
        "Host automatically sends NTLMv2 challenge-response to the attacker",
      step2Detail:
        "The workstation trusts the spoofed answer and attempts SMB authentication, leaking its NTLMv2 hash for offline cracking or relaying.",
      step2Badge: "NTLMv2 HASH",
      packet1Label: "UDP/5355 LLMNR Query 'filesrv-typo'",
      packet1Info: "Multicast fallback query broadcast across the LAN subnet",
      packet1Size: "74 B",
      packet2Label: "SMB2 Session Setup (NTLMv2 Hash Captured)",
      packet2Info: "Victim NTLMv2 credentials sent to the Responder listener",
      packet2Size: "460 B",
      outroTitle: "NTLMv2 Hash Captured on LAN",
      outroSubtitle: "Unauthenticated multicast fallback is trivial to spoof",
      outroSummary:
        "Disable LLMNR and NetBIOS over TCP/IP via Group Policy (GPO) and require SMB Signing network-wide.",
    },
    defendFlow: {
      stepTitle: "Disable LLMNR/NBT-NS via GPO + Enforce SMB Signing",
      stepSummary: "Workstations stop multicast broadcasts & reject SMB relays",
      stepDetail:
        "GPO enables 'Turn off multicast name resolution' and enforces SMB Signing, ensuring Responder never receives queries or usable hashes.",
      guardBadge: "NO LLMNR + SMB",
      sensor: "Endpoint GPO + LAN IDS",
      ruleName: "Disable LLMNR/NBT-NS and Detect Responder Multicast Spoofing",
      matchedInput: "LLMNR Spoof Response UDP/5355",
      explanation:
        "Removing LLMNR and NBT-NS fallback forces all name resolution through authenticated DNS.",
      mitigationHint:
        "Also enable EPA (Extended Protection for Authentication) to block NTLM Relay attacks.",
      blockPacketLabel: "Query Blocked (LLMNR Disabled via GPO)",
      blockInfo: "No LLMNR broadcast packets emitted onto the LAN",
      outroTitle: "LLMNR Poisoning Permanently Closed",
      outroSubtitle: "NTLMv2 credentials are never exposed on the LAN",
      outroSummary:
        "Disabling legacy multicast name resolution closes a primary LAN credential-theft vector.",
    },
    mitigation: {
      title: "Disable LLMNR & NetBIOS via GPO and enforce SMB Signing",
      vulnerableSnippet: `llmnr_multicast_resolution: enabled\nsmb_require_signing: false`,
      secureSnippet: `llmnr_multicast_resolution: disabled # GPO: Turn off multicast name resolution\nnetbios_over_tcpip: disabled\nsmb_require_signing: true`,
      explanation:
        "Without LLMNR/NBT-NS, workstations never broadcast name queries to attackers on the local subnet.",
    },
  },

  "slowloris-dos": {
    subtitle: "Exhaust HTTP workers with slow partial headers",
    fullName: "Slowloris Low-Bandwidth Slow-Headers Denial of Service",
    description:
      "Instead of flooding bandwidth, an attacker opens hundreds of TCP connections to a web server and dribbles partial HTTP headers every few seconds without ever sending the terminating \\r\\n\\r\\n, exhausting the server's worker pool.",
    targetLabel: "Web Server (Apache / Worker Pool)",
    mitigationSummary: "Strict client_header_timeout + Reverse Proxy",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Path" },
    },
    attackFlow: {
      step1Title: "Open Hundreds of Connections with Partial Headers",
      step1Summary:
        "Sending 'X-a: b\\r\\n' every 10 seconds to prevent idle timeout",
      step1Detail:
        "The attacker keeps hundreds of sockets open using minimal bandwidth while forcing server worker threads to wait indefinitely for header completion.",
      step1Badge: "SLOW HEADERS",
      step2Title: "Worker Pool Exhausted & Legitimate Users Blocked",
      step2Summary: "All server connection slots are occupied",
      step2Detail:
        "Normal visitors receive timeouts or 503 Service Unavailable even while server CPU and bandwidth usage remain low.",
      step2Badge: "503 EXHAUSTED",
      packet1Label: "250× Partial HTTP Headers (No \\r\\n\\r\\n)",
      packet1Info:
        "Half-finished connections held open via slow keep-alive headers",
      packet1Size: "120 B/s",
      packet2Label: "503 Service Unavailable (MaxClients Full)",
      packet2Info: "Server connection pool depleted by slow requests",
      packet2Size: "165 B",
      httpHighlightLabel: "Unterminated Headers (No CRLF)",
      httpHighlightExplanation:
        "Because the header terminator (\\r\\n\\r\\n) is intentionally withheld, web server threads keep waiting until the worker pool is exhausted.",
      outroTitle: "Service Paralyzed by Low-Bandwidth DoS",
      outroSubtitle: "Server worker threads exhausted by slow connections",
      outroSummary:
        "Place an event-driven reverse proxy (Nginx/Cloudflare) in front with a short client_header_timeout and per-IP connection limits.",
    },
    defendFlow: {
      stepTitle: "Reverse Proxy Terminates Slow-Header Connections (408)",
      stepSummary:
        "5s client_header_timeout + per-IP limit_conn shuts down Slowloris",
      stepDetail:
        "Event-driven Nginx buffers headers asynchronously, closes incomplete requests after 5 seconds (408), and caps connections per IP.",
      guardBadge: "TIMEOUT + CONN",
      sensor: "Reverse Proxy + WAF",
      ruleName: "Enforce Strict Header Timeout & Per-IP Connection Limits",
      matchedInput: "Slow connection > 5s without completing HTTP headers",
      explanation:
        "An event-driven architecture avoids dedicating one thread per connection, and tight timeouts rapidly reap stalled sockets.",
      mitigationHint:
        "Configure client_header_timeout, client_body_timeout, and limit_conn_zone in Nginx.",
      blockPacketLabel: "408 Request Timeout (Closed by Proxy)",
      blockInfo:
        "Slow connection terminated within 5 seconds without impacting the backend",
      outroTitle: "Slowloris Neutralized",
      outroSubtitle: "Backend workers remain free for legitimate users",
      outroSummary:
        "An asynchronous reverse proxy with tight timeouts eliminates Slow HTTP DoS exposure.",
    },
    mitigation: {
      title: "Configure short header timeouts and per-IP connection limits in Nginx",
      vulnerableSnippet: `client_header_timeout 60s;`,
      secureSnippet: `client_header_timeout 5s;
client_body_timeout 10s;
limit_conn addr 20;`,
      explanation:
        "Terminating stalled requests within 5 seconds prevents lingering connections from exhausting worker pools.",
    },
  },
};
