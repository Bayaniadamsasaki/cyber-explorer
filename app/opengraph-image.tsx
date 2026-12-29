import { ImageResponse } from "next/og";
import { OgLeftColumn } from "@/components/og/OgLeftColumn";
import { OgTopologyCard } from "@/components/og/OgTopologyCard";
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
        <OgLeftColumn
          scenarioCount={scenarioCount}
          criticalCount={criticalCount}
          highCount={highCount}
        />
        <OgTopologyCard />
      </div>
    ),
    { ...size }
  );
}
