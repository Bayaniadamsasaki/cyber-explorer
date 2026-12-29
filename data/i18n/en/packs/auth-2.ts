import type { CompactEnTranslation } from "../types";

export const AUTH_PACK_EN_2: Record<string, CompactEnTranslation> = {
  "session-fixation": {
    subtitle: "Forcing a session ID before the victim logs in",
    fullName: "Session Fixation Attack",
    description:
      "The application accepts a Session ID from a URL or existing cookie and fails to issue a new Session ID after successful login, allowing an attacker who planted the initial ID to share the authenticated session.",
    targetLabel: "Login Session Management",
    mitigationSummary: "Regenerate Session ID on login",
    nodeNames: {
      "victim-browser": { name: "Victim Browser" },
    },
    attackFlow: {
      step1Title: "Plant Session ID on Victim",
      step1Summary: "Attacker sends a ?SID=fixed123 link",
      step1Detail: "The application binds SID=fixed123 to the victim's pre-login session.",
      step1Badge: "FIXED SID",
      step2Title: "Victim Logs In with the Same SID",
      step2Summary: "Attacker immediately uses SID=fixed123",
      step2Detail:
        "Because the server never regenerates the session ID upon authentication, the old SID is now bound to the victim's account.",
      step2Badge: "SESSION HIJACKED",
      packet1Label: "GET /login?SID=fixed123",
      packet1Info: "Attacker forces a fixed session ID onto the victim",
      packet2Label: "POST /login (SID=fixed123 elevated to authenticated)",
      packet2Info: "Server fails to rotate the session ID after login",
      outroTitle: "Session Hijacked via Session Fixation",
      outroSubtitle: "Pre-login session ID persists post-login",
      outroSummary:
        "Always call session.regenerate() immediately after credentials are verified.",
    },
    defendFlow: {
      stepTitle: "Automatic Session ID Regeneration on Login",
      stepSummary: "Server issues a fresh random SID & invalidates the old one",
      stepDetail:
        "Whenever login succeeds, the server discards the prior session and sets a new HttpOnly cookie.",
      guardBadge: "REGENERATED",
      ruleName: "Enforce Post-Authentication Session ID Regeneration",
      sensor: "Session Manager",
      matchedInput: "Login succeeded → old SID invalidated",
      explanation:
        "Any session ID known to the attacker prior to login expires the moment the user authenticates.",
      mitigationHint: "Never accept a Session ID from a URL query string.",
      blockPacketLabel: "Set-Cookie: SID=<new-random>; HttpOnly",
      blockInfo: "Old session ID invalidated; fresh SID issued",
      outroTitle: "Session Fixation Prevented",
      outroSubtitle: "Pre-login session ID is no longer valid",
      outroSummary:
        "Rotating session IDs on privilege changes (login/sudo) stops session hijacking.",
    },
    mitigation: {
      title: "Call regenerate() on every successful login & reject SIDs in URLs",
      explanation:
        "regenerate() guarantees the post-authentication session cookie is completely new.",
    },
  },

  "oauth-redirect-theft": {
    subtitle: "Auth code theft via loose redirect_uri",
    fullName: "OAuth 2.0 Authorization Code Theft via Loose redirect_uri",
    description:
      "The OAuth server only checks a prefix or wildcard on redirect_uri, allowing an attacker to route the authorization code to a subdomain or endpoint they control.",
    targetLabel: "OAuth Authorization Server",
    mitigationSummary: "Exact-Match redirect_uri + PKCE",
    nodeNames: {
      "victim-browser": { name: "Victim Browser" },
    },
    attackFlow: {
      step1Title: "Send Authorize Request with Loose redirect_uri",
      step1Summary: "Bypassing domain prefix validation",
      step1Detail:
        "The attacker alters redirect_uri to an open-redirect path or lookalike domain that passes the prefix check.",
      step1Badge: "URI BYPASS",
      step2Title: "Authorization Code Leaks to Attacker",
      step2Summary: "Attacker exchanges code for an Access Token",
      step2Detail:
        "The IdP delivers ?code=... to the attacker's redirect_uri because neither exact matching nor PKCE is enforced.",
      step2Badge: "CODE LEAKED",
      packet1Label: "GET /oauth/authorize?redirect_uri=...",
      packet1Info: "Manipulated redirect_uri slips past loose validation",
      packet2Label: "302 Callback ?code=SECRET → Attacker",
      packet2Info: "Authorization code sent to attacker endpoint",
      httpHighlightLabel: "Prefix Validation Bypass",
      httpHighlightExplanation:
        "A startsWith('https://app.example.com') check is tricked by app.example.com.evil.test.",
      outroTitle: "OAuth Token Successfully Stolen",
      outroSubtitle: "redirect_uri validation is not exact",
      outroSummary:
        "Use exact string matching for redirect_uri and enforce PKCE plus the state parameter.",
    },
    defendFlow: {
      stepTitle: "Exact-Match redirect_uri + PKCE S256",
      stepSummary: "Unregistered URIs rejected before the consent screen",
      stepDetail:
        "The OAuth server rejects any redirect_uri that does not match the client's allowlist verbatim.",
      guardBadge: "EXACT + PKCE",
      ruleName: "Enforce Exact-Match redirect_uri & PKCE",
      sensor: "OAuth Authorization Guard",
      matchedInput: "redirect_uri=https://app.example.com.evil.test/cb",
      explanation:
        "Exact string comparison blocks subdomain tricks, path traversal, and startsWith bypasses.",
      mitigationHint: "Require a random state parameter to prevent OAuth callback CSRF.",
      blockPacketLabel: "400 invalid_redirect_uri",
      blockInfo: "IdP halts the OAuth flow before issuing a code",
      outroTitle: "OAuth Flow Protected",
      outroSubtitle: "Authorization codes only go to registered callbacks",
      outroSummary: "Exact redirect_uri matching + PKCE secures modern SSO flows.",
    },
    mitigation: {
      title: "Compare redirect_uri strictly and require PKCE",
      explanation: "Only exact URIs registered in the client database are accepted.",
    },
  },

  kerberoasting: {
    subtitle: "Extract & crack AD SPN TGS tickets offline",
    fullName: "Active Directory Kerberoasting Attack",
    description:
      "Any standard domain user can request a service ticket (TGS) for a service account with an SPN (such as SQLService). Because the ticket is encrypted with that service account's password hash, attackers can crack it offline.",
    targetLabel: "Domain Controller (Kerberos KDC)",
    mitigationSummary: "gMSA (120+ char password) + AES256 Encryption",
    nodeNames: {
      "victim-browser": { name: "Domain Host" },
      router: { name: "Corporate LAN" },
    },
    attackFlow: {
      step1Title: "Request TGS Ticket for Service SPN",
      step1Summary: "Any valid AD user can request a TGS",
      step1Detail:
        "From a compromised domain host, the attacker requests a TGS-REQ for MSSQLSvc and downgrades encryption to RC4.",
      step1Badge: "TGS-REQ",
      step2Title: "Extract Ticket & Crack Offline",
      step2Summary: "Weak service account password is recovered",
      step2Detail:
        "The RC4-encrypted TGS-REP is exported and cracked offline without triggering AD account lockout.",
      step2Badge: "HASH CRACKED",
      packet1Label: "Kerberos TGS-REQ (SPN: MSSQLSvc, etype RC4)",
      packet1Info: "Requesting service ticket with weak RC4 encryption",
      packet2Label: "TGS-REP (Service-Hash-Encrypted Ticket)",
      packet2Info: "Ticket extracted from memory for offline cracking",
      outroTitle: "Service Account Password Cracked",
      outroSubtitle: "Offline cracking bypasses AD lockout policies",
      outroSummary:
        "Migrate service accounts to Group Managed Service Accounts (gMSA) and disable RC4 encryption.",
    },
    defendFlow: {
      stepTitle: "Enforce gMSA + Mandatory AES256 Encryption",
      stepSummary: "RC4 rejected & Event 4769 monitored in SIEM",
      stepDetail:
        "The DC enforces AES256 and uses gMSA (auto-rotated 240-byte random passwords). SIEM alerts on anomalous RC4 requests.",
      guardBadge: "gMSA + AES",
      ruleName: "Detect TGS-REQ RC4 Downgrade & Enforce gMSA",
      sensor: "AD Event Log + SIEM",
      matchedInput: "Event ID 4769 TicketEncryptionType=0x17 (RC4)",
      explanation:
        "120+ character random gMSA passwords are infeasible to brute-force offline.",
      mitigationHint: "Avoid granting Domain Admin privileges to regular service accounts.",
      blockPacketLabel: "KDC Rejects RC4 · AES256 Required",
      blockInfo: "RC4 downgrade blocked & Event 4769 alert sent to SOC",
      outroTitle: "Kerberoasting Neutralized",
      outroSubtitle: "Strong encryption and auto-rotation protect SPNs",
      outroSummary: "Using gMSA and disabling RC4 eliminates TGS ticket cracking risk.",
    },
    mitigation: {
      title: "Use gMSA and disable RC4 in AD Kerberos policy",
      explanation:
        "gMSA handles automatic cryptographic password rotation via Active Directory.",
    },
  },

  "pass-the-hash": {
    subtitle: "NTLM authentication using a raw hash without the password",
    fullName: "Pass-the-Hash (PtH) Lateral Movement",
    description:
      "In the NTLM authentication protocol, the NT hash acts directly as the challenge-response key. An attacker who dumps an NT hash from memory can authenticate to other hosts without knowing the plaintext password.",
    targetLabel: "Windows Server / SMB",
    mitigationSummary: "Credential Guard + Block NTLM + LAPS",
    nodeNames: {
      "victim-browser": { name: "Compromised Host" },
      router: { name: "Internal LAN" },
      "domain-controller": { name: "File Server / AD" },
    },
    attackFlow: {
      step1Title: "Dump NT Hash from Memory",
      step1Summary: "Attacker extracts local admin NTLM hash",
      step1Detail:
        "From the initial host, the attacker extracts the NT hash without cracking the plaintext password.",
      step1Badge: "HASH DUMP",
      step2Title: "Authenticate to Other Servers via Hash",
      step2Summary: "SMB auth accepts hash-signed challenge response",
      step2Detail:
        "The attacker sends an NTLM challenge signed directly with the stolen NT hash to the target server.",
      step2Badge: "LATERAL LOGIN",
      packet1Label: "SMB2 SESSION_SETUP (NTLM Hash Auth)",
      packet1Info: "Authenticating directly with stolen NTLM hash",
      packet2Label: "STATUS_SUCCESS (Admin Session Opened)",
      packet2Info: "Target server accepts hash-based logon",
      outroTitle: "Pass-the-Hash Lateral Movement Succeeded",
      outroSubtitle: "Shared hashes across hosts grant broad access",
      outroSummary:
        "Enable Windows LAPS so every machine has a unique local admin password, plus Credential Guard.",
    },
    defendFlow: {
      stepTitle: "Credential Guard + LAPS + Restrict NTLM",
      stepSummary: "Hashes isolated in VBS & unique local admin passwords per host",
      stepDetail:
        "Windows Credential Guard isolates hashes in Virtualization-Based Security and LAPS ensures host A's hash fails on host B.",
      guardBadge: "CRED GUARD",
      ruleName: "Isolate LSASS Hashes & Enforce Unique LAPS",
      sensor: "Defender Credential Guard + SIEM",
      matchedInput: "LSASS access attempt / NTLM anomaly",
      explanation:
        "With LAPS and the Protected Users group, local hashes cannot be reused laterally.",
      mitigationHint:
        "Place sensitive admin accounts into the Active Directory Protected Users group.",
      blockPacketLabel: "STATUS_LOGON_FAILURE (Hash Rejected)",
      blockInfo: "Authentication denied; unique credentials per host",
      outroTitle: "Pass-the-Hash Blocked",
      outroSubtitle: "Credentials isolated and unique per device",
      outroSummary:
        "LAPS and Credential Guard sever NTLM hash-based lateral movement.",
    },
    mitigation: {
      title: "Enable Credential Guard, LAPS, and Protected Users group",
      explanation:
        "Protected Users enforces Kerberos (disabling NTLM) and forbids credential caching.",
    },
  },
};
