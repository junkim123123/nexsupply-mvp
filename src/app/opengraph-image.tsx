import { ImageResponse } from "next/og";

export const alt = "NexSupply free landed cost snapshot";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 60,
          background: "linear-gradient(to bottom, #2563EB, #1E40AF)",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          padding: "40px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: "20px",
          }}
        >
          <div
            style={{
              fontSize: 80,
              fontWeight: "bold",
              marginBottom: "20px",
            }}
          >
            NexSupply
          </div>
          <div
            style={{
              fontSize: 40,
              maxWidth: "900px",
              lineHeight: "1.2",
            }}
          >
            Free US Import Duty & Landed Cost Calculator
          </div>
          <div
            style={{
              fontSize: 32,
              opacity: 0.9,
              marginTop: "20px",
            }}
          >
            Calculate tariffs, Section 301 duties, and shipping costs instantly
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

