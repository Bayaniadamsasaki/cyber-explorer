import type { FullEnTranslation } from "./types";

export const STANDALONE_INFRA_EN: Record<string, FullEnTranslation> = {
  "csrf-transfer": {
    subtitle: "Forced state-changing action via victim session cookie",
    overview: {
      fullName: "Cross-Site Request Forgery (CSRF) on Funds Transfer",
      description:
        "When an application relies solely on session cookies automatically sent by the browser without an anti-CSRF token or SameSite attribute, a malicious site can trick the victim's browser into sending sensitive POST requests to the bank.",
      facts: [
        { label: "Category", value: "Authentication & Session (OWASP A01)" },
        { label: "Weakness", value: "CWE-352 (CSRF)" },
        { label: "Condition", value: "Cookie without SameSite + no Anti-CSRF" },
        { label: "Mitigation", value: "SameSite=Lax/Strict + X-CSRF-Token" },
      ],
    },
    mitigation: {
      title: "Enable SameSite=Lax/Strict on cookies & verify Anti-CSRF token",
      vulnerableSnippet: `// Vulnerable: only checks session cookie without Origin / CSRF token
app.post("/api/transfer", requireSessionCookie, transferHandler);`,
      secureSnippet: `// Secure: SameSite=Lax cookie + X-CSRF-Token & Origin header validation
res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax" });
if (req.headers["x-csrf-token"] !== req.session.csrfToken) {
  return res.status(403).json({ error: "Invalid CSRF token" });
}`,
      explanation:
        "SameSite prevents the browser from sending cookies on cross-site requests, while an anti-CSRF token ensures only forms from the official origin possess the per-session secret.",
    },
    branches: {
      attack: {
        nodeLabels: {
          attacker: { name: "Malicious Site", address: "evil-promo.example" },
          "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
          internet: { name: "Internet", address: "Public Path" },
          "web-server": { name: "Bank Server", address: "203.0.113.10" },
          database: { name: "Ledger DB", address: "10.0.20.30" },
        },
        steps: [
          {
            title: "Victim Opens Bait Website",
            summary: "Page loads a hidden POST form targeting the bank",
            detail:
              "A victim who is already logged into their bank opens a promotional link. The malicious page embeds an auto-submitting form pointing to bank.example.com/api/transfer.",
            nodeStates: {
              attacker: "FAKE FORM",
            },
            facts: [
              { label: "Source Origin", value: "evil-promo.example" },
              { label: "Victim State", value: "Already logged into Bank" },
            ],
          },
          {
            title: "Browser Automatically Attaches Cookie",
            summary: "Cross-site request carries a valid session cookie",
            detail:
              "Because the session cookie lacks a SameSite flag and the endpoint does not validate an anti-CSRF token, the Bank Server treats the request as legitimate from the victim and executes the transfer.",
            nodeStates: {
              "victim-browser": "AUTO POST",
              "web-server": "TRICKED",
              database: "BALANCE DEBITED",
            },
            facts: [
              { label: "Origin Header", value: "evil-promo.example (ignored)" },
              { label: "Impact", value: "IDR 5,000,000 transfer succeeded" },
            ],
          },
        ],
        events: {
          "csrf-atk-1": {
            packetLabel: "HTML Auto-Submit Form → bank.example.com",
            info: "Malicious site delivers page with hidden CSRF form",
          },
          "csrf-atk-2": {
            packetLabel: "POST /api/transfer (Cookie sent automatically!)",
            info: "POST /api/transfer with victim session Cookie & foreign Origin",
            inspector: {
              seenOn: "Victim Browser → Bank Server",
              highlights: [
                {
                  label: "Unchecked Cross-Site Origin",
                  explanation:
                    "The Origin header clearly comes from an external site, yet the server still accepts the request because the valid session cookie is attached automatically.",
                },
              ],
            },
          },
          "csrf-atk-3": {
            packetLabel: "UPDATE accounts SET balance = ...",
            info: "Transfer transaction recorded to attacker's account",
          },
        },
        outro: {
          title: "Unauthorized Transaction Executed",
          subtitle: "Ambient cookie authority abused",
          summary:
            "Browsers automatically include standard cookies for the target domain even when the request is triggered by another site.",
          facts: [
            { label: "Root Cause", value: "Missing CSRF Token & SameSite" },
            { label: "Fix", value: "SameSite=Lax + X-CSRF-Token" },
          ],
        },
      },
      defend: {
        nodeLabels: {
          attacker: { name: "Malicious Site", address: "evil-promo.example" },
          "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
          "web-server": { name: "Bank Server", address: "203.0.113.10" },
          siem: { name: "SIEM / SOC", address: "10.0.99.50" },
        },
        steps: [
          {
            title: "SameSite & CSRF Token Block Action",
            summary: "Request without secret token is rejected with 403",
            detail:
              "The SameSite=Lax session cookie is withheld by the browser on cross-site POSTs, and the Bank Server still rejects the request because the X-CSRF-Token header is missing.",
            nodeStates: {
              "web-server": "403 REJECT",
              siem: "CSRF BLOCKED",
            },
            facts: [
              { label: "Cookie Sent?", value: "No (SameSite=Lax)" },
              { label: "X-CSRF-Token", value: "Missing → 403" },
            ],
          },
        ],
        events: {
          "csrf-def-1": {
            packetLabel: "POST /api/transfer (No Cookie & CSRF Token)",
            info: "Browser withholds SameSite=Lax cookie on cross-site form",
          },
          "csrf-def-2": {
            packetLabel: "Alert: CSRF_TOKEN_MISSING_ORIGIN_MISMATCH",
            info: "Blocked POST from Origin evil-promo.example",
            inspector: {
              telemetry: {
                sensor: "Anti-CSRF Middleware",
                ruleName: "Reject State-Changing Requests Without Valid CSRF Token",
                matchedInput: "Origin: https://evil-promo.example | X-CSRF-Token: <empty>",
                explanation:
                  "Third-party sites cannot read the CSRF token or bypass SameSite=Lax cookies, so the forged transfer fails before reaching the database.",
              },
            },
          },
          "csrf-def-3": {
            packetLabel: "403 Forbidden (Invalid CSRF)",
            info: "HTTP/1.1 403 Forbidden",
          },
        },
        outro: {
          title: "CSRF Attack Blocked",
          subtitle: "Victim balance remains safe",
          summary:
            "Combining SameSite cookies with anti-CSRF token verification ensures sensitive actions only originate from the official application pages.",
          facts: [
            { label: "Control 1", value: "SameSite=Lax / Strict" },
            { label: "Control 2", value: "Synchronizer X-CSRF-Token" },
          ],
        },
      },
    },
  },

  "arp-spoofing": {
    subtitle: "Layer-2 cache poisoning & MITM",
    overview: {
      fullName: "ARP Cache Poisoning (Man-in-the-Middle)",
      description:
        "ARP is stateless and unauthenticated: any host on the local Ethernet segment can send spoofed ARP replies claiming the gateway IP. The victim overwrites its ARP table and routes outbound traffic through the attacker.",
      facts: [
        { label: "Category", value: "Network Security (Layer 2)" },
        { label: "ATT&CK", value: "T1557.002 (ARP Cache Poisoning)" },
        { label: "EtherType", value: "0x0806 (ARP)" },
        { label: "Frame Size", value: "42 bytes (Eth II + ARP)" },
        { label: "Mitigation", value: "Dynamic ARP Inspection (DAI)" },
      ],
    },
    mitigation: {
      title: "Enable DHCP Snooping + Dynamic ARP Inspection (DAI) on access switches",
      vulnerableSnippet: `# Default L2 switch: forwards all ARP replies in VLAN without inspection
interface GigabitEthernet0/1
 switchport mode access`,
      secureSnippet: `# Secure L2 switch: validate ARP IP-to-MAC against DHCP Snooping table
ip dhcp snooping
ip arp inspection vlan 10
interface GigabitEthernet0/24
 ip arp inspection trust   # trust only uplink to legitimate gateway`,
      explanation:
        "With Dynamic ARP Inspection (DAI), untrusted access ports cannot claim another host's or gateway's IP; forged frames are dropped immediately.",
    },
    branches: {
      attack: {
        nodeLabels: {
          "victim-browser": { name: "Victim Host", address: "192.0.2.15" },
          router: { name: "Gateway", address: "192.0.2.1" },
          attacker: { name: "Malicious Host", address: "192.0.2.66" },
        },
        steps: [
          {
            title: "Normal ARP Resolution",
            summary: "Victim maps gateway IP to legitimate router MAC",
            detail:
              "Initially, the victim broadcasts an ARP Request asking who owns 192.0.2.1 and caches the legitimate router MAC address.",
            nodeStates: {
              router: "LEGIT GW",
            },
            facts: [
              { label: "Gateway IP", value: "192.0.2.1" },
              { label: "Legitimate MAC", value: "00:00:5e:00:53:01" },
            ],
          },
          {
            title: "Inject Spoofed ARP Reply",
            summary: "Attacker claims 192.0.2.1 resides at attacker's MAC",
            detail:
              "The attacker sends an unsolicited ARP Reply (Opcode 2) directly to the victim claiming that 192.0.2.1 now maps to the attacker's MAC address.",
            nodeStates: {
              attacker: "SPOOFING",
              "victim-browser": "POISONED",
            },
            facts: [
              { label: "Opcode", value: "2 (Unsolicited Reply)" },
              { label: "Spoofed Sender", value: "192.0.2.1 → 00:00:5e:00:53:66" },
            ],
          },
          {
            title: "Traffic Redirected (MITM)",
            summary: "Victim forwards gateway frames through the attacker",
            detail:
              "Every outbound packet from the victim to the internet now passes through the attacker's NIC first, enabling sniffing or packet tampering.",
            nodeStates: {
              attacker: "ACTIVE MITM",
            },
            facts: [
              { label: "Position", value: "On-path Layer-2 MITM" },
              { label: "Risk", value: "Eavesdropping / DNS hijacking" },
            ],
          },
        ],
        events: {
          "arp-atk-1": {
            packetLabel: "ARP Who has 192.0.2.1?",
            info: "Who has 192.0.2.1? Tell 192.0.2.15",
            inspector: {
              seenOn: "Local Ethernet VLAN 10",
            },
          },
          "arp-atk-2": {
            packetLabel: "Spoofed ARP: 192.0.2.1 is at :66",
            info: "192.0.2.1 is at 00:00:5e:00:53:66 (spoofed reply)",
            inspector: {
              seenOn: "Local Ethernet VLAN 10",
            },
          },
          "arp-atk-3": {
            packetLabel: "Victim traffic redirected to Attacker",
            info: "Outbound frames sent to poisoned gateway MAC",
          },
        },
        outro: {
          title: "ARP Cache Successfully Poisoned",
          subtitle: "Stateless ARP allows MAC address spoofing",
          summary:
            "Because classic ARP does not verify sender identity, a single 42-byte forged reply is enough to hijack the victim's default route.",
          facts: [
            { label: "Frame Size", value: "42 bytes" },
            { label: "Switch Defense", value: "Dynamic ARP Inspection" },
          ],
        },
      },
      defend: {
        nodeLabels: {
          attacker: { name: "Malicious Host", address: "192.0.2.66" },
          router: { name: "DAI Switch + GW", address: "192.0.2.1" },
          "victim-browser": { name: "Victim Host", address: "192.0.2.15" },
          siem: { name: "SIEM / SOC", address: "10.0.99.50" },
        },
        steps: [
          {
            title: "Switch Intercepts Spoofed ARP",
            summary: "DAI validates sender IP/MAC against binding table",
            detail:
              "When the malicious host sends an ARP Reply claiming 192.0.2.1, the DAI-enabled switch checks the DHCP Snooping binding table and detects a mismatch.",
            nodeStates: {
              router: "DAI BLOCK",
              siem: "PORT VIOLATION",
            },
            facts: [
              { label: "Expected MAC", value: "00:00:5e:00:53:01" },
              { label: "Claimed MAC", value: "00:00:5e:00:53:66" },
            ],
          },
        ],
        events: {
          "arp-def-1": {
            packetLabel: "Spoofed ARP Dropped by DAI",
            info: "DROPPED by Dynamic ARP Inspection (invalid IP/MAC binding)",
            inspector: {
              seenOn: "Untrusted Access Port Gi0/1 (DROPPED)",
            },
          },
          "arp-def-2": {
            packetLabel: "Alert DAI_INVALID_ARP_PACKET",
            info: "SW_DAI-4-DHCP_SNOOPING_DENY on port Gi0/1",
            inspector: {
              telemetry: {
                sensor: "Switch Dynamic ARP Inspection",
                ruleName: "Invalid ARP IP-to-MAC Binding on Untrusted Port",
                matchedInput: "Sender 192.0.2.1 @ 00:00:5e:00:53:66",
                explanation:
                  "The access switch verifies ARP packet contents against the DHCP Snooping database and drops forged frames before they reach the Victim Host.",
              },
            },
          },
        },
        outro: {
          title: "ARP Poisoning Blocked at Switch",
          subtitle: "Victim ARP table remains clean",
          summary:
            "Dynamic ARP Inspection prevents Layer-2 spoofing directly at access ports and triggers an immediate port-violation alert.",
          facts: [
            { label: "Control", value: "DHCP Snooping + DAI" },
            { label: "Victim Cache", value: "Unchanged" },
          ],
        },
      },
    },
  },

  "dns-poisoning": {
    subtitle: "Hijacking domain resolution to a rogue IP",
    overview: {
      fullName: "DNS Cache Poisoning & DNSSEC Protection",
      description:
        "Classic DNS runs over UDP without cryptographic signatures. If an attacker races the authoritative DNS server by guessing the Transaction ID, the resolver caches the spoofed IP for all clients.",
      facts: [
        { label: "Category", value: "Network Security (DNS)" },
        { label: "Weakness", value: "CWE-350 (Reliance on Reverse/DNS)" },
        { label: "Protocol", value: "UDP Port 53 (Plaintext)" },
        { label: "Mitigation", value: "DNSSEC + DNS over HTTPS (DoH)" },
      ],
    },
    mitigation: {
      title: "Enable DNSSEC validation + encrypted DNS over HTTPS/TLS transport",
      vulnerableSnippet: `# Standard resolver: accepts UDP/53 answers without RRSIG validation
dnssec-validation: no`,
      secureSnippet: `# Protected resolver: enforce RRSIG cryptographic signature verification
dnssec-validation: auto
use-caps-for-id: yes
upstream-protocol: doh # DNS over HTTPS (port 443)`,
      explanation:
        "DNSSEC cryptographically signs every DNS record (RRSIG), ensuring forged attacker replies are automatically rejected when the signature fails to verify.",
    },
    branches: {
      attack: {
        nodeLabels: {
          "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
          dns: { name: "DNS Resolver", address: "198.51.100.53" },
          attacker: { name: "Attacker", address: "198.51.100.44" },
          "c2-server": { name: "Phishing Server", address: "198.51.100.99" },
        },
        steps: [
          {
            title: "Victim Queries Bank IP",
            summary: "Resolver sends unauthenticated UDP query",
            detail:
              "The victim's browser queries the local DNS Resolver for the IP address of bank.example.com.",
            nodeStates: {
              dns: "WAITING",
            },
            facts: [
              { label: "Domain", value: "bank.example.com" },
              { label: "Transport", value: "UDP/53 Plaintext" },
            ],
          },
          {
            title: "Attacker Races DNS Reply",
            summary: "Forged answer pointing to 198.51.100.99 enters cache",
            detail:
              "The attacker floods the resolver with forged DNS replies before the authoritative server responds. The resolver caches the Phishing Server IP for the TTL duration.",
            nodeStates: {
              attacker: "RACE WIN",
              dns: "POISONED",
            },
            facts: [
              { label: "Spoofed IP", value: "198.51.100.99" },
              { label: "Cache Status", value: "Poisoned (TTL 86400s)" },
            ],
          },
          {
            title: "Victim Connects to Phishing Server",
            summary: "Correct domain name, traffic routed to rogue server",
            detail:
              "The resolver returns the spoofed IP to the victim, routing the victim's traffic straight to the attacker's phishing server.",
            nodeStates: {
              "c2-server": "HIJACKED",
            },
            facts: [
              { label: "Impact", value: "Total traffic redirection" },
              { label: "Victims", value: "All clients using this resolver" },
            ],
          },
        ],
        events: {
          "dns-atk-1": {
            packetLabel: "DNS Query A bank.example.com",
            info: "Standard query A bank.example.com",
            inspector: {
              seenOn: "Client → DNS Resolver",
            },
          },
          "dns-atk-2": {
            packetLabel: "Spoofed DNS: A → 198.51.100.99",
            info: "Forged response A bank.example.com → 198.51.100.99",
            inspector: {
              seenOn: "Attacker → DNS Resolver (Race Condition)",
            },
          },
          "dns-atk-3": {
            packetLabel: "Cached Answer: 198.51.100.99",
            info: "Resolver returns spoofed IP from cache",
          },
          "dns-atk-4": {
            packetLabel: "Victim Connection → Phishing Server",
            info: "Victim browser connects to rogue server",
          },
        },
        outro: {
          title: "DNS Resolution Hijacked",
          subtitle: "Resolver accepted UDP reply without proof of authenticity",
          summary:
            "Without DNSSEC, a resolver only matches the port and 16-bit Transaction ID, which can be guessed via packet flooding.",
          facts: [
            { label: "Root Cause", value: "Unauthenticated UDP DNS" },
            { label: "Fix", value: "RRSIG Validation (DNSSEC) + DoH" },
          ],
        },
      },
      defend: {
        nodeLabels: {
          attacker: { name: "Attacker", address: "198.51.100.44" },
          dns: { name: "DNSSEC Resolver", address: "198.51.100.53" },
          "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
          siem: { name: "SIEM / SOC", address: "10.0.99.50" },
        },
        steps: [
          {
            title: "DNSSEC Rejects Forged Answer",
            summary: "Invalid RRSIG signature keeps cache clean",
            detail:
              "The DNSSEC resolver verifies the RRSIG digital signature against the zone's public key. Forged answers lacking a valid RRSIG are dropped immediately and logged to SIEM.",
            nodeStates: {
              dns: "BOGUS DROP",
              siem: "DNSSEC FAIL",
            },
            facts: [
              { label: "Validation", value: "RRSIG Failed (BOGUS)" },
              { label: "Resolver Cache", value: "Remains protected" },
            ],
          },
        ],
        events: {
          "dns-def-1": {
            packetLabel: "Forged Reply Rejected (Invalid RRSIG)",
            info: "Spoofed answer rejected due to missing valid RRSIG signature",
          },
          "dns-def-2": {
            packetLabel: "Alert DNSSEC_VALIDATION_BOGUS",
            info: "DNS spoofing attempt on bank.example.com thwarted",
            inspector: {
              telemetry: {
                sensor: "Unbound DNSSEC Validator",
                ruleName: "Reject DNS Records Without Valid RRSIG",
                matchedInput: "bank.example.com A 198.51.100.99 (no RRSIG)",
                explanation:
                  "Every DNS answer in a DNSSEC-signed zone must pass chain-of-trust verification from the root DNSKEY.",
              },
            },
          },
        },
        outro: {
          title: "DNS Poisoning Thwarted by DNSSEC",
          subtitle: "Domain resolution integrity cryptographically preserved",
          summary:
            "Even if an attacker wins the UDP race, the resolver will never cache an IP lacking a valid RRSIG signature.",
          facts: [
            { label: "Control", value: "DNSSEC (RRSIG + DNSKEY)" },
            { label: "Secure Transport", value: "DNS over HTTPS (DoH)" },
          ],
        },
      },
    },
  },

  "syn-flood-ddos": {
    subtitle: "Exhausting the TCP connection backlog",
    overview: {
      fullName: "TCP SYN Flood Denial of Service & SYN Cookies",
      description:
        "An attacker floods the server with thousands of TCP SYN packets using spoofed source IP addresses and never completes the final ACK. The server's half-open connection table (SYN backlog) fills up, preventing legitimate users from connecting.",
      facts: [
        { label: "Category", value: "Network Security (L4 DoS)" },
        { label: "Weakness", value: "CWE-400 (Resource Exhaustion)" },
        { label: "ATT&CK", value: "T1498 (Network Denial of Service)" },
        { label: "Target", value: "TCP SYN Backlog Queue" },
        { label: "Mitigation", value: "TCP SYN Cookies + Edge Rate Limit" },
      ],
    },
    mitigation: {
      title: "Enable kernel tcp_syncookies + edge proxy protection",
      vulnerableSnippet: `# Vulnerable: every SYN immediately allocates memory in kernel backlog
net.ipv4.tcp_syncookies = 0
net.ipv4.tcp_max_syn_backlog = 512`,
      secureSnippet: `# Secure: kernel defers memory allocation until valid 3rd ACK arrives
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_synack_retries = 2`,
      explanation:
        "SYN Cookies encode connection parameters into the server's Initial Sequence Number (ISN) without storing RAM state until the client actually completes the 3-way handshake.",
    },
    branches: {
      attack: {
        nodeLabels: {
          attacker: { name: "Botnet / Attacker", address: "198.51.100.44" },
          internet: { name: "Internet", address: "Public Path" },
          "web-server": { name: "Web Server", address: "203.0.113.10" },
          "victim-browser": { name: "Legitimate User", address: "192.0.2.15" },
        },
        steps: [
          {
            title: "Spoofed TCP SYN Packet Flood",
            summary: "Thousands of SYN packets sent with random source IPs",
            detail:
              "The attacker sends a wave of TCP SYN packets to port 443 with spoofed source IP addresses so every request reserves a memory slot in the server's SYN queue.",
            nodeStates: {
              attacker: "SYN FLOOD",
              "web-server": "BACKLOG FULL",
            },
            facts: [
              { label: "Packet Rate", value: "50,000 SYN/sec (simulated)" },
              { label: "Server State", value: "SYN_RECV piling up" },
            ],
          },
          {
            title: "Legitimate Users Fail to Connect",
            summary: "Full connection table rejects normal clients",
            detail:
              "The server replies with SYN-ACK to spoofed IPs that never return an ACK. When legitimate users attempt to connect, the queue is full and connections time out.",
            nodeStates: {
              "web-server": "SERVICE DOWN",
              "victim-browser": "TIMEOUT",
            },
            facts: [
              { label: "Impact", value: "Denial of Service (DoS)" },
              { label: "Availability", value: "0% for new clients" },
            ],
          },
        ],
        events: {
          "syn-atk-1": {
            packetLabel: "TCP SYN Flood (Spoofed Src IP ×1000)",
            info: "44120 → 443 [SYN] Seq=1 (spoofed source IP)",
            inspector: {
              seenOn: "Web Server Ingress",
            },
          },
          "syn-atk-2": {
            packetLabel: "Dangling SYN-ACK (no ACK returned)",
            info: "443 → 44120 [SYN, ACK] waiting in SYN_RECV",
          },
          "syn-atk-3": {
            packetLabel: "Legitimate User [SYN] → Dropped / Timeout",
            info: "Legitimate user connection failed due to full SYN backlog",
          },
        },
        outro: {
          title: "Server Suffers Denial of Service",
          subtitle: "TCP half-open queue exhausted by spoofed packets",
          summary:
            "Allocating memory before completing the 3-way handshake leaves servers vulnerable to asymmetric flooding attacks.",
          facts: [
            { label: "Root Cause", value: "State allocated before 3rd ACK" },
            { label: "Fix", value: "SYN Cookies (stateless handshake)" },
          ],
        },
      },
      defend: {
        nodeLabels: {
          attacker: { name: "Botnet / Attacker", address: "198.51.100.44" },
          waf: { name: "SYN Proxy / Edge", address: "203.0.113.5" },
          "web-server": { name: "Web Server", address: "203.0.113.10" },
          "victim-browser": { name: "Legitimate User", address: "192.0.2.15" },
          siem: { name: "SIEM / SOC", address: "10.0.99.50" },
        },
        steps: [
          {
            title: "SYN Proxy & SYN Cookies Active",
            summary: "Edge challenges SYN packets without consuming server RAM",
            detail:
              "The Edge Proxy replies to SYN packets using cryptographic SYN Cookies (ISN). Spoofed connections never reach the Web Server, and legitimate users are served normally.",
            nodeStates: {
              waf: "SYN COOKIE",
              "web-server": "100% HEALTHY",
              "victim-browser": "CONNECTED",
            },
            facts: [
              { label: "RAM Allocation", value: "0 bytes for spoofed SYNs" },
              { label: "Availability", value: "Legitimate users stay online" },
            ],
          },
        ],
        events: {
          "syn-def-1": {
            packetLabel: "SYN Flood absorbed by SYN Proxy (0B RAM)",
            info: "SYN flood answered with stateless SYN Cookie, not forwarded to backend",
          },
          "syn-def-2": {
            packetLabel: "Alert DDOS_SYN_FLOOD_MITIGATED",
            info: "SYN flood mitigation active at edge proxy",
            inspector: {
              telemetry: {
                sensor: "Edge SYN Proxy / Kernel SYN Cookies",
                ruleName: "Stateless TCP SYN Cookie Validation",
                matchedInput: "Spike of 50k SYN/s without returning ACKs",
                explanation:
                  "Only clients that return an ACK with the hashed cookie sequence number are forwarded to the Web Server.",
              },
            },
          },
          "syn-def-3": {
            packetLabel: "Legitimate User Full Handshake → 200 OK",
            info: "Legitimate user passes SYN Cookie and accesses site normally",
          },
        },
        outro: {
          title: "SYN Flood Successfully Mitigated",
          subtitle: "Service remains available to legitimate users",
          summary:
            "SYN Cookies eliminate the need to allocate memory state for half-open connections, neutralizing SYN flood amplification.",
          facts: [
            { label: "Control", value: "TCP SYN Cookies + Edge Proxy" },
            { label: "Uptime", value: "Preserved" },
          ],
        },
      },
    },
  },

  "s3-public-bucket": {
    name: "Public Cloud Bucket",
    subtitle: "Archive exposure via open ACL/Policy",
    overview: {
      fullName: "Public Object Storage Misconfiguration & Data Exposure",
      description:
        "When an object storage bucket is granted public read access (Principal: '*') without Block Public Access, anyone on the internet can list bucket contents and anonymously download database backups or sensitive files.",
      facts: [
        { label: "Category", value: "Cloud / Infra (OWASP A01)" },
        { label: "Weakness", value: "CWE-732 (Incorrect Permission Assignment)" },
        { label: "ATT&CK", value: "T1530 (Data from Cloud Storage)" },
        { label: "Mitigation", value: "Block Public Access + KMS Encryption" },
      ],
    },
    mitigation: {
      title: "Enable Block Public Access + restrict IAM Principal & enforce KMS",
      explanation:
        "Enabling S3 Block Public Access at the account or bucket level overrides accidental public policies, while KMS encryption restricts decryption to authorized roles only.",
    },
    branches: {
      attack: {
        nodeLabels: {
          attacker: { name: "Attacker", address: "198.51.100.44" },
          internet: { name: "Internet", address: "Public Path" },
          "app-server": { name: "Object Storage", address: "prod-backups" },
        },
        steps: [
          {
            title: "Public Bucket Enumeration & Listing",
            summary: "Attacker discovers bucket is listable without authentication",
            detail:
              "The attacker scans common bucket names/subdomains and sends an anonymous GET /?list-type=2 request. Storage returns an XML listing of all backup files.",
            nodeStates: {
              attacker: "ENUMERATION",
              "app-server": "PUBLIC ACL",
            },
            facts: [
              { label: "Authentication", value: "None (Anonymous)" },
              { label: "Discovery", value: "db-dump-2026.sql.gz" },
            ],
          },
          {
            title: "Bulk Download of Database Archives",
            summary: "Backups downloaded directly without IAM credentials",
            detail:
              "Because Principal='*' permits GetObject, the entire production backup is downloaded by the attacker over the public internet.",
            nodeStates: {
              "app-server": "DATA LEAKED",
              attacker: "EXFIL COMPLETE",
            },
            facts: [
              { label: "Impact", value: "Customer Data Breach" },
              { label: "Size", value: "420 MB SQL archive" },
            ],
          },
        ],
        events: {
          "s3-atk-1": {
            packetLabel: "GET /?list-type=2 (Anonymous)",
            info: "Anonymous ListObjectsV2 on bucket prod-backups",
            inspector: {
              seenOn: "Internet → Object Storage",
              highlights: [
                {
                  label: "Publicly Exposed Bucket",
                  explanation:
                    "No Authorization/Signature v4 header is present, yet the bucket still allows listing file contents.",
                },
              ],
            },
          },
          "s3-atk-2": {
            packetLabel: "200 OK (db-dump-2026.sql.gz · 420 MB)",
            info: "GET /db-dump-2026.sql.gz succeeded without credentials",
          },
        },
        outro: {
          title: "Cloud Data Breach Occurred",
          subtitle: "Principal: '*' policy exposed private archives",
          summary:
            "Public access misconfiguration is one of the most common—and most easily preventable—causes of cloud data breaches.",
          facts: [
            { label: "Root Cause", value: "Bucket Policy Principal: '*'" },
            { label: "Fix", value: "Block Public Access + KMS" },
          ],
        },
      },
      defend: {
        nodeLabels: {
          attacker: { name: "Attacker", address: "198.51.100.44" },
          internet: { name: "Internet", address: "Public Path" },
          "app-server": { name: "Private Storage", address: "prod-backups" },
          siem: { name: "CloudTrail / SIEM", address: "10.0.99.50" },
        },
        steps: [
          {
            title: "Block Public Access Denies Anonymous Requests",
            summary: "Requests without IAM SigV4 are immediately blocked with 403",
            detail:
              "Block Public Access policies deny all anonymous access while CloudTrail logs the unauthorized access attempt to the SIEM.",
            nodeStates: {
              "app-server": "PRIVATE ONLY",
              siem: "CLOUDTRAIL",
            },
            facts: [
              { label: "Status", value: "403 AccessDenied" },
              { label: "Encryption", value: "SSE-KMS Enabled" },
            ],
          },
        ],
        events: {
          "s3-def-1": {
            packetLabel: "GET /?list-type=2 (Anonymous)",
            info: "Anonymous request targeting protected bucket",
          },
          "s3-def-2": {
            packetLabel: "CloudTrail: AccessDenied Logged",
            info: "CloudTrail logged anonymous ListObjectsV2 denied with 403",
            inspector: {
              telemetry: {
                sensor: "Cloud Storage IAM + CloudTrail",
                ruleName: "Block Public Access & Require SigV4 Auth",
                matchedInput: "Anonymous GetObject/ListBucket on prod-backups",
                explanation:
                  "Enabling BlockPublicPolicy prevents the bucket from being exposed publicly and enforces IAM SigV4 signing.",
              },
            },
          },
          "s3-def-3": {
            packetLabel: "403 AccessDenied",
            info: "HTTP/1.1 403 AccessDenied",
          },
        },
        outro: {
          title: "Cloud Storage Securely Isolated",
          subtitle: "Public access blocked at account level",
          summary:
            "Block Public Access paired with CloudTrail auditing ensures sensitive archives can never be accessed anonymously.",
          facts: [
            { label: "Control", value: "Block Public Access + IAM" },
            { label: "Data Exposed", value: "0 bytes" },
          ],
        },
      },
    },
  },

  "c2-lateral-movement": {
    name: "C2 Beacon & Lateral",
    subtitle: "SOC detection & Zero Trust isolation",
    overview: {
      fullName: "Command & Control Beaconing and Lateral Movement to AD",
      description:
        "Once a workstation is infected with malware, the agent sends periodic beacons to an external C2 server and attempts lateral movement toward the Domain Controller. This simulation contrasts a flat network against Zero Trust segmentation + EDR.",
      facts: [
        { label: "Category", value: "Defense / Blue Team SOC" },
        { label: "ATT&CK", value: "T1071 (C2) + T1021 (Lateral Movement)" },
        { label: "Final Target", value: "Domain Controller (AD)" },
        { label: "Mitigation", value: "EDR Isolate + Egress Filtering + ZTNA" },
      ],
    },
    mitigation: {
      title: "Enforce Zero Trust micro-segmentation + automated EDR isolation",
      vulnerableSnippet: `# Flat network: workstations freely reach DC ports 445/389 & unrestricted egress
allow: workstation -> any:any`,
      secureSnippet: `# Zero Trust + EDR: block endpoint-to-endpoint SMB, allow egress via verified proxy only
policy:
  workstation_egress: allowlist_proxy_only
  lateral_smb_445: deny
  edr_auto_contain_on: "C2_BEACON_PERIODIC"`,
      explanation:
        "Restricting lateral access (ports 445/3389) from workstations and enabling automated EDR quarantine upon C2 beacon detection breaks the attack chain before the Domain Controller falls.",
    },
    branches: {
      attack: {
        nodeLabels: {
          "victim-browser": { name: "Infected Endpoint", address: "192.0.2.15" },
          router: { name: "Edge Router", address: "192.0.2.1" },
          internet: { name: "Internet", address: "Public Path" },
          "c2-server": { name: "C2 Server", address: "198.51.100.99" },
          "domain-controller": { name: "Domain Controller", address: "10.0.0.10" },
        },
        steps: [
          {
            title: "Malware Sends Beacons to C2",
            summary: "Periodic outbound HTTPS connections to C2 Server",
            detail:
              "The infected endpoint contacts the external Command & Control server to fetch instructions and credential-harvesting tools.",
            nodeStates: {
              "victim-browser": "BEACON",
              "c2-server": "TASKING",
            },
            facts: [
              { label: "Interval", value: "Every 30 seconds (10% jitter)" },
              { label: "Egress Filter", value: "Unrestricted" },
            ],
          },
          {
            title: "Lateral Movement to Domain Controller",
            summary: "Attacker abuses local credentials over SMB",
            detail:
              "On a flat network without micro-segmentation, the attacker executes commands remotely via SMB (445) against the Domain Controller to take over the entire domain.",
            nodeStates: {
              "domain-controller": "COMPROMISED",
            },
            facts: [
              { label: "Protocol", value: "SMB / Kerberos (445)" },
              { label: "Impact", value: "Domain Admin Takeover" },
            ],
          },
        ],
        events: {
          "c2-atk-1": {
            packetLabel: "HTTPS Beacon → 198.51.100.99",
            info: "Periodic C2 check-in from infected endpoint",
          },
          "c2-atk-2": {
            packetLabel: "Task: Dump LSASS & Lateral SMB",
            info: "C2 issues lateral movement tasking",
          },
          "c2-atk-3": {
            packetLabel: "SMB Lateral Execution → 10.0.0.10:445",
            info: "Lateral authentication & service execution on Domain Controller",
          },
        },
        outro: {
          title: "Domain Controller Compromised",
          subtitle: "Unrestricted egress & flat network accelerate escalation",
          summary:
            "Without outbound beacon monitoring and internal SMB restrictions, a single infected endpoint can bring down the entire Active Directory.",
          facts: [
            { label: "Root Cause", value: "Flat LAN + no EDR containment" },
            { label: "Fix", value: "Zero Trust + Egress Proxy" },
          ],
        },
      },
      defend: {
        nodeLabels: {
          "victim-browser": { name: "Endpoint (Isolated)", address: "192.0.2.15" },
          router: { name: "ZTNA / Firewall", address: "192.0.2.1" },
          siem: { name: "EDR + SIEM SOC", address: "10.0.99.50" },
          "domain-controller": { name: "Domain Controller", address: "10.0.0.10" },
        },
        steps: [
          {
            title: "SIEM Detects Beacon Pattern & Isolates Host",
            summary: "Firewall severs C2 egress and blocks lateral SMB",
            detail:
              "EDR and the ZTNA Firewall detect the unregistered C2 beacon pattern, automatically quarantine the endpoint, and block all SMB traffic toward the Domain Controller.",
            nodeStates: {
              "victim-browser": "EDR QUARANTINE",
              router: "DENY 445",
              siem: "CONTAINED",
              "domain-controller": "PROTECTED",
            },
            facts: [
              { label: "Automated Response", value: "Host Isolation < 2 seconds" },
              { label: "AD Status", value: "Safe (0 lateral sessions)" },
            ],
          },
        ],
        events: {
          "c2-def-1": {
            packetLabel: "C2 Egress Blocked by Egress Policy",
            info: "Connection to unknown C2 IP severed by ZTNA Firewall",
          },
          "c2-def-2": {
            packetLabel: "EDR Auto-Contain: Host 192.0.2.15 Isolated",
            info: "EDR quarantined endpoint & blocked SMB port 445 to AD",
            inspector: {
              telemetry: {
                sensor: "EDR + ZTNA Micro-Segmentation",
                ruleName: "Auto-Isolate Host on C2 Detection & Block Lateral SMB",
                matchedInput: "Periodic HTTPS Beacon → 198.51.100.99 + SMB 445 Probe",
                explanation:
                  "Zero Trust policies restrict east-west communication between workstations and core servers, while EDR severs network access on the infected host before escalation.",
              },
            },
          },
        },
        outro: {
          title: "Attack Stopped Before Lateral Movement",
          subtitle: "Zero Trust & EDR Containment protect Domain Controller",
          summary:
            "Combining an egress allowlist, east-west SMB blocking, and automated EDR quarantine contains the incident to a single device.",
          facts: [
            { label: "Control", value: "EDR Isolation + ZTNA" },
            { label: "Business Impact", value: "Domain Controller Safe" },
          ],
        },
      },
    },
  },
};
