import type { CompactEnTranslation } from "./types";

export const DEFENSE_PACK_EN: Record<string, CompactEnTranslation> = {
  "phishing-dmarc": {
    name: "Email Spoofing / Phish",
    subtitle: "Domain sender spoofing & DMARC defense",
    fullName: "Executive Email Spoofing vs SPF, DKIM & DMARC Reject",
    description:
      "An attacker sends an email impersonating the CEO (@company.example) from an external SMTP server to trick finance staff into wiring funds.",
    targetLabel: "Employee Mail Gateway",
    mitigationSummary: "SPF + DKIM + DMARC p=reject",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Network" },
      "victim-browser": { name: "Employee Inbox" },
    },
    attackFlow: {
      step1Title: "Send Email From Spoofed SMTP Server",
      step1Summary: "From: ceo@company.example header is forged",
      step1Detail:
        "Because the domain only publishes DMARC p=none, the gateway still forwards the spoofed email to the inbox.",
      step1Badge: "SPOOF MAIL",
      step2Title: "Email Arrives in Inbox Looking Legitimate",
      step2Summary: "Victim is deceived by an urgent wire transfer request",
      step2Detail:
        "The user sees a sender display name and domain identical to the real CEO.",
      step2Badge: "DELIVERED",
      packet1Label: "SMTP DATA (From: ceo@company.example)",
      packet1Info: "Sender IP not listed in SPF, no valid DKIM signature",
      packet2Label: "Delivered to Inbox (Spoofed BEC)",
      packet2Info: "Spoofed message lands in the victim's inbox",
      outroTitle: "BEC / Email Spoofing Attack Succeeded",
      outroSubtitle: "DMARC policy does not yet reject forged senders",
      outroSummary:
        "Enforce SPF, DKIM signing, and upgrade the DMARC policy to p=reject.",
    },
    defendFlow: {
      stepTitle: "SPF + DKIM + DMARC (p=reject) Drops the Email",
      stepSummary: "Gateway rejects unverified messages at the SMTP stage",
      stepDetail:
        "The Mail Gateway checks SPF & DKIM; both fail, and the DMARC p=reject policy commands a hard reject plus an RUA report.",
      guardBadge: "DMARC REJECT",
      ruleName: "Reject Spoofed Email Failing SPF/DKIM via DMARC",
      sensor: "Secure Email Gateway",
      matchedInput: "SPF=fail & DKIM=none on From: company.example",
      explanation:
        "DMARC p=reject stops forged emails impersonating your domain before they ever reach the inbox.",
      mitigationHint: "Monitor DMARC aggregate (RUA) reports regularly.",
      blockPacketLabel: "550 5.7.1 Rejected by DMARC Policy",
      blockInfo: "Spoofed email rejected before touching the inbox",
      outroTitle: "Email Spoofing Blocked",
      outroSubtitle: "Organization domain is protected by DMARC",
      outroSummary:
        "SPF, DKIM, and DMARC p=reject preserve the trustworthiness of email communications.",
    },
    mitigation: {
      title: "Publish a DMARC DNS TXT record with a p=reject policy",
      explanation:
        "p=reject instructs receiving mail servers to discard emails that fail SPF/DKIM alignment.",
    },
  },

  "https-dlp-exfil": {
    name: "DLP Data Exfiltration",
    subtitle: "Detecting bulk outbound uploads of sensitive data",
    fullName: "Insider / Malware Bulk Exfiltration vs Cloud DLP",
    description:
      "A compromised account compresses customer records and attempts to upload them to an external personal cloud storage service over HTTPS.",
    targetLabel: "Egress Proxy & Data Loss Prevention",
    mitigationSummary: "Egress Proxy + CASB/DLP Content Inspection",
    nodeNames: {
      "c2-server": { name: "External Personal Cloud" },
    },
    attackFlow: {
      step1Title: "Upload Customer ZIP Archive to External Cloud",
      step1Summary: "HTTPS traffic bypasses egress proxy inspection",
      step1Detail:
        "The user uploads an 80 MB archive containing national IDs and card numbers through a browser to a file-sharing site.",
      step1Badge: "EXT UPLOAD",
      step2Title: "Sensitive Data Leaves the Organization",
      step2Summary: "No DLP or personal cloud site restrictions in place",
      step2Detail:
        "The archive is stored outside corporate control with no audit trail of the file contents.",
      step2Badge: "EXFIL SUCCESS",
      packet1Label: "POST /upload (customers-pii.zip · 80 MB)",
      packet1Info: "Large upload to an unsanctioned file-sharing domain",
      packet2Label: "200 OK (File Stored Externally)",
      packet2Info: "Sensitive data exits the network perimeter",
      outroTitle: "Data Leakage Over Web Egress",
      outroSubtitle: "Proxy inspects neither destinations nor PII patterns",
      outroSummary:
        "Deploy a Secure Web Gateway (SWG) + DLP to block uploads to personal cloud storage.",
    },
    defendFlow: {
      stepTitle: "SWG + DLP Blocks Upload Containing PII",
      stepSummary: "Content classification detects PII patterns & severs upload",
      stepDetail:
        "The DLP proxy scans uploads to unmanaged sites, detects thousands of sensitive data patterns, terminates the connection, and fires an alert.",
      guardBadge: "DLP BLOCK",
      ruleName: "Block Bulk PII Uploads to Unmanaged Cloud Storage",
      sensor: "Secure Web Gateway + DLP",
      matchedInput: "Upload customers-pii.zip (80MB) to unmanaged storage",
      explanation:
        "CASB/SWG controls prevent corporate data from being copied to personal storage accounts.",
      mitigationHint:
        "Also enforce sensitive document labeling (IRM/AIP) so files stay encrypted even if moved.",
      blockPacketLabel: "403 Blocked by Corporate DLP Policy",
      blockInfo: "Upload aborted & SOC receives a DLP alert",
      outroTitle: "Data Exfiltration Thwarted",
      outroSubtitle: "Sensitive data remains under corporate control",
      outroSummary:
        "SWG and DLP provide visibility and data loss prevention at the egress path.",
    },
    mitigation: {
      title: "Block unmanaged file-sharing sites & enable DLP inspection",
      explanation:
        "DLP policies sever outbound transfers of classified data leaving the organization.",
    },
  },

  "fileless-powershell": {
    name: "Fileless PowerShell",
    subtitle: "In-memory IEX execution + AMSI/EDR defense",
    fullName: "Living-off-the-Land PowerShell Fileless Execution vs AMSI",
    description:
      "An attacker avoids writing malware files to disk (evading traditional antivirus) by running a Base64-encoded PowerShell script directly in RAM via Invoke-Expression (IEX).",
    targetLabel: "Windows Endpoint & AMSI/EDR",
    mitigationSummary: "AMSI + Script Block Logging + Constrained Language",
    nodeNames: {
      internet: { address: "Public Network" },
    },
    attackFlow: {
      step1Title: "Execute powershell -EncodedCommand",
      step1Summary: "Downloads payload directly into memory (IEX)",
      step1Detail:
        "The process calls DownloadString() and executes the script in RAM without ever touching the disk.",
      step1Badge: "FILELESS RAM",
      step2Title: "Payload Runs to Harvest Credentials",
      step2Summary: "File-based AV sees no malicious binary",
      step2Detail:
        "Conventional antivirus misses the execution because no .exe file is written to the hard drive.",
      step2Badge: "IN-MEMORY",
      packet1Label: "GET /stage2.ps1 (DownloadString to RAM)",
      packet1Info: "Downloads PowerShell script directly into memory",
      packet2Label: "In-Memory Execution Bypasses File AV",
      packet2Info: "Script executes with zero file artifacts on disk",
      outroTitle: "Fileless Execution Evaded Traditional AV",
      outroSubtitle: "Living-off-the-Land abuses legitimate OS binaries",
      outroSummary:
        "Enable AMSI, PowerShell Script Block Logging (Event 4104), and Constrained Language Mode.",
    },
    defendFlow: {
      stepTitle: "AMSI & Script Block Logging Inspect Memory",
      stepSummary: "Decoded script is intercepted right before eval",
      stepDetail:
        "AMSI receives the decoded script buffer in memory prior to execution, detects malicious patterns, and terminates the process.",
      guardBadge: "AMSI BLOCK",
      ruleName: "Block Fileless PowerShell Script via AMSI",
      sensor: "AMSI + EDR + SIEM",
      matchedInput: "Event 4104: IEX (New-Object Net.WebClient).DownloadString(...)",
      explanation:
        "AMSI sees the exact script the interpreter is about to run after Base64 decoding or deobfuscation.",
      mitigationHint:
        "Enforce AppLocker/WDAC with PowerShell Constrained Language Mode for non-admin users.",
      blockPacketLabel: "AMSI_RESULT_DETECTED · Process Terminated",
      blockInfo: "Execution aborted before running the script & logged to SIEM",
      outroTitle: "Fileless Attack Stopped",
      outroSubtitle: "AMSI memory inspection defeats obfuscation",
      outroSummary:
        "Combining AMSI, Event 4104, and EDR behavioral detection catches fileless attacks.",
    },
    mitigation: {
      title: "Enable Script Block Logging + Constrained Language Mode",
      explanation:
        "Constrained Language Mode restricts access to dangerous .NET types inside PowerShell.",
    },
  },

  "webshell-fim": {
    name: "Web Shell & FIM",
    subtitle: "Detecting PHP/JSP backdoors via File Integrity",
    fullName: "Web Shell Persistence & File Integrity Monitoring (FIM)",
    description:
      "An attacker uploads a web shell script (shell.php?cmd=...) through a file upload flaw, gaining persistent remote command execution on the web server.",
    targetLabel: "Web Server & Uploads Directory",
    mitigationSummary: "Disable Execution in Uploads + FIM Alert",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Network" },
    },
    attackFlow: {
      step1Title: "Upload shell.php to Public Folder",
      step1Summary: "Bypasses upload file-type validation",
      step1Detail:
        "The server stores the PHP script in the /uploads folder where PHP execution is permitted.",
      step1Badge: "UPLOAD SHELL",
      step2Title: "Execute OS Commands via HTTP GET",
      step2Summary: "GET /uploads/shell.php?cmd=whoami",
      step2Detail:
        "The attacker maintains a persistent backdoor on the web server accessible at that URL.",
      step2Badge: "BACKDOOR",
      packet1Label: "POST /upload (shell.php)",
      packet1Info: "Uploads a web shell into a web-executable directory",
      packet2Label: "GET /uploads/shell.php?cmd=id → 200 OK",
      packet2Info: "Remote command execution via web shell",
      outroTitle: "Persistent Web Shell Active",
      outroSubtitle: "Uploads directory permits script execution",
      outroSummary:
        "Store uploads in separate Object Storage, disable script execution in upload folders, and deploy File Integrity Monitoring.",
    },
    defendFlow: {
      stepTitle: "Isolated Object Storage + Real-Time FIM Alert",
      stepSummary: "Non-executable upload folder & file changes trigger alerts",
      stepDetail:
        "The web server denies script execution inside /uploads, while File Integrity Monitoring (FIM) detects the unauthorized new file.",
      guardBadge: "NO-EXEC + FIM",
      ruleName: "Block Upload Script Execution & Alert FIM on New File",
      sensor: "FIM Agent + Web Server Config",
      matchedInput: "New file /var/www/uploads/shell.php detected by FIM",
      explanation:
        "User-uploaded files must never be executed by PHP/Python/Node interpreters on the web server.",
      mitigationHint: "Mount the container root filesystem as read-only.",
      blockPacketLabel: "403 / Plaintext Download + FIM Alert",
      blockInfo: "Script is not executed & SOC immediately quarantines the file",
      outroTitle: "Web Shell Cannot Execute",
      outroSubtitle: "Storage isolation & FIM close persistence",
      outroSummary:
        "Non-executable uploads and FIM protect production code integrity.",
    },
    mitigation: {
      title: "Disable PHP/script interpreters in the uploads directory",
      explanation:
        "Store all uploaded files in S3/Object Storage separated from the application server.",
    },
  },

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

  "canary-token-trap": {
    name: "Canary Token Trap",
    subtitle: "Trap secret thieves using decoy API keys",
    fullName: "Honey Credential / Canary Token Intrusion Detection",
    description:
      "An attacker hunts for .env files or credential tables to steal cloud/database API keys. Blue Team plants Canary Tokens (monitored fake credentials) so their first use immediately alerts the SOC.",
    targetLabel: "Config Files & Honey Credential",
    mitigationSummary: "Canary API Key + Auto-Revoke Session",
    nodeNames: {
      attacker: { name: "Intruder" },
      internet: { address: "Public Network" },
    },
    attackFlow: {
      step1Title: "Intruder Attempts to Use Stolen Credentials",
      step1Summary: "AKIA_HONEY_CANARY token tested against API endpoint",
      step1Detail:
        "After exfiltrating a decoy config file, the intruder tests the API key unaware that it is a Canary Token.",
      step1Badge: "TEST TOKEN",
      step2Title: "Intruder Assumes Key Is Valid (No Early Detection)",
      step2Summary: "Without canaries, intruders freely test many keys",
      step2Detail:
        "If an organization lacks canary traps, credential theft often goes unnoticed for weeks until a major breach.",
      step2Badge: "SILENT STEAL",
      packet1Label: "GET /v1/whoami (Bearer AKIA_CANARY_99)",
      packet1Info: "Attacker tests stolen credentials against the API",
      packet2Label: "200 Decoy / Delay (No Active Alarm)",
      packet2Info: "Real keys risk abuse when unmonitored",
      outroTitle: "Undetected Credential Theft Risk",
      outroSubtitle: "Without canary traps, intruders operate unseen",
      outroSummary:
        "Plant Canary Tokens in decoy files or DB rows so first use fires a high-confidence SOC alert.",
    },
    defendFlow: {
      stepTitle: "Canary Token Triggered → High-Fidelity SOC Alert",
      stepSummary: "Decoy key triggers IP tracking & automatic access revocation",
      stepDetail:
        "As soon as AKIA_CANARY_99 is used, the Canary Gateway logs the IP and User-Agent, fires a critical SIEM alert, and blocks the attacker's session.",
      guardBadge: "CANARY HIT",
      ruleName: "Honey Credential Used — Trigger High-Confidence SOC Alert",
      sensor: "Canary Token Gateway + SIEM",
      matchedInput: "Authorization: Bearer AKIA_CANARY_99 from 198.51.100.44",
      explanation:
        "Since legitimate employees and systems never use Canary Tokens, every hit yields ~100% intrusion detection accuracy.",
      mitigationHint:
        "Place distinct Canary Tokens per server/repo to pinpoint the exact leak source.",
      blockPacketLabel: "403 Token Trap Triggered + IP Blocked",
      blockInfo: "SIEM receives real-time alert & blocks attacker IP",
      outroTitle: "Intruder Detected Instantly by Canary",
      outroSubtitle: "Early credential theft detection with zero false positives",
      outroSummary:
        "Canary Tokens slash breach detection time from months to seconds.",
    },
    mitigation: {
      title: "Monitor honey credential usage to trigger instant alerts & blocks",
      vulnerableSnippet: `// Without a canary trap: decoy keys only return a standard 401`,
      explanation:
        "Canary keys act as tripwires that immediately report credential abuse attempts.",
    },
  },

  "dns-sinkholing": {
    name: "DNS Sinkholing",
    subtitle: "Redirect C2 domains to an internal sinkhole IP",
    fullName: "Malicious Domain DNS Sinkholing & C2 Containment",
    description:
      "Malware on the internal network tries to resolve a Command & Control domain (evil-c2.example) to fetch instructions. The internal DNS Resolver, backed by threat intelligence, redirects resolution to a local Sinkhole IP.",
    targetLabel: "Internal Recursive DNS Resolver",
    mitigationSummary: "DNS RPZ Sinkhole + SIEM Telemetry",
    nodeNames: {
      "victim-browser": { name: "Infected Host" },
      "c2-server": { name: "Real C2 Server" },
    },
    attackFlow: {
      step1Title: "Malware Queries C2 Domain via DNS",
      step1Summary: "Looking up the IP address of evil-c2.example",
      step1Detail:
        "The infected host sends a DNS A record query for an external C2 domain with no threat-intel filter on the resolver.",
      step1Badge: "C2 LOOKUP",
      step2Title: "Resolver Returns Real C2 IP",
      step2Summary: "Malware connects to the external C2 server",
      step2Detail:
        "Because the domain is unblocked, the resolver returns the C2 IP and malware establishes an outbound command channel.",
      step2Badge: "C2 CONNECTED",
      packet1Label: "DNS Query A evil-c2.example",
      packet1Info: "C2 domain resolved without a Response Policy Zone block",
      packet2Label: "Beacon HTTPS → 198.51.100.99",
      packet2Info: "Malware successfully contacts the Command & Control server",
      outroTitle: "C2 Communication Flows Unimpeded",
      outroSubtitle: "DNS resolver returns the attacker's server address",
      outroSummary:
        "Enable DNS Response Policy Zones (RPZ) / Threat Intel Sinkholing to sever C2 channels at the DNS layer.",
    },
    defendFlow: {
      stepTitle: "DNS RPZ Redirects evil-c2.example to Sinkhole 10.0.99.99",
      stepSummary: "C2 channel severed & infected host immediately identified",
      stepDetail:
        "The internal resolver matches the domain against Threat Intel feeds, returns the local Sinkhole IP (10.0.99.99), and logs the requesting host IP to SIEM.",
      guardBadge: "DNS SINKHOLE",
      ruleName: "Redirect C2/Malware Domains to Internal Sinkhole IP",
      sensor: "DNS RPZ Resolver + SIEM",
      matchedInput: "DNS Query A evil-c2.example from 192.0.2.15",
      explanation:
        "Unlike a plain NXDOMAIN block, a sinkhole captures follow-up host traffic so SOC knows exactly which machine is infected.",
      mitigationHint:
        "Pair DNS Sinkholing with firewall blocks on direct outbound DNS/DoH (ports 53/853).",
      blockPacketLabel: "DNS Answer → 10.0.99.99 (Sinkhole)",
      blockInfo: "C2 domain redirected to sinkhole & SOC alert triggered",
      outroTitle: "C2 Channel Severed via DNS Sinkholing",
      outroSubtitle: "Malware fails to reach C2 & infected host is traced",
      outroSummary:
        "DNS RPZ Sinkholing is a fast, low-cost control to disrupt malware communications.",
    },
    mitigation: {
      title: "Configure Response Policy Zones (RPZ) pointing to an internal sinkhole IP",
      vulnerableSnippet: `# Resolver forwards all outbound domains without a threat-intel RPZ`,
      secureSnippet: `# BIND / Unbound RPZ Sinkhole Zone\nevil-c2.example.   IN  A   10.0.99.99   ; Sinkhole IP + SIEM Log`,
      explanation:
        "Every query to a C2 domain resolves to a local sinkhole IP that triggers a SOC investigation.",
    },
  },

  "insider-threat": {
    name: "Insider Threat",
    subtitle: "Abuse of legitimate admin privileges outside business hours",
    fullName: "Malicious Privileged Insider Data Theft & Backdoor Persistence",
    description:
      "An employee with legitimate admin access (or an account slated for resignation) logs in at 2:00 AM, creates a backup admin account, and exports the entire customer database to personal cloud storage.",
    targetLabel: "Customer Database & Internal IAM",
    mitigationSummary: "PAM Just-in-Time (JIT) + UEBA Anomaly Lock",
    nodeNames: {
      "victim-browser": { name: "Internal Admin (Insider)" },
      router: { name: "Internal VPN" },
    },
    attackFlow: {
      step1Title: "Legitimate Admin Logs In at 02:00 AM & Dumps DB",
      step1Summary: "Uses valid credentials without triggering failed-login alarms",
      step1Detail:
        "Because the account holds permanent full privileges (standing privilege), firewalls and standard auth treat the traffic as legitimate.",
      step1Badge: "ABUSE PRIV",
      step2Title: "Exfiltrates 1.5M Records & Plants Backdoor Account",
      step2Summary: "Database copied before employment ends",
      step2Detail:
        "The insider downloads a full SQL dump while adding an SSH key or spare user to retain access after resigning.",
      step2Badge: "INSIDER LEAK",
      packet1Label: "PGSQL pg_dump customers_prod (02:14 AM)",
      packet1Info:
        "Authorized access copies all customer PII tables outside business hours",
      packet2Label: "CREATE USER svc_backup SUPERUSER",
      packet2Info: "Backdoor account created by internal admin",
      outroTitle: "Major Data Breach by an Insider",
      outroSubtitle:
        "Standing privileges without PAM & UEBA miss malicious intent",
      outroSummary:
        "Eliminate standing admin rights (use approval-based PAM Just-in-Time), monitor behavior with UEBA, and revoke access immediately at offboarding.",
    },
    defendFlow: {
      stepTitle: "UEBA Anomaly + PAM JIT Revokes Session Instantly",
      stepSummary: "Bulk export at 02:00 AM without a JIT ticket is frozen",
      stepDetail:
        "PAM requires an approval ticket for production DB access, and UEBA flags the off-hours access and query volume, killing the session and alerting SOC.",
      guardBadge: "PAM JIT + UEBA",
      ruleName: "Block Off-Hours Bulk Exports & Require PAM Just-in-Time",
      sensor: "PAM + UEBA + SIEM",
      matchedInput:
        "Off-hours pg_dump without JIT ticket by user on offboarding watchlist",
      explanation:
        "Zero Standing Privileges (ZSP) ensures no employee holds permanent DB dump access without peer/manager approval.",
      mitigationHint:
        "Integrate HR offboarding workflows with IAM to automatically restrict risky access.",
      blockPacketLabel: "403 Session Terminated (JIT Required)",
      blockInfo: "Insider session cut by UEBA & backdoor account creation denied",
      outroTitle: "Insider Threat Contained",
      outroSubtitle:
        "Zero Standing Privilege & UEBA stop internal data theft",
      outroSummary:
        "PAM Just-in-Time and UEBA behavioral analytics close insider threat blind spots.",
    },
    mitigation: {
      title: "Replace permanent admin rights with ticket-based Just-in-Time (JIT) access",
      secureSnippet: `pam_just_in_time_approval: required # Max 1-hour TTL\nueba_offhours_export_threshold: 1000_rows\nauto_revoke_session_on_anomaly: true`,
      explanation:
        "Every production access request requires time-bound approval and is monitored by UEBA.",
    },
  },
};
