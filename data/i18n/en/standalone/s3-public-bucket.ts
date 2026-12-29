import type { FullEnTranslation } from "../types";

export const S3_PUBLIC_BUCKET_EN: FullEnTranslation = {
  name: "Public Cloud Bucket",
  subtitle: "Archive exposure via open ACL/Policy",
  overview: {
    fullName: "Public Object Storage Misconfiguration & Data Exposure",
    description:
      "When an object storage bucket is granted public read access (Principal: '*') without Block Public Access, anyone on the internet can list bucket contents and anonymously download database backups or sensitive files.",
    facts: [
      { label: "Category", value: "Cloud / Infra (OWASP A01)" },
      { label: "Weakness", value: "CWE-732 (Incorrect Permission Assignment)" },
      { label: "ATT&CK", value: "T1530 (Data from Cloud Storage)" },
      { label: "Mitigation", value: "Block Public Access + KMS Encryption" },
    ],
  },
  mitigation: {
    title: "Enable Block Public Access + restrict IAM Principal & enforce KMS",
    explanation:
      "Enabling S3 Block Public Access at the account or bucket level overrides accidental public policies, while KMS encryption restricts decryption to authorized roles only.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "app-server": { name: "Object Storage", address: "prod-backups" },
      },
      steps: [
        {
          title: "Public Bucket Enumeration & Listing",
          summary: "Attacker discovers bucket is listable without authentication",
          detail:
            "The attacker scans common bucket names/subdomains and sends an anonymous GET /?list-type=2 request. Storage returns an XML listing of all backup files.",
          nodeStates: {
            attacker: "ENUMERATION",
            "app-server": "PUBLIC ACL",
          },
          facts: [
            { label: "Authentication", value: "None (Anonymous)" },
            { label: "Discovery", value: "db-dump-2026.sql.gz" },
          ],
        },
        {
          title: "Bulk Download of Database Archives",
          summary: "Backups downloaded directly without IAM credentials",
          detail:
            "Because Principal='*' permits GetObject, the entire production backup is downloaded by the attacker over the public internet.",
          nodeStates: {
            "app-server": "DATA LEAKED",
            attacker: "EXFIL COMPLETE",
          },
          facts: [
            { label: "Impact", value: "Customer Data Breach" },
            { label: "Size", value: "420 MB SQL archive" },
          ],
        },
      ],
      events: {
        "s3-atk-1": {
          packetLabel: "GET /?list-type=2 (Anonymous)",
          info: "Anonymous ListObjectsV2 on bucket prod-backups",
          inspector: {
            seenOn: "Internet → Object Storage",
            highlights: [
              {
                label: "Publicly Exposed Bucket",
                explanation:
                  "No Authorization/Signature v4 header is present, yet the bucket still allows listing file contents.",
              },
            ],
          },
        },
        "s3-atk-2": {
          packetLabel: "200 OK (db-dump-2026.sql.gz · 420 MB)",
          info: "GET /db-dump-2026.sql.gz succeeded without credentials",
        },
      },
      outro: {
        title: "Cloud Data Breach Occurred",
        subtitle: "Principal: '*' policy exposed private archives",
        summary:
          "Public access misconfiguration is one of the most common—and most easily preventable—causes of cloud data breaches.",
        facts: [
          { label: "Root Cause", value: "Bucket Policy Principal: '*'" },
          { label: "Fix", value: "Block Public Access + KMS" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "app-server": { name: "Private Storage", address: "prod-backups" },
        siem: { name: "CloudTrail / SIEM", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Block Public Access Denies Anonymous Requests",
          summary: "Requests without IAM SigV4 are immediately blocked with 403",
          detail:
            "Block Public Access policies deny all anonymous access while CloudTrail logs the unauthorized access attempt to the SIEM.",
          nodeStates: {
            "app-server": "PRIVATE ONLY",
            siem: "CLOUDTRAIL",
          },
          facts: [
            { label: "Status", value: "403 AccessDenied" },
            { label: "Encryption", value: "SSE-KMS Enabled" },
          ],
        },
      ],
      events: {
        "s3-def-1": {
          packetLabel: "GET /?list-type=2 (Anonymous)",
          info: "Anonymous request targeting protected bucket",
        },
        "s3-def-2": {
          packetLabel: "CloudTrail: AccessDenied Logged",
          info: "CloudTrail logged anonymous ListObjectsV2 denied with 403",
          inspector: {
            telemetry: {
              sensor: "Cloud Storage IAM + CloudTrail",
              ruleName: "Block Public Access & Require SigV4 Auth",
              matchedInput: "Anonymous GetObject/ListBucket on prod-backups",
              explanation:
                "Enabling BlockPublicPolicy prevents the bucket from being exposed publicly and enforces IAM SigV4 signing.",
            },
          },
        },
        "s3-def-3": {
          packetLabel: "403 AccessDenied",
          info: "HTTP/1.1 403 AccessDenied",
        },
      },
      outro: {
        title: "Cloud Storage Securely Isolated",
        subtitle: "Public access blocked at account level",
        summary:
          "Block Public Access paired with CloudTrail auditing ensures sensitive archives can never be accessed anonymously.",
        facts: [
          { label: "Control", value: "Block Public Access + IAM" },
          { label: "Data Exposed", value: "0 bytes" },
        ],
      },
    },
  },
};
