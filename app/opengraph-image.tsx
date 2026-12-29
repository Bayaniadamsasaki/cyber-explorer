import { ImageResponse } from "next/og";

export const alt =
  "CyberExplorer · Simulator Interaktif Serangan & Pertahanan Siber 3D";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#07090e",
          backgroundImage:
            "radial-gradient(circle at 82% 18%, rgba(20, 184, 166, 0.22), transparent 46%), radial-gradient(circle at 14% 86%, rgba(225, 29, 72, 0.16), transparent 44%), linear-gradient(145deg, #0b101b 0%, #07090e 100%)",
          padding: "54px 60px",
          color: "#f8fafc",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "sans-serif",
        }}
      >
        {/* Left Brand & Value Proposition */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "635px",
            height: "100%",
          }}
        >
          {/* Top Brand Header */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
              {/* CyberExplorer Hex Squircle Mark */}
              <div
                style={{
                  width: "68px",
                  height: "68px",
                  borderRadius: "18px",
                  background: "linear-gradient(145deg, #2dd4bf 0%, #0d9488 58%, #0f766e 100%)",
                  border: "2px solid rgba(153, 246, 228, 0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 12px 28px rgba(13, 148, 136, 0.38)",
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

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "14px",
                    fontWeight: 700,
                    letterSpacing: "2px",
                    color: "#14b8a6",
                  }}
                >
                  <span>SIMULATOR KEAMANAN SIBER 3D</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "54px",
                    fontWeight: 800,
                    letterSpacing: "-1.5px",
                    lineHeight: 1.05,
                  }}
                >
                  <span style={{ color: "#f8fafc" }}>Cyber</span>
                  <span style={{ color: "#14b8a6" }}>Explorer</span>
                </div>
              </div>
            </div>

            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#cbd5e1",
                lineHeight: 1.38,
                maxWidth: "590px",
              }}
            >
              Simulasi visual langkah demi langkah serangan &amp; pertahanan siber
              dengan topologi 3D, inspektor paket, dan mitigasi kode.
            </div>
          </div>

          {/* Bottom Pills & Author */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 18px",
                  borderRadius: "14px",
                  backgroundColor: "#14b8a6",
                  color: "#042f2e",
                  fontSize: "17px",
                  fontWeight: 800,
                }}
              >
                52 Skenario Aktif
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 18px",
                  borderRadius: "14px",
                  backgroundColor: "#131a29",
                  border: "1px solid #29344c",
                  color: "#e2e8f0",
                  fontSize: "17px",
                  fontWeight: 700,
                }}
              >
                Serangan &amp; Pertahanan
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 18px",
                  borderRadius: "14px",
                  backgroundColor: "#131a29",
                  border: "1px solid #29344c",
                  color: "#e2e8f0",
                  fontSize: "17px",
                  fontWeight: 700,
                }}
              >
                Inspektor HTTP &amp; Hex
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "16px",
                color: "#94a3b8",
                fontWeight: 600,
              }}
            >
              <span>Dirancang oleh</span>
              <span style={{ color: "#f8fafc", fontWeight: 700 }}>
                github.com/Bayaniadamsasaki
              </span>
            </div>
          </div>
        </div>

        {/* Right 3D Isometric Preview Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "410px",
            height: "470px",
            borderRadius: "24px",
            backgroundColor: "#101624",
            border: "1px solid #29354d",
            boxShadow: "0 24px 50px rgba(0, 0, 0, 0.65)",
            padding: "22px",
            justifyContent: "space-between",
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
                fontSize: "15px",
                fontWeight: 700,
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
              <span>SSRF → IMDSv1</span>
            </div>
            <div
              style={{
                display: "flex",
                padding: "4px 10px",
                borderRadius: "999px",
                backgroundColor: "rgba(251, 113, 133, 0.16)",
                border: "1px solid rgba(251, 113, 133, 0.45)",
                color: "#fb7185",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              CRITICAL
            </div>
          </div>

          {/* 3D Isometric Stage Graphic */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "310px",
              borderRadius: "16px",
              backgroundColor: "#090d16",
              border: "1px solid #1e273a",
            }}
          >
            <svg width="340" height="270" viewBox="0 0 340 270" fill="none">
              {/* Projected shadow lines */}
              <line x1="72" y1="205" x2="170" y2="152" stroke="#000000" strokeOpacity="0.45" strokeWidth="4" />
              <line x1="170" y1="152" x2="268" y2="95" stroke="#000000" strokeOpacity="0.45" strokeWidth="4" />

              {/* Active Dashed Attack Beam */}
              <line
                x1="72"
                y1="190"
                x2="170"
                y2="136"
                stroke="#fb7185"
                strokeWidth="3"
                strokeDasharray="7 5"
              />
              <line
                x1="170"
                y1="136"
                x2="268"
                y2="80"
                stroke="#fbbf24"
                strokeWidth="3"
                strokeDasharray="7 5"
              />

              {/* Moving Packet Node */}
              <circle cx="218" cy="108" r="11" fill="#fbbf24" fillOpacity="0.25" />
              <circle cx="218" cy="108" r="5.5" fill="#fbbf24" stroke="#090d16" strokeWidth="2" />

              {/* Node 1: Attacker 3D Laptop */}
              <g transform="translate(72 190)">
                <ellipse cx="0" cy="20" rx="34" ry="13" fill="#000000" fillOpacity="0.35" />
                <polygon points="-28,4 0,18 28,4 0,-10" fill="#2a131c" stroke="#fb7185" strokeWidth="2" />
                <polygon points="-24,-6 -24,-34 10,-48 10,-20" fill="#160c12" stroke="#fb7185" strokeWidth="2" />
                <line x1="-18" y1="-24" x2="-8" y2="-28" stroke="#fb7185" strokeWidth="2.5" strokeLinecap="round" />
              </g>

              {/* Node 2: Web Server 3D Tower */}
              <g transform="translate(170 136)">
                <ellipse cx="0" cy="24" rx="32" ry="13" fill="#000000" fillOpacity="0.4" />
                <polygon points="-24,-10 0,2 0,30 -24,18" fill="#10292b" stroke="#14b8a6" strokeWidth="2" />
                <polygon points="0,2 24,-10 24,18 0,30" fill="#0a1c1e" stroke="#14b8a6" strokeWidth="2" />
                <polygon points="-24,-10 0,-22 24,-10 0,2" fill="#173e40" stroke="#14b8a6" strokeWidth="2" />
                <polyline points="-24,-10 0,2 24,-10" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" />
                <circle cx="-14" cy="1" r="2.2" fill="#10b981" />
                <circle cx="-14" cy="10" r="2.2" fill="#14b8a6" />
              </g>

              {/* Node 3: Cloud IMDS 3D Cloud */}
              <g transform="translate(268 80)">
                <ellipse cx="0" cy="22" rx="34" ry="12" fill="#000000" fillOpacity="0.35" />
                <path
                  d="M -26 10 C -34 10 -36 -4 -24 -7 C -21 -22 0 -26 11 -16 C 23 -23 36 -11 30 1 C 36 4 33 10 26 10 Z"
                  fill="#261f0d"
                  stroke="#fbbf24"
                  strokeWidth="2.2"
                />
                <circle cx="-3" cy="-2" r="4" stroke="#fbbf24" strokeWidth="1.8" fill="none" />
                <line x1="1" y1="-2" x2="10" y2="-2" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </svg>
          </div>

          {/* Bottom Payload Tag */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              borderRadius: "12px",
              backgroundColor: "#0c111d",
              border: "1px solid #1e273a",
              fontSize: "13px",
              color: "#94a3b8",
            }}
          >
            <span>POST /api/fetch-preview</span>
            <span style={{ color: "#14b8a6", fontWeight: 700 }}>169.254.169.254</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
