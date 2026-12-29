import type { FullEnTranslation } from "../types";

export const PHP2SHELL_EN: FullEnTranslation = {
  name: "PHP2Shell",
  subtitle: "Malicious PHP file upload leading to Web Shell",
  overview: {
    fullName: "Unrestricted File Upload to PHP Web Shell (PHP2Shell RCE)",
    description:
      "When a file upload feature only checks the client-supplied Content-Type header without validating extensions, magic bytes, or disabling script execution in /uploads/, an attacker can upload a .php file containing shell commands to achieve Remote Code Execution (RCE) on the server.",
    facts: [
      { label: "Category", value: "Web / AppSec (OWASP A04)" },
      { label: "Weakness", value: "CWE-434 (Unrestricted File Upload)" },
      { label: "ATT&CK", value: "T1505.003 (Web Shell)" },
      { label: "Risky Extensions", value: ".php, .phtml, .php5, .phar" },
      { label: "Mitigation", value: "MIME Allowlist + Non-Exec Storage" },
    ],
  },
  mitigation: {
    title: "Disable PHP execution in upload folders & store files outside webroot",
    vulnerableSnippet: `# Vulnerable: /uploads/ folder is also forwarded to PHP-FPM
location ~ \\.php$ {
  include fastcgi_params;
  fastcgi_pass unix:/run/php/php-fpm.sock;
}`,
    secureSnippet: `# Secure: completely block script execution in public upload directories
location ~* ^/uploads/.*\\.(php|phtml|phar|cgi|pl)$ {
  return 403;
}
# + Validate magic bytes (finfo), rename to UUID, & store in object storage`,
    explanation:
      "Disabling the PHP handler on /uploads/ prevents scripts from running even if a file lands there, while magic-byte inspection, an extension allowlist (.jpg/.png), and UUID renaming outside the webroot close upload RCE completely.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "PHP Upload Portal", address: "203.0.113.10" },
        "app-server": { name: "Server OS Shell", address: "10.0.10.20" },
      },
      steps: [
        {
          title: "Upload shell.php Payload (MIME Spoof)",
          summary: "Attacker disguises a PHP script as a JPEG image",
          detail:
            "The attacker sends a multipart request to /upload.php with the .php extension on shell.php while spoofing the Content-Type header to image/jpeg to bypass naive checks.",
          nodeStates: {
            attacker: "UPLOAD .PHP",
          },
          facts: [
            { label: "Endpoint", value: "POST /upload.php" },
            { label: "Bypass Trick", value: "Spoofed Content-Type: image/jpeg" },
          ],
        },
        {
          title: "Server Stores Script in Webroot",
          summary: "/uploads/shell.php location returned to client",
          detail:
            "The server fails to verify magic bytes or file extension, saves shell.php directly inside the public /uploads/ directory, and returns its access URL.",
          nodeStates: {
            "web-server": "INFILTRATED",
          },
          facts: [
            { label: "Web Path", value: "/uploads/shell.php" },
            { label: "Flaw", value: "PHP execution enabled in /uploads/" },
          ],
        },
        {
          title: "Trigger Web Shell & Execute OS Commands",
          summary: "GET /uploads/shell.php?cmd=id executes shell commands",
          detail:
            "The attacker requests the newly uploaded file URL with query parameter ?cmd=. PHP-FPM executes shell_exec() directly on the server's operating system.",
          nodeStates: {
            "web-server": "WEB SHELL",
            "app-server": "RCE ACTIVE",
          },
          facts: [
            { label: "RCE Vector", value: "shell_exec($_GET['cmd'])" },
            { label: "Privilege", value: "www-data (web user)" },
          ],
        },
        {
          title: "Shell Output Returned to Attacker",
          summary: "Attacker gains remote command execution control",
          detail:
            "OS command output (uid, kernel info, and config file access) is returned over the HTTP response, giving the attacker a full foothold for persistence.",
          nodeStates: {
            attacker: "RCE SHELL",
            "web-server": "COMPROMISED",
          },
          facts: [
            { label: "Impact", value: "Full Remote Code Execution" },
            { label: "Follow-on Risk", value: "Steal .env / Network Pivot" },
          ],
        },
      ],
      events: {
        "php2shell-atk-1": {
          packetLabel: "POST /upload.php (shell.php)",
          info: 'POST /upload.php multipart filename="shell.php" (image/jpeg)',
          inspector: {
            seenOn: "Attacker → PHP Upload Portal",
            highlights: [
              {
                label: "PHP Script Extension",
                explanation:
                  "Filename ends in .php even though Content-Type is spoofed as image/jpeg.",
              },
              {
                label: "PHP Web Shell Payload",
                explanation:
                  "shell_exec() executes the URL cmd parameter directly in the OS shell.",
              },
            ],
            decodedSections: [
              {
                title: "Multipart Upload Analysis",
                entries: [
                  { key: "Filename", value: "shell.php" },
                  {
                    key: "Client Content-Type",
                    value: "image/jpeg (Spoofed)",
                    note: "This header is fully client-controlled and must never be trusted.",
                  },
                ],
              },
            ],
          },
        },
        "php2shell-atk-2": {
          packetLabel: "201 Created (/uploads/shell.php)",
          info: '201 Created {"url":"/uploads/shell.php"}',
        },
        "php2shell-atk-3": {
          packetLabel: "GET /uploads/shell.php?cmd=id",
          info: "GET /uploads/shell.php?cmd=id%20%26%26%20uname%20-a",
          inspector: {
            seenOn: "Attacker → PHP Upload Portal",
            highlights: [
              {
                label: "Remote OS Command",
                explanation:
                  "The cmd query parameter is passed by PHP to the system shell to run id && uname -a.",
              },
            ],
          },
        },
        "php2shell-atk-4": {
          packetLabel: "/bin/sh -c 'id && uname -a'",
          info: "php-fpm spawn /bin/sh -c 'id && uname -a'",
        },
        "php2shell-atk-5": {
          packetLabel: "200 OK (uid=33(www-data) Linux)",
          info: "200 OK uid=33(www-data) gid=33(www-data) Linux ...",
          inspector: {
            seenOn: "PHP Upload Portal → Attacker",
            decodedSections: [
              {
                title: "RCE Compromise Evidence",
                entries: [
                  { key: "OS User", value: "www-data (uid=33)" },
                  {
                    key: "Impact",
                    value: "Arbitrary command execution via PHP Web Shell",
                  },
                ],
              },
            ],
          },
        },
      },
      outro: {
        title: "Server Compromised via PHP Web Shell",
        subtitle: "Unvalidated upload + executable PHP directory caused RCE",
        summary:
          "The attacker bypassed the Content-Type filter by uploading shell.php and immediately executed OS commands from a browser. Enable DEFEND mode above to see how to close this gap.",
        facts: [
          { label: "Root Cause", value: "Trusted Content-Type + Webroot Exec" },
          { label: "Key Fix", value: "Magic Bytes + Non-Exec /uploads/" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "WAF & Upload Guard", address: "203.0.113.5" },
        "web-server": { name: "Upload Portal (Hardened)", address: "203.0.113.10" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Attacker Submits shell.php Upload",
          summary: "Same web shell payload is sent to WAF & Upload Guard",
          detail:
            "The attacker sends the multipart shell.php file with a spoofed image/jpeg Content-Type through the edge WAF.",
          nodeStates: {
            attacker: "UPLOAD .PHP",
            waf: "INSPECT",
          },
          facts: [
            { label: "Layer 1", value: "WAF Detects Extension & <?php" },
            { label: "Layer 2", value: "Magic Bytes Check + Non-Exec" },
          ],
        },
        {
          title: "WAF & Guard Block PHP Script",
          summary: ".php extension and <?php signature rejected + logged to SIEM",
          detail:
            "The WAF detects the .php extension and PHP opening tag inside a payload claiming to be JPEG, blocks the upload before it touches disk, and fires a SIEM alert.",
          nodeStates: {
            waf: "BLOCK",
            "web-server": "NON-EXEC",
            siem: "ALERT",
          },
          facts: [
            { label: "HTTP Status", value: "403 Forbidden" },
            { label: "Folder Policy", value: "PHP execution disabled in /uploads/" },
          ],
        },
        {
          title: "Upload Rejected & Server Protected",
          summary: "No malicious file is stored or executed",
          detail:
            "The attacker receives 403 Forbidden. Even if a polyglot image file were uploaded, the storage directory disables PHP-FPM and renames files to UUIDs.",
          nodeStates: {
            attacker: "403 BLOCKED",
            "web-server": "SECURE",
          },
          facts: [
            { label: "Stored File", value: "0 bytes (Rejected)" },
            { label: "RCE Risk", value: "Zero (PHP Handler Disabled)" },
          ],
        },
      ],
      events: {
        "php2shell-def-1": {
          packetLabel: "POST /upload.php (shell.php)",
          info: 'POST /upload.php multipart filename="shell.php"',
        },
        "php2shell-def-2": {
          packetLabel: "SIEM Alert: PHP_WEBSHELL_UPLOAD_BLOCKED",
          info: "BLOCKED PHP web shell upload (CWE-434) from 198.51.100.44",
          inspector: {
            telemetry: {
              sensor: "WAF + File Upload Guard",
              ruleName: "Block PHP Extension & Web Shell Payload Uploads",
              matchedInput: 'filename="shell.php" | <?php echo shell_exec($_GET["cmd"]); ?>',
              explanation:
                "Upload Guard validates extensions against an allowlist (.jpg, .png, .webp) and inspects image magic bytes (FF D8 FF). The MIME mismatch and <?php tag trigger an immediate block.",
              mitigationHint:
                "Store uploads outside webroot / private S3, rename to UUIDs, and disable PHP-FPM in /uploads/.",
            },
          },
        },
        "php2shell-def-3": {
          packetLabel: "403 Forbidden (File type disallowed)",
          info: "HTTP/1.1 403 Forbidden (Invalid file extension & contents)",
        },
      },
      outro: {
        title: "PHP2Shell Prevented",
        subtitle: "Magic-byte validation + non-executable folder closed the RCE path",
        summary:
          "By rejecting script extensions, verifying binary file signatures (magic bytes), and disabling PHP execution in upload directories, Web Shell scripts can neither be stored nor run.",
        facts: [
          { label: "Input Validation", value: "Extension Allowlist + Magic Bytes" },
          { label: "Server Hardening", value: "Non-Exec /uploads/ + UUID Rename" },
        ],
      },
    },
  },
};
