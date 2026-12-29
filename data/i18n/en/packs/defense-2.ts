import type { CompactEnTranslation } from "../types";

export const DEFENSE_PACK_EN_2: Record<string, CompactEnTranslation> = {
  "ransomware-canary": {
    name: "Ransomware Canary",
    subtitle: "Detecting mass encryption with decoy files",
    fullName: "Ransomware Mass Encryption Detection via Canary Files",
    description:
      "Ransomware begins rapidly encrypting user documents and file shares. The defense system plants decoy (canary) files that trigger instant process termination and isolation when touched.",
    targetLabel: "Endpoint & File Server + Backup",
    mitigationSummary: "EDR Canary Trap + Immutable Backup",
    nodeNames: {
      "victim-browser": { name: "Infected Host" },
    },
    attackFlow: {
      step1Title: "Mass Encryption Process Underway",
      step1Summary: "Renames hundreds of files to .locked per second",
      step1Detail:
        "Without I/O behavioral detection, the malicious process overwrites thousands of files and deletes shadow copies.",
      step1Badge: "ENCRYPTING",
      step2Title: "File Share & Backups Encrypted Too",
      step2Summary: "Operations crippled and data locked",
      step2Detail:
        "Ransomware reaches mapped network drives and encrypts writable backups.",
      step2Badge: "DATA LOCKED",
      packet1Label: "SMB2 WRITE / RENAME (*.locked × 500/s)",
      packet1Info: "Mass rename & encryption operations against file share",
      packet2Label: "README_RANSOM.txt Written",
      packet2Info: "All production documents have been encrypted",
      outroTitle: "Ransomware Impact Spreads",
      outroSubtitle: "No I/O behavioral detection or immutable backup",
      outroSummary:
        "Deploy EDR canary detection, restrict SMB shares, and maintain offline/immutable (WORM) backups.",
    },
    defendFlow: {
      stepTitle: "Canary File Tripped → EDR Kill & Isolation",
      stepSummary: "Process frozen on the 2nd file + Immutable Backup safe",
      stepDetail:
        "As soon as the process modifies a hidden decoy file, EDR kills the PID, severs the SMB session, and restores from an immutable snapshot.",
      guardBadge: "CANARY KILL",
      ruleName: "Terminate Process When Canary File Is Modified",
      sensor: "EDR Behavioral + Immutable Storage",
      matchedInput: "Unknown process modified _canary_doc.docx + high entropy",
      explanation:
        "Canary files are never accessed by normal users, making any modification a high-confidence ransomware indicator.",
      mitigationHint:
        "Follow the 3-2-1-1-0 backup rule with at least 1 immutable or air-gapped copy.",
      blockPacketLabel: "PID Terminated · SMB Session Cut · Snapshot Ready",
      blockInfo: "Process frozen within milliseconds before spreading",
      outroTitle: "Ransomware Stopped Early",
      outroSubtitle: "File shares & immutable backups preserved",
      outroSummary:
        "EDR canary traps paired with immutable snapshots minimize ransomware blast radius.",
    },
    mitigation: {
      title: "Enable EDR ransomware protection & Object Lock (WORM) on backups",
      explanation:
        "Object Lock prevents deletion or encryption of backups even by administrator accounts.",
    },
  },

  "api-bot-ratelimit": {
    name: "API Scraping & Bot",
    subtitle: "Bot scraping detection & rate-limit mitigation",
    fullName: "Automated API Scraping vs Behavioral Bot Defense",
    description:
      "Distributed bots scrape the pricing catalog and hammer expensive endpoints (/api/search) thousands of times per minute without pause, driving up infrastructure bills.",
    targetLabel: "Public Search & Catalog API",
    mitigationSummary: "Token Bucket + TLS/Header Fingerprinting",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Network" },
    },
    attackFlow: {
      step1Title: "Bots Send 10,000 Search Requests",
      step1Summary: "Exhausts database queries & inflates cloud costs",
      step1Detail:
        "Without rate limits or bot challenges, scrapers automatically siphon the entire product catalog.",
      step1Badge: "SCRAPING",
      step2Title: "API Latency Degrades for Real Users",
      step2Summary: "Auto-scaling triggered & server costs spike",
      step2Detail: "Bot traffic monopolizes backend capacity.",
      step2Badge: "OVERLOAD",
      packet1Label: "GET /api/search?page=1..5000 (Bot)",
      packet1Info: "Rapid automated requests with no human pacing",
      packet2Label: "200 OK (Full Catalog Extracted)",
      packet2Info: "Business data harvested in bulk by scraper",
      outroTitle: "API Exhausted by Scraper Bots",
      outroSubtitle: "No quota limits or bot challenges enforced",
      outroSummary:
        "Enforce per-IP/token rate limiting and bot management at the CDN edge.",
    },
    defendFlow: {
      stepTitle: "Edge Bot Challenge + Token Bucket Rate Limit",
      stepSummary: "Bot traffic is held at the edge without hitting backend",
      stepDetail:
        "The WAF inspects TLS fingerprints & request patterns, throttles bursts with HTTP 429, and only forwards legitimate browser traffic.",
      guardBadge: "BOT SHIELD",
      ruleName: "Rate Limit & Auto-Challenge Scraper Bots",
      sensor: "Edge Bot Defense + SIEM",
      matchedInput: "JA3/TLS headless anomaly + >120 req/min on /api/search",
      explanation:
        "Stopping bots at the CDN/WAF layer saves origin CPU and egress bandwidth costs.",
      mitigationHint:
        "Require cursor-based pagination and API key authentication for heavy endpoints.",
      blockPacketLabel: "429 Too Many Requests / JS Challenge",
      blockInfo: "Scraper stopped at the edge before reaching the origin",
      outroTitle: "Scraping & Bots Mitigated",
      outroSubtitle: "Origin server stays fast for real users",
      outroSummary:
        "Tiered rate limiting and edge fingerprinting protect API availability.",
    },
    mitigation: {
      title: "Configure token-bucket rate limiting at the edge and cap page size",
      explanation:
        "Dropping excess traffic at the reverse proxy shields backend services.",
    },
  },

  "shadow-api-gateway": {
    name: "Shadow API Discovery",
    subtitle: "Forgotten legacy v1 endpoint left unprotected",
    fullName: "Shadow / Legacy API Exploitation vs API Gateway Governance",
    description:
      "The team ships a hardened /api/v2/users endpoint but forgets to decommission /api/v1/users, which lacks rate limiting and updated authorization checks.",
    targetLabel: "Legacy API Endpoint (/api/v1)",
    mitigationSummary: "API Gateway Inventory + Sunset Deprecation",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Network" },
    },
    attackFlow: {
      step1Title: "Discover /api/v1 via JS Bundle / Wayback",
      step1Summary: "Legacy endpoint remains live in production",
      step1Detail:
        "The attacker extracts old routes from source maps or URL archives and calls them directly.",
      step1Badge: "SHADOW API",
      step2Title: "Bypass v2 Security Controls",
      step2Summary: "v1 leaks data without updated authorization",
      step2Detail:
        "The v1 service still returns sensitive fields that were stripped from v2.",
      step2Badge: "V1 LEAK",
      packet1Label: "GET /api/v1/users/export",
      packet1Info: "Queries an unmonitored legacy route",
      packet2Label: "200 OK (Legacy Data Exposed)",
      packet2Info: "Shadow endpoint leaks user data",
      outroTitle: "Shadow API Exploited",
      outroSubtitle: "Legacy API version missed security updates",
      outroSummary:
        "Maintain an OpenAPI inventory at the API Gateway and sunset deprecated endpoints on schedule.",
    },
    defendFlow: {
      stepTitle: "API Gateway Schema Enforcement & Deprecation",
      stepSummary: "Routes absent from OpenAPI v2 return 410/404",
      stepDetail:
        "The API Gateway only allows endpoints registered in the active OpenAPI spec and permanently retires /api/v1.",
      guardBadge: "SCHEMA GATE",
      ruleName: "Block Shadow / Deprecated APIs Outside OpenAPI Spec",
      sensor: "API Gateway Governance + SIEM",
      matchedInput: "Hit on deprecated route /api/v1/users/export",
      explanation:
        "OpenAPI-driven governance ensures no undocumented endpoints remain exposed in production.",
      mitigationHint:
        "Strip source maps from public builds and audit API routes on every release.",
      blockPacketLabel: "410 Gone (API v1 Retired)",
      blockInfo: "Gateway blocks legacy endpoint access & alerts SOC",
      outroTitle: "Shadow API Shut Down",
      outroSubtitle: "All endpoints governed by a single gateway policy",
      outroSummary:
        "Centralized API inventory and sunset policies prevent legacy version exposure.",
    },
    mitigation: {
      title: "Lock API Gateway routing strictly to the active OpenAPI contract",
      vulnerableSnippet: `routes:\n  - path: /api/v1/* # left active indefinitely`,
      explanation:
        "Strict OpenAPI routing prevents undocumented endpoints from being exposed.",
    },
  },

  "rdp-honeypot-trap": {
    name: "RDP & Honeypot",
    subtitle: "Catching lateral intruders via decoy ports",
    fullName: "Lateral RDP Brute Force vs Deception Honeypot",
    description:
      "An intruder on the internal network scans RDP (port 3389) to pivot to other servers. Blue Team deploys a decoy server (honeypot) so the very first touch fires a high-confidence alarm.",
    targetLabel: "Internal Network & Deception Honeypot",
    mitigationSummary: "RDP via Bastion MFA + Honeypot Decoy",
    nodeNames: {
      "victim-browser": { name: "Intruder Host" },
      router: { name: "Internal LAN" },
      "app-server": { name: "Prod Server" },
    },
    attackFlow: {
      step1Title: "Scan & Brute-Force Internal RDP (3389)",
      step1Summary: "Tries credentials across the server subnet",
      step1Detail:
        "The attacker scans port 3389 across the internal subnet looking for administrative servers.",
      step1Badge: "RDP SCAN",
      step2Title: "Login to Production Server Succeeds",
      step2Summary: "No internal scan detection in place",
      step2Detail:
        "The intruder logs into a production server over RDP without MFA.",
      step2Badge: "RDP ACCESS",
      packet1Label: "TCP/3389 RDP Negotiation",
      packet1Info: "Lateral connection to port 3389 on internal network",
      packet2Label: "Interactive Desktop Session Opened",
      packet2Info: "Remote desktop session established on production server",
      outroTitle: "Intruder Moves Freely via RDP",
      outroSubtitle: "Internal port 3389 open without MFA or deception traps",
      outroSummary:
        "Place RDP behind an MFA-enforced Bastion/PAM and deploy decoy honeypots for early detection.",
    },
    defendFlow: {
      stepTitle: "Intruder Touches Honeypot → Critical Alert",
      stepSummary: "Zero false-positive alert triggers instant isolation",
      stepDetail:
        "Because legitimate users never connect to honeypot IP 10.0.10.99, a single SYN packet to honeypot port 3389 immediately isolates the source host.",
      guardBadge: "DECEPTION HIT",
      ruleName: "Internal Honeypot Interaction — Isolate Source Host",
      sensor: "Deception Honeypot + SIEM",
      matchedInput: "192.0.2.15 → 10.0.10.99:3389 (Honeypot Decoy)",
      explanation:
        "Unlike noisy firewall logs, interaction with a decoy honeypot carries nearly 100% attack certainty.",
      mitigationHint:
        "Require Network Level Authentication (NLA) + MFA on the RDP Bastion.",
      blockPacketLabel: "Tarpit + Host 192.0.2.15 Quarantined",
      blockInfo: "Honeypot stalls the intruder & EDR isolates the source host",
      outroTitle: "Intruder Caught by Deception Trap",
      outroSubtitle: "Zero false-positive lateral movement detection",
      outroSummary:
        "Deception honeypots combined with Bastion MFA accelerate internal threat detection.",
    },
    mitigation: {
      title: "Restrict RDP through an MFA Bastion and deploy internal decoys",
      explanation:
        "RDP access is permitted only via the bastion, and touching a decoy triggers automatic isolation.",
    },
  },
};
