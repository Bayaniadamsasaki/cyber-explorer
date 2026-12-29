import type { CompactEnTranslation } from "../types";

export const NETWORK_PACK_EN_3: Record<string, CompactEnTranslation> = {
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
