import type { CompactEnTranslation } from "./types";

export const AUTH_PACK_EN: Record<string, CompactEnTranslation> = {
  "idor-bola": {
    subtitle: "Access another user's data by swapping the ID",
    fullName: "Insecure Direct Object Reference (Broken Object Level Auth)",
    description:
      "The /api/invoices/1002 endpoint verifies that the user is logged in, but fails to check whether invoice #1002 actually belongs to that user.",
    targetLabel: "REST API /api/invoices/:id",
    mitigationSummary: "Enforce ownership check (WHERE id = $1 AND owner_id = $2)",
    nodeNames: {
      database: { name: "Transaction DB" },
    },
    attackFlow: {
      step1Title: "Change ID Parameter to 1002",
      step1Summary: "Attacker uses their own valid account token",
      step1Detail: "The attacker logs in as user #1001 and requests GET /api/invoices/1002.",
      step1Badge: "ID ENUMERATION",
      step2Title: "API Returns Victim's Data",
      step2Summary: "No object ownership check is performed",
      step2Detail: "The database fetches invoice #1002 and the server immediately returns the victim's PII.",
      step2Badge: "DATA LEAK",
      packet1Label: "GET /api/invoices/1002 (User 1001 Token)",
      packet1Info: "Accessing an object ID belonging to another user",
      packet2Label: "200 OK (User 1002 Invoice & Address)",
      packet2Info: "Another user's transaction data is leaked",
      httpHighlightLabel: "Object ID Without Authorization Check",
      httpHighlightExplanation:
        "User 1001's token is accepted to read an object belonging to user 1002.",
      outroTitle: "Cross-Account Data Leak (IDOR)",
      outroSubtitle: "Authentication present, object-level authorization missing",
      outroSummary: "Always scope database queries to the currently authenticated user ID.",
    },
    defendFlow: {
      stepTitle: "Ownership Authorization + UUID",
      stepSummary: "Query filters by owner_id = currentUser.id",
      stepDetail:
        "The server adds a WHERE owner_id = $2 clause so requests for another user's object return 403/404.",
      guardBadge: "OWNER CHECK",
      ruleName: "Enforce Object Ownership Verification",
      sensor: "API Authorization Middleware",
      matchedInput: "User 1001 requested Invoice 1002 (owned by 1002)",
      explanation:
        "Ownership checks at the query layer prevent cross-tenant access even if an ID is guessed.",
      mitigationHint: "Use random UUIDv4 identifiers so IDs cannot be sequentially enumerated.",
      blockPacketLabel: "403 Forbidden (Not Your Resource)",
      blockInfo: "HTTP/1.1 403 Forbidden",
      outroTitle: "IDOR Successfully Prevented",
      outroSubtitle: "Per-user data isolation preserved",
      outroSummary:
        "Verifying ownership in every handler closes Broken Object Level Authorization flaws.",
    },
    mitigation: {
      title: "Include the authenticated userId in database queries",
      explanation:
        "Binding owner_id from the server session ensures users can only access their own records.",
    },
  },

  "password-reset-poisoning": {
    subtitle: "Hijacking password reset links",
    fullName: "Password Reset Link Poisoning via Host Header",
    description:
      "The application constructs password reset links using the HTTP Host header from the request. An attacker spoofs the Host to their own domain so the victim sends the reset token straight to the attacker upon clicking the email.",
    targetLabel: "Forgot Password Endpoint",
    mitigationSummary: "Use a static APP_URL; never trust the Host header",
    nodeNames: {
      "victim-browser": { name: "Victim Email" },
    },
    attackFlow: {
      step1Title: "Send /forgot-password with Spoofed Host",
      step1Summary: "Header Host: evil.example is injected",
      step1Detail:
        "The attacker requests a password reset for the victim's account while altering the Host header.",
      step1Badge: "HOST SPOOF",
      step2Title: "Email Contains Link to Attacker Domain",
      step2Summary: "https://evil.example/reset?token=SECRET is delivered",
      step2Detail:
        "When the victim clicks the link in the legitimate email, the reset token is sent directly to the attacker's server.",
      step2Badge: "TOKEN STOLEN",
      packet1Label: "POST /forgot (Host: 198.51.100.44)",
      packet1Info: "Host header manipulated to point to attacker domain",
      packet2Label: "Reset Email → https://198.51.100.44/?token=...",
      packet2Info: "Reset link embeds the attacker-controlled domain",
      httpHighlightLabel: "Spoofed Host Header",
      httpHighlightExplanation:
        "The application builds the reset URL from req.headers.host without an allowlist.",
      outroTitle: "Account Takeover via Official Email",
      outroSubtitle: "Reset token leaked to an external domain",
      outroSummary:
        "Always read the base URL from an environment variable (process.env.APP_URL) when generating email links.",
    },
    defendFlow: {
      stepTitle: "Ignore Host Header & Use Static APP_URL",
      stepSummary: "Reset links always use the canonical official domain",
      stepDetail:
        "The reverse proxy validates the Host header and the backend always uses a fixed APP_URL configuration.",
      guardBadge: "STATIC ORIGIN",
      ruleName: "Reject Unknown Host Headers & Pin Base URL",
      sensor: "Proxy Host Validator",
      matchedInput: "Host: 198.51.100.44",
      explanation:
        "A static env-configured base URL is immune to Host and X-Forwarded-Host header manipulation.",
      mitigationHint:
        "Configure a default virtual host in Nginx/Vercel to reject unrecognized Host headers.",
      blockPacketLabel: "400 Invalid Host Header",
      blockInfo: "Proxy rejects Host header outside the allowlist",
      outroTitle: "Reset Link Remains Secure",
      outroSubtitle: "Reset tokens only route to the official domain",
      outroSummary: "Using a static origin completely eliminates Host Header Poisoning.",
    },
    mitigation: {
      title: "Use server-configured APP_URL when building email links",
      explanation: "No HTTP request header input ever enters URL construction.",
    },
  },

  "credential-stuffing": {
    subtitle: "Automated testing of leaked password pairs",
    fullName: "Automated Credential Stuffing & Brute Force",
    description:
      "An attacker automates thousands of login attempts using email/password pairs leaked from other breaches because the login endpoint lacks rate limiting.",
    targetLabel: "Login Endpoint /api/login",
    mitigationSummary: "Rate Limit + Account Lockout + MFA",
    attackFlow: {
      step1Title: "Bot Sends Thousands of Login Attempts",
      step1Summary: "Testing breached email:password combinations",
      step1Detail:
        "Automated scripts fire hundreds of requests per second with no rate-limit friction.",
      step1Badge: "BOT SPRAY",
      step2Title: "Accounts Reusing Passwords Are Breached",
      step2Summary: "Attacker obtains a valid access token",
      step2Detail:
        "Users who reuse passwords across multiple websites are compromised immediately.",
      step2Badge: "ACCOUNT BREACHED",
      packet1Label: "POST /login × 5,000 attempts",
      packet1Info: "Automated bot tests breached credentials",
      packet2Label: "200 OK (Login Succeeded · Victim Account)",
      packet2Info: "A valid credential pair returns an active session",
      httpHighlightLabel: "Unthrottled Automated Traffic",
      httpHighlightExplanation:
        "The endpoint lacks per-IP/per-account throttling as well as MFA verification.",
      outroTitle: "Account Taken Over via Password Reuse",
      outroSubtitle: "Without rate limits and MFA, bots guess freely",
      outroSummary:
        "Enforce layered rate limiting, leaked-password checks, and mandatory MFA.",
    },
    defendFlow: {
      stepTitle: "Rate Limit + Bot Mitigation + MFA",
      stepSummary: "Repeated attempts blocked with 429 Too Many Requests",
      stepDetail:
        "The WAF limits failed attempts per IP/account and requires an MFA challenge when logging in from a new device.",
      guardBadge: "429 THROTTLED",
      ruleName: "Block Brute Force & Credential Stuffing at Edge",
      sensor: "WAF Rate Limiter",
      matchedInput: "15 failed logins in 10 seconds from the same IP",
      explanation:
        "Combining sliding-window rate limits with MFA renders leaked password lists useless.",
      mitigationHint:
        "Check new passwords at registration against the HaveIBeenPwned API (k-anonymity).",
      blockPacketLabel: "429 Too Many Requests",
      blockInfo: "Bot IP temporarily throttled by WAF",
      outroTitle: "Automated Attack Throttled",
      outroSubtitle: "Bots blocked and accounts protected by MFA",
      outroSummary:
        "Throttling and MFA drastically reduce credential stuffing success rates.",
    },
    mitigation: {
      title: "Add per-account & per-IP rate limiting and enforce MFA",
      explanation:
        "Rate limiting halts bot velocity while MFA protects accounts even if a password is leaked.",
    },
  },

  "mfa-fatigue": {
    subtitle: "Bombarding the victim with MFA push notifications",
    fullName: "MFA Push Bombing / Fatigue Attack",
    description:
      "An attacker who already has the victim's password triggers dozens of MFA push prompts until the victim grows exhausted or accidentally taps 'Approve'.",
    targetLabel: "Push MFA Authentication System",
    mitigationSummary: "Number Matching / FIDO2 WebAuthn",
    nodeNames: {
      "victim-browser": { name: "Victim Phone" },
    },
    attackFlow: {
      step1Title: "Send Repeated MFA Push Requests",
      step1Summary: "Dozens of notifications fire late at night",
      step1Detail:
        "A bot logs in repeatedly so the victim's authenticator app rings nonstop requesting approval.",
      step1Badge: "PUSH BOMB",
      step2Title: "Victim Accidentally Taps Approve",
      step2Summary: "Attacker receives a full authenticated session",
      step2Detail:
        "Because the prompt is just a Yes/No button with no location context or matching number, the victim hits Approve.",
      step2Badge: "MFA BYPASSED",
      packet1Label: "MFA Push Prompt × 25 to Victim Phone",
      packet1Info: "Flood of repeated login approval requests",
      packet2Label: "Approved → Full SSO Session Issued",
      packet2Info: "Fatigued victim taps Approve",
      outroTitle: "MFA Bypassed via Human Fatigue",
      outroSubtitle: "Simple Yes/No prompts are easily abused under fatigue",
      outroSummary:
        "Replace basic MFA push with Number Matching or phishing-resistant Passkeys/FIDO2.",
    },
    defendFlow: {
      stepTitle: "Number Matching + Push Frequency Cap",
      stepSummary: "Requires entering on-screen number & blocks spam",
      stepDetail:
        "The IdP caps pushes at 3 attempts and requires the user to enter a 2-digit number displayed on the login screen.",
      guardBadge: "NUMBER MATCH",
      ruleName: "Require Number Matching & MFA Push Cooldown",
      sensor: "Identity Provider Policy",
      matchedInput: "3 consecutive MFA push denials",
      explanation:
        "A remote attacker cannot see the 2-digit code on the login screen, and cooldowns stop push spam.",
      mitigationHint: "Use Passkeys / FIDO2 Security Keys for administrative accounts.",
      blockPacketLabel: "MFA Push Throttled & SOC Alerted",
      blockInfo: "Account temporarily locked + stolen-password alert raised",
      outroTitle: "MFA Fatigue Thwarted",
      outroSubtitle: "Accidental approval is impossible",
      outroSummary:
        "Number matching and FIDO2 protect users from notification fatigue.",
    },
    mitigation: {
      title: "Enable Number Matching + rate-limit MFA requests",
      explanation: "Number matching enforces context awareness when approving logins.",
    },
  },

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

  "mass-assignment": {
    subtitle: "Inject role=admin field in JSON payload",
    fullName: "Privilege Escalation via Mass Assignment",
    description:
      "The profile update handler passes req.body directly into the ORM (User.update(req.body)). An attacker appends \"role\":\"admin\" in the JSON body to escalate their own account privileges.",
    targetLabel: "Endpoint PATCH /api/users/me",
    mitigationSummary: "Explicit Field Allowlist / DTO Schema",
    attackFlow: {
      step1Title: "Add Hidden Fields to JSON Payload",
      step1Summary: '{"name":"Budi","role":"admin","isVerified":true}',
      step1Detail:
        "The attacker guesses internal database column names and includes them in the profile edit request.",
      step1Badge: "EXTRA FIELD",
      step2Title: "ORM Overwrites Privilege Column in DB",
      step2Summary: "Standard account elevated to admin",
      step2Detail:
        "The ORM includes the role column in the SQL UPDATE statement, making the user an administrator.",
      step2Badge: "ADMIN GRANTED",
      packet1Label: 'PATCH /api/me {"role":"admin"}',
      packet1Info: "JSON payload injects sensitive role field",
      packet2Label: "UPDATE users SET role='admin'",
      packet2Info: "ORM overwrites role column without filtering",
      httpHighlightLabel: "Injected Privilege Field",
      httpHighlightExplanation:
        "Internal column 'role' should never be writable from a user profile endpoint.",
      outroTitle: "Privilege Escalation via Mass Assignment",
      outroSubtitle: "Automatic ORM binding overwrote sensitive attributes",
      outroSummary:
        "Always destructure or run strict DTO schema validation before persisting to the ORM.",
    },
    defendFlow: {
      stepTitle: "DTO Allowlist Drops Forbidden Fields",
      stepSummary: "Only displayName and bio may be updated",
      stepDetail:
        "The schema validator rejects or strips the role property so privileges remain unchanged.",
      guardBadge: "DTO ALLOWLIST",
      ruleName: "Filter Input Against Strict DTO Allowlist",
      sensor: "API DTO Schema Guard",
      matchedInput: '{"displayName":"Budi","role":"admin"}',
      explanation:
        "Explicit field picking protects internal fields like role, balance, and verified.",
      mitigationHint: "Separate internal database models from public API request payloads.",
      blockPacketLabel: "400 Unrecognized Key 'role'",
      blockInfo: "Server rejects sensitive property outside DTO schema",
      outroTitle: "Mass Assignment Closed",
      outroSubtitle: "Privilege attributes remain locked server-side",
      outroSummary:
        "Strict DTO validation guarantees users can only modify permitted columns.",
    },
    mitigation: {
      title: "Explicitly pick allowed fields before updating the database",
      explanation:
        ".strict() rejects unknown keys and only safe fields are passed to the ORM.",
    },
  },

  "saml-xsw": {
    subtitle: "Bypass SSO by manipulating XML Assertions",
    fullName: "SAML XML Signature Wrapping (XSW) SSO Bypass",
    description:
      "The Service Provider (SP) verifies an XML Signature on one <Assertion> element while reading the user's NameID from the first <Assertion> in the document. An attacker injects a forged assertion to log in as an administrator.",
    targetLabel: "Enterprise SAML 2.0 Service Provider",
    mitigationSummary: "Assertion Reference ID & XSD Schema Validation",
    attackFlow: {
      step1Title: "Inject Forged Assertion into SAMLResponse XML",
      step1Summary: "Legitimate signed assertion moved inside a child element",
      step1Detail:
        "The attacker copies their valid SAMLResponse, nests the signed assertion inside <Extensions>, and prepends a forged assertion with NameID=admin@corp.",
      step1Badge: "XSW XML",
      step2Title: "SP Grants Session as SSO Admin",
      step2Summary: "Validator checks original signature; app reads forged assertion",
      step2Detail:
        "Because the signature validator and business logic parser inspect different XML nodes, the attacker gains a full admin SSO session.",
      step2Badge: "SSO BYPASS",
      packet1Label: "POST /sso/acs (Wrapped SAMLResponse)",
      packet1Info: "XML contains both signed assertion and injected unsigned assertion",
      packet2Label: "SSO Admin Session Issued (admin@corp)",
      packet2Info: "Service Provider reads NameID from unsigned assertion",
      httpHighlightLabel: "Unsigned Injected Assertion",
      httpHighlightExplanation:
        "The parser reads NameID from the first unsigned assertion while the validator checks another assertion whose ID matches the signature.",
      outroTitle: "Enterprise SSO Compromised",
      outroSubtitle: "Desync between XML Signature validator and claim reader",
      outroSummary:
        "Always extract claims ONLY from the exact XML node referenced by the verified <Signature> URI #ID.",
    },
    defendFlow: {
      stepTitle: "Strict XSD Validation & Extract Verified Node Only",
      stepSummary: "Duplicate or misplaced assertions are rejected",
      stepDetail:
        "The SAML library validates the official XSD schema, rejects documents with >1 Assertion, and reads claims solely from the signature-verified node.",
      guardBadge: "SAML XSD",
      ruleName: "Reject Multiple Assertions & Validate Canonical XML Signature",
      sensor: "SAML SP Security Guard",
      matchedInput: "SAMLResponse with duplicate Assertion structure (XSW)",
      explanation:
        "Binding signature verification directly to the target node (getVerifiedAssertion()) prevents wrapping attacks.",
      mitigationHint:
        "Use a modern SAML library with built-in XSW protection and enforce assertion encryption.",
      blockPacketLabel: "403 Invalid SAML Signature Structure",
      blockInfo: "SAML document with duplicate elements rejected before login",
      outroTitle: "SAML Wrapping Thwarted",
      outroSubtitle: "Only canonical signed assertions are processed",
      outroSummary:
        "XSD validation and direct signed-node binding protect enterprise SSO.",
    },
    mitigation: {
      title: "Read claims exclusively from the signature-verified XML node",
      explanation:
        "Never re-query XPath after signature verification; use the verified assertion object directly.",
    },
  },

  "jwt-key-confusion": {
    subtitle: "Switch alg from RS256 to HS256 using the public key",
    fullName: "JWT Asymmetric-to-Symmetric Algorithm Confusion (RS256 → HS256)",
    description:
      "The server supports both RS256 and HS256 verification inside a single jwt.verify(token, publicKey) call. An attacker switches the header alg to HS256 and signs an admin token using the server's public RSA key as the HMAC secret.",
    targetLabel: "Microservice JWT Gateway",
    mitigationSummary: "Pin Allowed Algorithm Explicitly (algorithms: ['RS256'])",
    attackFlow: {
      step1Title: "Sign HS256 JWT Using the Public Key",
      step1Summary: "Fetch /.well-known/jwks.json and sign role=admin via HMAC",
      step1Detail:
        "The attacker downloads the server's public RSA key, crafts a role=admin payload with alg: HS256, and computes HMAC-SHA256 using the public key bytes.",
      step1Badge: "HS256 FORGE",
      step2Title: "Gateway Accepts Forged Token as Valid",
      step2Summary: "jwt.verify(token, pubKey) runs HMAC with pubKey",
      step2Detail:
        "Because algorithms: ['RS256'] is not pinned, the library treats pubKey as a symmetric secret and accepts the admin token.",
      step2Badge: "KEY CONFUSED",
      packet1Label: "GET /admin (JWT alg=HS256 + pubKey HMAC)",
      packet1Info: "HS256 token signed with the server's RSA public key",
      packet2Label: "200 OK (Admin Access Granted)",
      packet2Info: "Symmetric verification succeeds using the public key as secret",
      httpHighlightLabel: 'Forged {"alg":"HS256"} Header',
      httpHighlightExplanation:
        "Header alg was switched from RS256 to HS256 so the server verifies HMAC using its RSA public key.",
      outroTitle: "Admin Token Forged via Key Confusion",
      outroSubtitle: "Library verified HMAC using a public key",
      outroSummary:
        "Always specify an explicit allowlist of algorithms (e.g., algorithms: ['RS256']) when verifying JWTs.",
    },
    defendFlow: {
      stepTitle: "RS256 Algorithm Pinning Rejects HS256 Tokens",
      stepSummary: "jwt.verify rejects any alg header outside ['RS256']",
      stepDetail:
        "The gateway enforces algorithms: ['RS256'] and keeps RSA public keys strictly separate from HMAC secrets.",
      guardBadge: "ALG PINNED",
      ruleName: "Explicitly Pin JWT Verification Algorithm",
      sensor: "JWT Gateway Verifier",
      matchedInput: 'JWT Header {"alg":"HS256"} on an RS256 endpoint',
      explanation:
        "Pinning algorithms: ['RS256'] rejects HS256 tokens before any cryptographic verification runs.",
      mitigationHint:
        "Use a modern library like jose that enforces key-type and algorithm matching.",
      blockPacketLabel: "401 Unauthorized (Invalid Algorithm)",
      blockInfo: "HS256 token rejected by RS256 algorithm policy",
      outroTitle: "Algorithm Confusion Prevented",
      outroSubtitle: "Public keys cannot be abused as HMAC secrets",
      outroSummary:
        "Verification algorithm pinning stops cross-scheme JWT forgery.",
    },
    mitigation: {
      title: "Pin allowed algorithms when calling jwt.verify()",
      explanation:
        "Passing the algorithms option blocks tokens that downgrade RS256 to HS256 or none.",
    },
  },

  "otp-2fa-bypass": {
    subtitle: "6-digit code brute force & response manipulation",
    fullName: "2FA / OTP Brute-Force & Response Manipulation",
    description:
      'The 6-digit OTP verification endpoint neither limits wrong attempts nor binds the session to server-side verification state, allowing attackers to guess the code or tamper {"valid":false} into true.',
    targetLabel: "MFA / OTP Verification Endpoint",
    mitigationSummary: "5-Attempt Lockout + Server-Side State",
    attackFlow: {
      step1Title: "Send Thousands of OTP Guesses Without Rate Limits",
      step1Summary: "000000–999999 tested in parallel against /api/mfa/verify",
      step1Detail:
        "The attacker automates 6-digit guesses using IP/header rotation or looks for JSON response tampering.",
      step1Badge: "OTP BRUTE",
      step2Title: "OTP Matches & MFA Session Succeeds",
      step2Summary: "Victim account unlocked despite 2FA",
      step2Detail:
        "With no attempt limit or lockout TTL, the attacker bypasses the second verification factor.",
      step2Badge: "2FA BYPASSED",
      packet1Label: "POST /mfa/verify (code: 000001..482910)",
      packet1Info: "Repeated OTP guesses without failure throttling",
      packet2Label: '200 OK {"mfaVerified":true, "session":"..."}',
      packet2Info: "2FA check bypassed via brute force",
      httpHighlightLabel: "Unlimited OTP Guessing",
      httpHighlightExplanation:
        "Without a per-challengeId attempt cap (max 3–5 tries), the 10^6 code space can be exhausted within minutes.",
      outroTitle: "2FA Verification Bypassed",
      outroSubtitle: "Missing attempt throttling & server-side state binding",
      outroSummary:
        "Invalidate the OTP challenge after 3–5 failed tries and store MFA verification state strictly server-side.",
    },
    defendFlow: {
      stepTitle: "Challenge Lockout After 5 Failures + Server-Bound Token",
      stepSummary: "challengeId auto-revoked & source IP throttled",
      stepDetail:
        "After 5 failed guesses, the server revokes the challengeId, forces re-login, and alerts the SIEM.",
      guardBadge: "OTP LOCKOUT",
      ruleName: "Revoke OTP Challenge After 5 Failed Attempts",
      sensor: "Auth Rate-Limiter + SIEM",
      matchedInput: "5+ failed POST /api/auth/mfa-verify on same challengeId",
      explanation:
        "Limiting attempts per challengeId and userId (not only by IP) stops distributed brute force.",
      mitigationHint:
        "Consider phishing- and brute-force-resistant WebAuthn/Passkeys.",
      blockPacketLabel: "429 Too Many Attempts (Challenge Revoked)",
      blockInfo: "OTP challenge revoked after exceeding failure limit",
      outroTitle: "OTP Brute Force Stopped",
      outroSubtitle: "MFA challenge automatically revoked before guessing succeeds",
      outroSummary:
        "Per-challenge lockouts and server-side state validation keep 2FA reliable.",
    },
    mitigation: {
      title: "Invalidate the OTP challenge after 5 failed attempts",
      secureSnippet: `const attempts = await redis.incr(\`mfa:tries:\${challengeId}\`);
if (attempts > 5) {
  await redis.del(\`mfa:otp:\${challengeId}\`);
  throw new Error("Too many attempts");
}`,
      explanation:
        "Limiting attempts per challengeId stops guessing even when attackers rotate IPs.",
    },
  },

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
