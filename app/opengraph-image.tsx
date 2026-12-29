import { ImageResponse } from "next/og";
import { SCENARIOS } from "@/data/scenarios";

export const alt =
  "CyberExplorer · Simulator Interaktif Serangan & Pertahanan Siber 3D";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const scenarioCount = SCENARIOS.length;
  const criticalCount = SCENARIOS.filter((s) => s.severity === "critical").length;
  const highCount = SCENARIOS.filter((s) => s.severity === "high").length;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#08121c",
          backgroundImage:
            "radial-gradient(circle at 80% 18%, rgba(20, 184, 166, 0.24), transparent 48%), radial-gradient(circle at 14% 88%, rgba(225, 29, 72, 0.16), transparent 45%), linear-gradient(140deg, #0d1926 0%, #09131e 55%, #071019 100%)",
          padding: "36px 42px",
          color: "#f8fafc",
          justifyContent: "space-between",
          alignItems: "stretch",
          gap: "28px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Left Brand, Metrics & Value Proposition */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            height: "100%",
          }}
        >
          {/* Top Brand Header */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              {/* CyberExplorer Zero-Black Teal 3D Mark */}
              <div
                style={{
                  width: "68px",
                  height: "68px",
                  borderRadius: "18px",
                  background:
                    "linear-gradient(145deg, #2dd4bf 0%, #0d9488 58%, #0f766e 100%)",
                  border: "2px solid rgba(153, 246, 228, 0.72)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 12px 26px rgba(13, 148, 136, 0.42)",
                }}
              >
                <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
                  <path
                    d="M32 10L50 20.5V41.5L32 52L14 41.5V20.5L32 10Z"
                    fill="rgba(255, 255, 255, 0.18)"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22 32.5L29.5 25L35 30.5L43 22.5"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="43" cy="22.5" r="4" fill="#CCFBF1" />
                </svg>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    fontSize: "13px",
                    fontWeight: 800,
                    letterSpacing: "2.2px",
                    color: "#2dd4bf",
                  }}
                >
                  <span>STUDIO SIMULASI KEAMANAN SIBER 3D</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "56px",
                    fontWeight: 800,
                    letterSpacing: "-1.5px",
                    lineHeight: 1.02,
                  }}
                >
                  <span style={{ color: "#f8fafc" }}>Cyber</span>
                  <span style={{ color: "#14b8a6" }}>Explorer</span>
                </div>
              </div>
            </div>

            <div
              style={{
                fontSize: "24px",
                fontWeight: 600,
                color: "#cbd5e1",
                lineHeight: 1.36,
              }}
            >
              Visualisasi interaktif serangan &amp; pertahanan siber langkah demi
              langkah dengan topologi 3D, inspektor payload, dan mitigasi kode.
            </div>
          </div>

          {/* Middle Highlight Metric Cards (fills center space cleanly) */}
          <div style={{ display: "flex", gap: "12px", width: "100%" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "14px 16px",
                borderRadius: "16px",
                backgroundColor: "rgba(20, 184, 166, 0.14)",
                border: "1px solid rgba(45, 212, 191, 0.45)",
                gap: "4px",
              }}
            >
              <span style={{ fontSize: "28px", fontWeight: 800, color: "#2dd4bf" }}>
                {scenarioCount}
              </span>
              <span style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0" }}>
                Skenario Aktif
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "14px 16px",
                borderRadius: "16px",
                backgroundColor: "rgba(251, 113, 133, 0.12)",
                border: "1px solid rgba(251, 113, 133, 0.42)",
                gap: "4px",
              }}
            >
              <span style={{ fontSize: "28px", fontWeight: 800, color: "#fb7185" }}>
                {criticalCount}
              </span>
              <span style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0" }}>
                Risiko Critical
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "14px 16px",
                borderRadius: "16px",
                backgroundColor: "rgba(251, 191, 36, 0.12)",
                border: "1px solid rgba(251, 191, 36, 0.4)",
                gap: "4px",
              }}
            >
              <span style={{ fontSize: "28px", fontWeight: 800, color: "#fbbf24" }}>
                {highCount}
              </span>
              <span style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0" }}>
                Risiko High
              </span>
            </div>
          </div>

          {/* Bottom Domain Tags & Author Bar */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {["WEB & PHP2Shell", "AUTH & IAM", "JARINGAN", "CLOUD IMDS", "PERTAHANAN"].map(
                (label) => (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "8px 13px",
                      borderRadius: "12px",
                      backgroundColor: "#132132",
                      border: "1px solid #273b53",
                      color: "#e2e8f0",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  >
                    {label}
                  </div>
                )
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: "10px",
                borderTop: "1px solid rgba(148, 163, 184, 0.2)",
                fontSize: "15px",
                color: "#94a3b8",
                fontWeight: 600,
              }}
            >
              <span>7 Fase Kill Chain · Inspektor HTTP &amp; Wire Hex</span>
              <span style={{ color: "#f8fafc", fontWeight: 700 }}>
                github.com/Bayaniadamsasaki
              </span>
            </div>
          </div>
        </div>

        {/* Right Full-Height 3D Isometric Preview Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "460px",
            height: "100%",
            borderRadius: "24px",
            backgroundColor: "#101c2b",
            border: "1px solid #293e57",
            boxShadow: "0 24px 50px rgba(4, 10, 18, 0.65)",
            padding: "18px",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          {/* Card Header Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "16px",
                fontWeight: 800,
                color: "#f8fafc",
              }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "999px",
                  backgroundColor: "#fb7185",
                }}
              />
              <span>SSRF → IMDS &amp; PHP2Shell</span>
            </div>
            <div
              style={{
                display: "flex",
                padding: "4px 11px",
                borderRadius: "999px",
                backgroundColor: "rgba(251, 113, 133, 0.16)",
                border: "1px solid rgba(251, 113, 133, 0.48)",
                color: "#fb7185",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              CRITICAL
            </div>
          </div>

          {/* Dense 3D Isometric Stage Graphic */}
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              borderRadius: "16px",
              backgroundColor: "#0a131f",
              border: "1px solid #1e3147",
            }}
          >
            <div
              style={{
                display: "flex",
                position: "relative",
                width: "410px",
                height: "370px",
              }}
            >
              <svg width="410" height="370" viewBox="0 0 410 370" fill="none">
                {/* Subtle studio dot grid */}
                <circle cx="55" cy="35" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="135" cy="35" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="215" cy="35" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="295" cy="35" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="365" cy="35" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="55" cy="125" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="365" cy="125" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="55" cy="225" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="365" cy="225" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="55" cy="325" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="135" cy="325" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="295" cy="325" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
                <circle cx="365" cy="325" r="1.5" fill="#2dd4bf" fillOpacity="0.22" />

                {/* Projected floor cable shadows */}
                <line x1="82" y1="286" x2="205" y2="192" stroke="#04080e" strokeOpacity="0.6" strokeWidth="6" />
                <line x1="205" y1="192" x2="328" y2="96" stroke="#04080e" strokeOpacity="0.6" strokeWidth="6" />
                <line x1="205" y1="192" x2="328" y2="286" stroke="#04080e" strokeOpacity="0.45" strokeWidth="5" />

                {/* Active Dashed Attack & Defense Beams */}
                <line
                  x1="82"
                  y1="268"
                  x2="205"
                  y2="174"
                  stroke="#fb7185"
                  strokeWidth="3.8"
                  strokeDasharray="8 6"
                />
                <line
                  x1="205"
                  y1="174"
                  x2="328"
                  y2="78"
                  stroke="#fbbf24"
                  strokeWidth="3.8"
                  strokeDasharray="8 6"
                />
                <line
                  x1="205"
                  y1="174"
                  x2="328"
                  y2="268"
                  stroke="#10b981"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  strokeOpacity="0.85"
                />

                {/* Moving Packet Node on first beam */}
                <circle cx="144" cy="221" r="15" fill="#fb7185" fillOpacity="0.24" />
                <circle cx="144" cy="221" r="7" fill="#fb7185" stroke="#0a131f" strokeWidth="2.2" />

                {/* Moving Packet Node on second beam */}
                <circle cx="266" cy="126" r="14" fill="#fbbf24" fillOpacity="0.22" />
                <circle cx="266" cy="126" r="6.5" fill="#fbbf24" stroke="#0a131f" strokeWidth="2.2" />

                {/* Node 1: Attacker 3D Laptop (bottom-left) */}
                <g transform="translate(82 268)">
                  <ellipse cx="0" cy="28" rx="46" ry="17" fill="#04080e" fillOpacity="0.45" />
                  <ellipse cx="0" cy="24" rx="52" ry="20" fill="none" stroke="#fb7185" strokeWidth="1.8" strokeDasharray="5 4" strokeOpacity="0.7" />
                  <polygon points="-38,6 0,24 38,6 0,-12" fill="#2e1420" stroke="#fb7185" strokeWidth="2.4" />
                  <polygon points="-32,-8 -32,-46 14,-64 14,-26" fill="#1a0c13" stroke="#fb7185" strokeWidth="2.4" />
                  <line x1="-24" y1="-32" x2="-8" y2="-39" stroke="#fb7185" strokeWidth="3" strokeLinecap="round" />
                </g>

                {/* Node 2: Web Server 3D Tower (center) */}
                <g transform="translate(205 174)">
                  <ellipse cx="0" cy="34" rx="44" ry="16" fill="#04080e" fillOpacity="0.5" />
                  <polygon points="-32,-14 0,2 0,40 -32,24" fill="#123036" stroke="#14b8a6" strokeWidth="2.4" />
                  <polygon points="0,2 32,-14 32,24 0,40" fill="#0c2024" stroke="#14b8a6" strokeWidth="2.4" />
                  <polygon points="-32,-14 0,-30 32,-14 0,2" fill="#19454b" stroke="#14b8a6" strokeWidth="2.4" />
                  <polyline points="-32,-14 0,2 32,-14" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.6" />
                  <circle cx="-18" cy="2" r="3" fill="#10b981" />
                  <circle cx="-18" cy="14" r="3" fill="#2dd4bf" />
                </g>

                {/* Node 3: Cloud IMDS 3D Cloud (top-right) */}
                <g transform="translate(328 78)">
                  <ellipse cx="0" cy="28" rx="44" ry="15" fill="#04080e" fillOpacity="0.45" />
                  <path
                    d="M -34 14 C -44 14 -46 -4 -31 -9 C -27 -29 0 -34 14 -21 C 30 -30 46 -14 39 2 C 46 6 43 14 34 14 Z"
                    fill="#29210e"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                  />
                  <circle cx="-4" cy="-2" r="5.5" stroke="#fbbf24" strokeWidth="2.2" fill="none" />
                  <line x1="2" y1="-2" x2="14" y2="-2" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
                </g>

                {/* Node 4: SIEM / Defense Shield (bottom-right) */}
                <g transform="translate(328 268)">
                  <ellipse cx="0" cy="28" rx="42" ry="15" fill="#04080e" fillOpacity="0.45" />
                  <polygon points="-28,-8 0,6 0,34 -28,20" fill="#102c22" stroke="#10b981" strokeWidth="2.4" />
                  <polygon points="0,6 28,-8 28,20 0,34" fill="#0b2019" stroke="#10b981" strokeWidth="2.4" />
                  <polygon points="-28,-8 0,-22 28,-8 0,6" fill="#153c2e" stroke="#10b981" strokeWidth="2.4" />
                  <path d="M-8 10 L-2 16 L10 2" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </svg>

              {/* HTML Labels for Satori compatibility */}
              <div
                style={{
                  position: "absolute",
                  left: "24px",
                  top: "126px",
                  width: "128px",
                  display: "flex",
                  justifyContent: "center",
                  padding: "5px 10px",
                  borderRadius: "999px",
                  backgroundColor: "#132132",
                  border: "1.5px solid #fb7185",
                  color: "#f8fafc",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                PAYLOAD RCE
              </div>
              <div
                style={{
                  position: "absolute",
                  left: "136px",
                  top: "44px",
                  width: "130px",
                  display: "flex",
                  justifyContent: "center",
                  padding: "5px 10px",
                  borderRadius: "999px",
                  backgroundColor: "#132132",
                  border: "1.5px solid #fbbf24",
                  color: "#f8fafc",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                169.254.169.254
              </div>
              <div
                style={{
                  position: "absolute",
                  left: "32px",
                  top: "316px",
                  width: "100px",
                  display: "flex",
                  justifyContent: "center",
                  color: "#f8fafc",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                Penyerang
              </div>
              <div
                style={{
                  position: "absolute",
                  left: "155px",
                  top: "226px",
                  width: "100px",
                  display: "flex",
                  justifyContent: "center",
                  color: "#f8fafc",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                Portal Web
              </div>
              <div
                style={{
                  position: "absolute",
                  left: "278px",
                  top: "114px",
                  width: "100px",
                  display: "flex",
                  justifyContent: "center",
                  color: "#f8fafc",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                Cloud / Shell
              </div>
              <div
                style={{
                  position: "absolute",
                  left: "278px",
                  top: "316px",
                  width: "100px",
                  display: "flex",
                  justifyContent: "center",
                  color: "#f8fafc",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                WAF &amp; SIEM
              </div>
            </div>
          </div>

          {/* Bottom Payload Tag */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              borderRadius: "12px",
              backgroundColor: "#0c1623",
              border: "1px solid #1f3248",
              fontSize: "13px",
              color: "#94a3b8",
              fontWeight: 600,
            }}
          >
            <span>POST /upload.php · 169.254.169.254</span>
            <span style={{ color: "#2dd4bf", fontWeight: 700 }}>CWE-434 · CWE-918</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
