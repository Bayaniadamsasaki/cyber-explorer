export function OgTopologyCard() {
  return (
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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
        <div style={{ display: "flex", position: "relative", width: "410px", height: "370px" }}>
          <svg width="410" height="370" viewBox="0 0 410 370" fill="none">
            {[
              [55, 35], [135, 35], [215, 35], [295, 35], [365, 35],
              [55, 125], [365, 125], [55, 225], [365, 225],
              [55, 325], [135, 325], [295, 325], [365, 325],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="1.5" fill="#2dd4bf" fillOpacity="0.22" />
            ))}
            <line x1="82" y1="286" x2="205" y2="192" stroke="#04080e" strokeOpacity="0.6" strokeWidth="6" />
            <line x1="205" y1="192" x2="328" y2="96" stroke="#04080e" strokeOpacity="0.6" strokeWidth="6" />
            <line x1="205" y1="192" x2="328" y2="286" stroke="#04080e" strokeOpacity="0.45" strokeWidth="5" />
            <line x1="82" y1="268" x2="205" y2="174" stroke="#fb7185" strokeWidth="3.8" strokeDasharray="8 6" />
            <line x1="205" y1="174" x2="328" y2="78" stroke="#fbbf24" strokeWidth="3.8" strokeDasharray="8 6" />
            <line x1="205" y1="174" x2="328" y2="268" stroke="#10b981" strokeWidth="3" strokeDasharray="6 6" strokeOpacity="0.85" />
            <circle cx="144" cy="221" r="15" fill="#fb7185" fillOpacity="0.24" />
            <circle cx="144" cy="221" r="7" fill="#fb7185" stroke="#0a131f" strokeWidth="2.2" />
            <circle cx="266" cy="126" r="14" fill="#fbbf24" fillOpacity="0.22" />
            <circle cx="266" cy="126" r="6.5" fill="#fbbf24" stroke="#0a131f" strokeWidth="2.2" />

            <g transform="translate(82 268)">
              <ellipse cx="0" cy="28" rx="46" ry="17" fill="#04080e" fillOpacity="0.45" />
              <ellipse cx="0" cy="24" rx="52" ry="20" fill="none" stroke="#fb7185" strokeWidth="1.8" strokeDasharray="5 4" strokeOpacity="0.7" />
              <polygon points="-38,6 0,24 38,6 0,-12" fill="#2e1420" stroke="#fb7185" strokeWidth="2.4" />
              <polygon points="-32,-8 -32,-46 14,-64 14,-26" fill="#1a0c13" stroke="#fb7185" strokeWidth="2.4" />
              <line x1="-24" y1="-32" x2="-8" y2="-39" stroke="#fb7185" strokeWidth="3" strokeLinecap="round" />
            </g>

            <g transform="translate(205 174)">
              <ellipse cx="0" cy="34" rx="44" ry="16" fill="#04080e" fillOpacity="0.5" />
              <polygon points="-32,-14 0,2 0,40 -32,24" fill="#123036" stroke="#14b8a6" strokeWidth="2.4" />
              <polygon points="0,2 32,-14 32,24 0,40" fill="#0c2024" stroke="#14b8a6" strokeWidth="2.4" />
              <polygon points="-32,-14 0,-30 32,-14 0,2" fill="#19454b" stroke="#14b8a6" strokeWidth="2.4" />
              <polyline points="-32,-14 0,2 32,-14" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.6" />
              <circle cx="-18" cy="2" r="3" fill="#10b981" />
              <circle cx="-18" cy="14" r="3" fill="#2dd4bf" />
            </g>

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

            <g transform="translate(328 268)">
              <ellipse cx="0" cy="28" rx="42" ry="15" fill="#04080e" fillOpacity="0.45" />
              <polygon points="-28,-8 0,6 0,34 -28,20" fill="#102c22" stroke="#10b981" strokeWidth="2.4" />
              <polygon points="0,6 28,-8 28,20 0,34" fill="#0b2019" stroke="#10b981" strokeWidth="2.4" />
              <polygon points="-28,-8 0,-22 28,-8 0,6" fill="#153c2e" stroke="#10b981" strokeWidth="2.4" />
              <path d="M-8 10 L-2 16 L10 2" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>

          {[
            { left: "24px", top: "126px", width: "128px", border: "#fb7185", text: "PAYLOAD RCE" },
            { left: "136px", top: "44px", width: "130px", border: "#fbbf24", text: "169.254.169.254" },
          ].map((pill) => (
            <div
              key={pill.text}
              style={{
                position: "absolute",
                left: pill.left,
                top: pill.top,
                width: pill.width,
                display: "flex",
                justifyContent: "center",
                padding: "5px 10px",
                borderRadius: "999px",
                backgroundColor: "#132132",
                border: `1.5px solid ${pill.border}`,
                color: "#f8fafc",
                fontSize: "11px",
                fontWeight: 800,
              }}
            >
              {pill.text}
            </div>
          ))}

          {[
            { left: "32px", top: "316px", text: "Penyerang" },
            { left: "155px", top: "226px", text: "Portal Web" },
            { left: "278px", top: "114px", text: "Cloud / Shell" },
            { left: "278px", top: "316px", text: "WAF & SIEM" },
          ].map((node) => (
            <div
              key={node.text}
              style={{
                position: "absolute",
                left: node.left,
                top: node.top,
                width: "100px",
                display: "flex",
                justifyContent: "center",
                color: "#f8fafc",
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              {node.text}
            </div>
          ))}
        </div>
      </div>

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
  );
}
