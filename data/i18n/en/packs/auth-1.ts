import type { CompactEnTranslation } from "../types";

export const AUTH_PACK_EN_1: Record<string, CompactEnTranslation> = {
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
};
