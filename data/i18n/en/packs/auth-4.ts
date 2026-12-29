import type { CompactEnTranslation } from "../types";

export const AUTH_PACK_EN_4: Record<string, CompactEnTranslation> = {
  "spear-phishing": {
    subtitle: "Targeted email stealing employee credentials & session",
    fullName: "Targeted Spear Phishing & Adversary-in-the-Middle (AiTM) Session Theft",
    description:
      "Unlike mass spam, the attacker researches the victim's role (e.g., Finance) and sends a tailored invoice email from a lookalike domain (examp1e.com) pointing to a phishing reverse-proxy that captures both password and session cookies.",
    targetLabel: "Employees & Corporate SSO Portal",
    mitigationSummary: "FIDO2 / Passkeys (Origin-Bound) + DMARC",
    nodeNames: {
      "victim-browser": { name: "Employee Browser" },
      "c2-server": { name: "Phishing Proxy (examp1e.com)" },
      "web-server": { name: "Corporate SSO" },
    },
    attackFlow: {
      step1Title: "Victim Clicks Targeted Invoice Link",
      step1Summary: "Logs in through lookalike site examp1e.com (AiTM proxy)",
      step1Detail:
        "The spear-phishing email cites a real manager's name and PO number. The victim enters username, password, and OTP on a fake page acting as a reverse proxy.",
      step1Badge: "AITM PHISH",
      step2Title: "Phishing Proxy Captures SSO Session Cookie",
      step2Summary: "Attacker immediately replays authenticated cookie",
      step2Detail:
        "Because standard OTPs are not bound to the domain origin, the proxy relays them to the real SSO and steals the post-MFA Set-Cookie.",
      step2Badge: "SESSION STOLEN",
      packet1Label: "POST https://sso.examp1e.com/login (AiTM)",
      packet1Info: "Victim credentials & OTP pass through attacker reverse proxy",
      packet2Label: "SSO Session Cookie Captured at Proxy",
      packet2Info: "Attacker obtains a valid session token without re-authenticating",
      httpHighlightLabel: "Lookalike Domain (Homograph)",
      httpHighlightExplanation:
        "Domain examp1e.com (using the digit 1) operates as an Adversary-in-the-Middle proxy to the legitimate portal.",
      outroTitle: "Employee Account Compromised via Spear Phishing",
      outroSubtitle: "Reverse-proxy phishing defeated conventional OTP",
      outroSummary:
        "Migrate from OTP/Push to FIDO2/WebAuthn (Passkeys), which cryptographically bind challenges to the official domain.",
    },
    defendFlow: {
      stepTitle: "Passkeys / WebAuthn Defeat Fake Proxy Domains",
      stepSummary: "Browser origin examp1e.com does not match sso.example.com",
      stepDetail:
        "WebAuthn/Passkeys sign the challenge using the browser's true origin, so spoofed pages never receive a valid signature for the real portal.",
      guardBadge: "FIDO2 ORIGIN",
      ruleName: "Enforce Phishing-Resistant MFA (WebAuthn / FIDO2)",
      sensor: "WebAuthn Relying Party + Email SEG",
      matchedInput: "Origin mismatch: https://sso.examp1e.com != https://sso.example.com",
      explanation:
        "WebAuthn keys are bound to the Relying Party ID (example.com) at the browser level and cannot be proxied by lookalike domains.",
      mitigationHint:
        "Also enforce DMARC p=reject and [EXTERNAL] warning banners for first-time senders.",
      blockPacketLabel: "403 WebAuthn Origin Mismatch Blocked",
      blockInfo: "Authentication fails automatically on lookalike domain",
      outroTitle: "AiTM Spear Phishing Thwarted",
      outroSubtitle: "Passkeys/FIDO2 are immune to lookalike proxy sites",
      outroSummary:
        "Origin-bound authentication (WebAuthn) paired with email filtering protects high-value employees.",
    },
    mitigation: {
      title: "Use WebAuthn / Passkeys (phishing-resistant MFA) for SSO access",
      vulnerableSnippet: `// Vulnerable to AiTM: verifies 6-digit OTP without domain origin binding`,
      explanation:
        "The browser locks the origin into the WebAuthn signature so phishing proxies cannot forge expectedOrigin.",
    },
  },

  vishing: {
    subtitle: "Fake IT call tricking victims into giving OTP / MFA approval",
    fullName: "Vishing (Voice Phishing) Helpdesk Impersonation Attack",
    description:
      "An attacker calls an employee posing as IT Helpdesk (spoofed Caller ID / persuasive pretext) while initiating an MFA reset or OAuth Device Code flow, then talks the victim into reading the OTP or approving the device.",
    targetLabel: "Employees & Helpdesk / Device Code Flow",
    mitigationSummary: "Out-of-Band Callback + Number Matching",
    nodeNames: {
      attacker: { name: "Caller (Fake IT)" },
      "victim-browser": { name: "Employee (Deceived)" },
      "web-server": { name: "Device Auth Portal" },
    },
    attackFlow: {
      step1Title: "Fake Call Requests MFA Code Verification",
      step1Summary: "Attacker initiates Device Code / MFA Reset & calls victim",
      step1Detail:
        "The attacker feigns an urgent account error and instructs the victim to enter a Device Authorization code or read out an OTP.",
      step1Badge: "VISHING CALL",
      step2Title: "Victim Authorizes Attacker's Device",
      step2Summary: "OAuth/Session token binds directly to attacker's machine",
      step2Detail:
        "As soon as the victim enters user_code on the real portal or reads out the OTP, the attacker gains full access tokens as the victim.",
      step2Badge: "DEVICE LINKED",
      packet1Label: "POST /oauth/device/token (Social Eng)",
      packet1Info: "Attacker generates device code and talks victim into approving it",
      packet2Label: "200 OK (Victim Access + Refresh Token)",
      packet2Info: "Victim approves attacker login due to voice deception",
      httpHighlightLabel: "Device Code Read Aloud to Victim",
      httpHighlightExplanation:
        "Over the phone (vishing), the attacker convinces the victim to visit /device and enter this code, linking the account to the attacker's device.",
      outroTitle: "Account Compromised via Voice Social Engineering",
      outroSubtitle: "Vishing bypasses email filters by attacking the phone channel",
      outroSummary:
        "Enforce zero-trust Helpdesk verification (callback via official directory, never ask for OTPs by phone) and restrict OAuth Device Code Flow.",
    },
    defendFlow: {
      stepTitle: "Block Device Code Flow + Mandatory Out-of-Band Callback",
      stepSummary: "Helpdesk verifies official tickets & MFA blocks remote approvals",
      stepDetail:
        "The IdP blocks OAuth Device Code on unmanaged devices and displays IP location plus a stark warning: 'Never share with anyone, including IT.'",
      guardBadge: "NO DEVICE CODE",
      ruleName: "Block Unmanaged Device Code & Enforce Conditional Access",
      sensor: "IdP Conditional Access + SOC",
      matchedInput: "Device Code Auth from unknown IP + geolocation mismatch",
      explanation:
        "Restricting Device Code Flow to MDM-compliant devices and requiring hardware keys prevents phone-based hijacking.",
      mitigationHint:
        "Train staff: real IT NEVER asks for OTPs, PINs, or MFA approvals over the phone.",
      blockPacketLabel: "403 Device Flow Blocked (Unmanaged Device)",
      blockInfo: "Unknown device authorization request rejected by Conditional Access",
      outroTitle: "Vishing Attack Thwarted",
      outroSubtitle: "Managed-device policies close phone manipulation gaps",
      outroSummary:
        "Conditional Access + security awareness training neutralizes vishing.",
    },
    mitigation: {
      title: "Restrict OAuth Device Code to managed (MDM) devices only",
      explanation:
        "Rejecting device authorizations from unregistered IPs/devices stops vishing even if the victim is deceived.",
    },
  },

  whaling: {
    subtitle: "Executive impersonation for urgent wire transfers",
    fullName: "Whaling / Business Email Compromise (CEO/CFO Impersonation)",
    description:
      "An attacker targets or impersonates a top executive (CEO/CFO) to instruct finance staff to execute an urgent wire transfer to an attacker-controlled account under the guise of a confidential acquisition.",
    targetLabel: "Executives & Financial Approval Portal",
    mitigationSummary: "Dual-Control Wire + DMARC Reject + Out-of-Band Verification",
    nodeNames: {
      attacker: { name: "CEO Impersonator (BEC)" },
      "victim-browser": { name: "Finance Staff" },
    },
    attackFlow: {
      step1Title: "Send Urgent Email Impersonating the CEO",
      step1Summary: "Leverages lookalike domain + confidentiality pressure",
      step1Detail:
        "An email mimicking the CEO's tone orders Finance to immediately wire acquisition vendor funds to a new bank account without consulting anyone else.",
      step1Badge: "WHALING BEC",
      step2Title: "Wire Transfer Executed Without Dual Approval",
      step2Summary: "Company funds wired to attacker's bank account",
      step2Detail:
        "Because the treasury portal permits single-approver wires and staff feel executive urgency, a large transfer goes through.",
      step2Badge: "WIRE FRAUD",
      packet1Label: "POST /treasury/wire (Rp 850M - Urgent CEO)",
      packet1Info: "Emergency wire triggered by CEO impersonation email",
      packet2Label: "INSERT wire_transfers (STATUS=SENT)",
      packet2Info: "Company funds transferred to external attacker account",
      httpHighlightLabel: "High-Value Wire Without Dual Approval",
      httpHighlightExplanation:
        "A large wire transfer triggered by an executive BEC email succeeds because no 4-eyes dual-control check exists.",
      outroTitle: "Financial Loss from Whaling (BEC)",
      outroSubtitle: "Executive authority pressure bypassed single-approval controls",
      outroSummary:
        "Enforce dual-control approval for bank detail changes and large wires alongside DMARC p=reject and official phone verification.",
    },
    defendFlow: {
      stepTitle: "DMARC Reject + Dual-Control Approval Halts Wire Fraud",
      stepSummary: "Spoofed email blocked & large wires require 2 executive sign-offs",
      stepDetail:
        "The email gateway blocks CEO impersonation (DMARC/VIP display-name protection), and the Treasury portal holds transfers until 2 independent approvers sign off.",
      guardBadge: "4-EYES + DMARC",
      ruleName: "Block Executive Impersonation & Enforce Dual-Control Wire",
      sensor: "SEG VIP Protection + Treasury Guard",
      matchedInput: "CEO Display-Name spoofing + wire above limit without 2nd approver",
      explanation:
        "Dual-control (maker-checker) ensures one employee tricked by a whaling email cannot unilaterally release funds.",
      mitigationHint:
        "Require voice verification via an official company phone number for every vendor bank account change.",
      blockPacketLabel: "403 Pending Dual-Control + BEC Alert",
      blockInfo: "Transfer held until approved by a legitimate second approver",
      outroTitle: "Whaling / CEO Fraud Thwarted",
      outroSubtitle: "Maker-checker controls & VIP email protection safeguard funds",
      outroSummary:
        "Separating financial authority (4-eyes principle) is the primary defense against BEC and whaling.",
    },
    mitigation: {
      title: "Enforce dual-control (maker-checker) on all high-value transfers",
      explanation:
        "Requiring two independent approvers prevents a single whaling email from draining funds.",
    },
  },
};
