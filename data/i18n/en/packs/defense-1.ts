import type { CompactEnTranslation } from "../types";

export const DEFENSE_PACK_EN_1: Record<string, CompactEnTranslation> = {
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
};
