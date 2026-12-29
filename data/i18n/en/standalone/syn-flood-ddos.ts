import type { FullEnTranslation } from "../types";

export const SYN_FLOOD_DDOS_EN: FullEnTranslation = {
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
};
