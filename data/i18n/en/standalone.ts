import { ARP_SPOOFING_EN } from "./standalone/arp-spoofing";
import { C2_LATERAL_MOVEMENT_EN } from "./standalone/c2-lateral-movement";
import { CSRF_TRANSFER_EN } from "./standalone/csrf-transfer";
import { DNS_POISONING_EN } from "./standalone/dns-poisoning";
import { JWT_ALG_NONE_EN } from "./standalone/jwt-alg-none";
import { PHP2SHELL_EN } from "./standalone/php2shell";
import { S3_PUBLIC_BUCKET_EN } from "./standalone/s3-public-bucket";
import { SQLI_AUTH_BYPASS_EN } from "./standalone/sqli-auth-bypass";
import { SSRF_IMDS_EN } from "./standalone/ssrf-imds";
import { SSRF_INTERNAL_EN } from "./standalone/ssrf-internal";
import { SYN_FLOOD_DDOS_EN } from "./standalone/syn-flood-ddos";
import { XSS_SESSION_HIJACK_EN } from "./standalone/xss-session-hijack";
import type { FullEnTranslation } from "./types";

export const STANDALONE_EN: Record<string, FullEnTranslation> = {
  "ssrf-imds": SSRF_IMDS_EN,
  "ssrf-internal": SSRF_INTERNAL_EN,
  "sqli-auth-bypass": SQLI_AUTH_BYPASS_EN,
  php2shell: PHP2SHELL_EN,
  "xss-session-hijack": XSS_SESSION_HIJACK_EN,
  "jwt-alg-none": JWT_ALG_NONE_EN,
  "csrf-transfer": CSRF_TRANSFER_EN,
  "arp-spoofing": ARP_SPOOFING_EN,
  "dns-poisoning": DNS_POISONING_EN,
  "syn-flood-ddos": SYN_FLOOD_DDOS_EN,
  "s3-public-bucket": S3_PUBLIC_BUCKET_EN,
  "c2-lateral-movement": C2_LATERAL_MOVEMENT_EN,
};
