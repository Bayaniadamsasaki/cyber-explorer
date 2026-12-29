import type { CompactEnTranslation } from "../types";

export const NETWORK_PACK_EN_2: Record<string, CompactEnTranslation> = {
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
};
