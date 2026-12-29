interface OgLeftColumnProps {
  scenarioCount: number;
  criticalCount: number;
  highCount: number;
}

export function OgLeftColumn({
  scenarioCount,
  criticalCount,
  highCount,
}: OgLeftColumnProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        flex: 1,
        height: "100%",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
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

      <div style={{ display: "flex", gap: "12px", width: "100%" }}>
        {[
          {
            value: scenarioCount,
            label: "Skenario Aktif",
            color: "#2dd4bf",
            bg: "rgba(20, 184, 166, 0.14)",
            border: "rgba(45, 212, 191, 0.45)",
          },
          {
            value: criticalCount,
            label: "Risiko Critical",
            color: "#fb7185",
            bg: "rgba(251, 113, 133, 0.12)",
            border: "rgba(251, 113, 133, 0.42)",
          },
          {
            value: highCount,
            label: "Risiko High",
            color: "#fbbf24",
            bg: "rgba(251, 191, 36, 0.12)",
            border: "rgba(251, 191, 36, 0.4)",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              padding: "14px 16px",
              borderRadius: "16px",
              backgroundColor: metric.bg,
              border: `1px solid ${metric.border}`,
              gap: "4px",
            }}
          >
            <span style={{ fontSize: "28px", fontWeight: 800, color: metric.color }}>
              {metric.value}
            </span>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0" }}>
              {metric.label}
            </span>
          </div>
        ))}
      </div>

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
  );
}
