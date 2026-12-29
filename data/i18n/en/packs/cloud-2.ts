import type { CompactEnTranslation } from "../types";

export const CLOUD_PACK_EN_2: Record<string, CompactEnTranslation> = {
  "supply-chain-typosquat": {
    subtitle: "Typosquatted package executes malicious postinstall",
    fullName: "Dependency Typosquatting & Malicious Postinstall Script",
    description:
      "A developer mistypes an npm/PyPI package name (e.g., 'expresss' instead of 'express'). When npm install runs, a malicious postinstall script immediately reads ~/.ssh and environment variables.",
    targetLabel: "Developer Workstation / Build Server",
    mitigationSummary: "Lockfile + --ignore-scripts + Provenance",
    nodeNames: {
      "c2-server": { name: "Fake Registry" },
      internet: { address: "Public Route" },
    },
    attackFlow: {
      step1Title: "Download Typosquatted Package",
      step1Summary: "npm install fetches the malicious package",
      step1Detail:
        "The lookalike package embeds a 'postinstall' script automatically executed by the package manager.",
      step1Badge: "TYPOSQUAT",
      step2Title: "Postinstall Script Exfiltrates Tokens",
      step2Summary: "NPM_TOKEN & SSH keys exfiltrated",
      step2Detail:
        "The script reads process.env and local credential files, then sends them to the attacker's server.",
      step2Badge: "TOKEN STOLEN",
      packet1Label: "GET /expresss-1.0.0.tgz (Typosquat)",
      packet1Info: "Downloading spoofed npm package with postinstall script",
      packet1Size: "48 KB",
      packet2Label: "POST Exfil ~/.npmrc & process.env",
      packet2Info: "Postinstall script exfiltrates developer secrets",
      packet2Size: "1.9 KB",
      outroTitle: "Developer Supply Chain Compromised",
      outroSubtitle: "Lifecycle script executed automatically on install",
      outroSummary:
        "Use npm ci with verified lockfiles, audit dependencies, and pass --ignore-scripts in CI.",
    },
    defendFlow: {
      stepTitle: "Private Registry + Lockfile Integrity + No Scripts",
      stepSummary: "Unlisted packages blocked & postinstall prevented",
      stepDetail:
        "An internal registry proxy blocks packages younger than 7 days or similar to popular names, and CI runs with --ignore-scripts.",
      guardBadge: "LOCK + AUDIT",
      sensor: "Artifact Proxy + Socket/Audit",
      ruleName: "Block Typosquatting & CI Postinstall Execution",
      matchedInput: "New package 'expresss' containing install script",
      explanation:
        "Combining SHA-512 lockfiles, a registry proxy, and --ignore-scripts prevents arbitrary code from running on install.",
      mitigationHint:
        "Verify package provenance/SLSA attestations before approving dependency PRs.",
      blockPacketLabel: "403 Blocked by Artifact Security Proxy",
      blockInfo: "Suspected typosquatting package rejected before download",
      outroTitle: "Supply Chain Protected",
      outroSubtitle: "Dependencies audited & install scripts controlled",
      outroSummary:
        "Dependency screening at the registry proxy prevents malicious packages from entering builds.",
    },
    mitigation: {
      title: "Use npm ci --ignore-scripts in CI and verify lockfiles",
      vulnerableSnippet: `npm install # allows arbitrary postinstall scripts`,
      explanation:
        "--ignore-scripts prevents lifecycle scripts from running automatically during installation.",
    },
  },
  "redis-unauth-rce": {
    subtitle: "Passwordless Redis exposed on port 6379",
    fullName: "Unauthenticated Redis Exposure (Data Wipe / SSH Key Write)",
    description:
      "A Redis instance is bound to 0.0.0.0:6379 without requirepass and exposed to the internet. An attacker connects directly to read session caches or write authorized_keys via CONFIG SET.",
    targetLabel: "Redis Cache Server (6379)",
    mitigationSummary: "Bind 127.0.0.1/Private + ACL + TLS",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Route" },
    },
    attackFlow: {
      step1Title: "Connect Directly to Port 6379 Without Auth",
      step1Summary: "INFO & KEYS * commands return immediately",
      step1Detail:
        "The attacker sends raw RESP commands and gains full access to the entire key-value cache.",
      step1Badge: "NO AUTH",
      step2Title: "Write Arbitrary Files / Wipe Cache",
      step2Summary: "CONFIG SET dir /root/.ssh or FLUSHALL",
      step2Detail:
        "The attacker abuses CONFIG SET to write SSH keys or ransom stored data.",
      step2Badge: "DISK WRITE",
      packet1Label: "RESP: KEYS * / INFO server",
      packet1Info: "Full unauthenticated access to Redis",
      packet1Size: "68 B",
      packet2Label: "CONFIG SET dir /root/.ssh + SAVE",
      packet2Info: "Writing payload to host filesystem via RDB snapshot",
      packet2Size: "240 B",
      outroTitle: "Redis Fully Compromised",
      outroSubtitle: "Internal cache port exposed without authentication",
      outroSummary:
        "Bind Redis to private networks only, enable Redis ACLs/strong passwords, and disable or rename dangerous commands.",
    },
    defendFlow: {
      stepTitle: "Private VPC Bind + Redis ACL + Rename CONFIG",
      stepSummary: "Port 6379 closed to internet & ACL TLS enforced",
      stepDetail:
        "The security group blocks port 6379 publicly; Redis listens only on an internal VPC IP and enforces ACL authentication.",
      guardBadge: "PRIVATE + ACL",
      sensor: "VPC Firewall + Redis ACL",
      ruleName: "Block Public Exposure of Port 6379 & Require ACL",
      matchedInput: "External connection attempt to TCP/6379",
      explanation:
        "Internal data stores like Redis are not designed to be exposed directly to the public internet.",
      mitigationHint:
        "Disable CONFIG and FLUSHALL commands in production redis.conf.",
      blockPacketLabel: "Connection Dropped by VPC Security Group",
      blockInfo: "Port 6379 unreachable from outside the VPC",
      outroTitle: "Redis Secured in Private Network",
      outroSubtitle: "Network isolation & ACLs close the attack vector",
      outroSummary:
        "Restricting network binding and enforcing ACLs protects application caches and session data.",
    },
    mitigation: {
      title: "Bind Redis to loopback/private IP, enable ACLs, and disable CONFIG",
      explanation:
        "Removing access to the CONFIG command prevents writing files to the host.",
    },
  },
  "elastic-public-dump": {
    subtitle: "Log & PII indices open without authentication",
    fullName: "Unsecured Elasticsearch / OpenSearch Cluster Data Dump",
    description:
      "A search engine cluster is exposed on port 9200 without security plugins enabled. An attacker queries _cat/indices and downloads millions of log rows along with customer PII.",
    targetLabel: "Elasticsearch Cluster (9200)",
    mitigationSummary: "Enable TLS + RBAC Auth + Private VPC",
    nodeNames: {
      attacker: { name: "Attacker" },
      internet: { address: "Public Route" },
    },
    attackFlow: {
      step1Title: "Query /_cat/indices?v Without Credentials",
      step1Summary: "Listing all log & user indices",
      step1Detail:
        "The attacker discovers the customers-2026 index containing millions of documents.",
      step1Badge: "INDEX LIST",
      step2Title: "Scroll & Extract All Documents",
      step2Summary: "Millions of PII records downloaded via _search API",
      step2Detail:
        "The attacker repeatedly runs GET /customers-2026/_search?size=10000.",
      step2Badge: "DB DUMPED",
      packet1Label: "GET /_cat/indices?v HTTP/1.1",
      packet1Info: "Enumerating cluster indices without authentication",
      packet1Size: "150 B",
      packet2Label: "200 OK (1.2M Log & PII Documents)",
      packet2Info: "Bulk exfiltration of customer JSON documents",
      packet2Size: "85 MB",
      outroTitle: "Search Cluster Dumped",
      outroSubtitle: "Port 9200 exposed without authentication",
      outroSummary:
        "Move Elastic/OpenSearch to a private subnet and enable xpack.security + mTLS.",
    },
    defendFlow: {
      stepTitle: "Private Subnet + xpack.security + TLS",
      stepSummary: "Public access blocked & requests require Basic/OIDC Auth",
      stepDetail:
        "The cluster only accepts TLS-encrypted connections from backend services inside the VPC with role-based authorization.",
      guardBadge: "TLS + AUTH",
      sensor: "VPC SG + Elastic Security",
      ruleName: "Require Authentication & VPC Isolation on Port 9200",
      matchedInput: "GET /_cat/indices without Authorization header",
      explanation:
        "Disabling anonymous access and isolating port 9200 inside the VPC prevents bulk log leaks.",
      mitigationHint:
        "Mask sensitive fields (tokens, passwords, national IDs) before shipping to log aggregators.",
      blockPacketLabel: "401 Unauthorized / VPC Timeout",
      blockInfo: "Cluster rejects anonymous requests and port 9200 is closed",
      outroTitle: "Index Data Protected",
      outroSubtitle: "Cluster isolated in VPC and authenticated",
      outroSummary:
        "Combining network isolation with RBAC protects all logs and indexed data.",
    },
    mitigation: {
      title: "Enable xpack.security and restrict access to the VPC only",
      explanation:
        "Enabling security ensures every request must be authenticated.",
    },
  },
  "iam-wildcard-role": {
    subtitle: "Action: '*' permission leads to full account takeover",
    fullName: "Over-Privileged Cloud IAM Policy (Wildcard Action/Resource)",
    description:
      "A microservice is granted an IAM Policy with Action: '*' and Resource: '*'. If the service is leaked or compromised, an attacker can call iam:CreateAccessKey or sts:AssumeRole to become cloud account admin.",
    targetLabel: "Cloud IAM Control Plane",
    mitigationSummary: "Least-Privilege Policy + Permission Boundary",
    nodeNames: {
      "web-server": { name: "Compromised App" },
    },
    attackFlow: {
      step1Title: "Call iam:CreateUser / AttachAdminPolicy",
      step1Summary: "Application role permitted to modify IAM",
      step1Detail:
        "Using the app role credentials, the attacker creates a backdoor user with AdministratorAccess.",
      step1Badge: "IAM ESCALATE",
      step2Title: "Full Cloud Account Control Seized",
      step2Summary: "Attacker obtains permanent admin Access Keys",
      step2Detail:
        "The attacker can now access billing, VPCs, S3, and databases across the entire account.",
      step2Badge: "CLOUD ADMIN",
      packet1Label: "POST iam:AttachUserPolicy (AdministratorAccess)",
      packet1Info: "Wildcard '*' role escalates privileges of a new user",
      packet1Size: "390 B",
      packet2Label: "200 OK (New Admin AccessKeyId Issued)",
      packet2Info: "Permanent cloud admin credentials created",
      packet2Size: "480 B",
      outroTitle: "Full Cloud Account Escalation",
      outroSubtitle: "Wildcard '*' violates the principle of least privilege",
      outroSummary:
        "Grant per-action specific permissions and attach IAM Permission Boundaries and SCPs.",
    },
    defendFlow: {
      stepTitle: "Least Privilege + IAM Permission Boundary",
      stepSummary: "iam:* calls explicitly denied by SCP/Boundary",
      stepDetail:
        "The app role only has read permission on a single specific bucket, and a Permission Boundary blocks IAM modifications.",
      guardBadge: "SCP DENY",
      sensor: "Cloud IAM + CloudTrail SIEM",
      ruleName: "Deny IAM Escalation & Monitor CreateAccessKey",
      matchedInput: "iam:AttachUserPolicy called by workload role",
      explanation:
        "A permission boundary sets an upper privilege ceiling even if a primary policy mistakenly grants wildcards.",
      mitigationHint:
        "Run IAM Access Analyzer regularly to prune unused permissions.",
      blockPacketLabel: "403 ExplicitDeny by Permission Boundary",
      blockInfo: "IAM modification denied & CloudTrail emits an alert",
      outroTitle: "IAM Escalation Thwarted",
      outroSubtitle: "Blast radius remains contained",
      outroSummary:
        "Least privilege and Permission Boundaries limit damage if a single service is breached.",
    },
    mitigation: {
      title: "Replace wildcard '*' with specific actions + attach a Permission Boundary",
      explanation:
        "Workloads should only access the specific resources they strictly require.",
    },
  },
};
