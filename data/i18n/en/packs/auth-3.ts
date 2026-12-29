import type { CompactEnTranslation } from "../types";

export const AUTH_PACK_EN_3: Record<string, CompactEnTranslation> = {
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
};
