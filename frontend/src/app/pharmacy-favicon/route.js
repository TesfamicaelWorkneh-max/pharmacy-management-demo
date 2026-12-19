
import { connection } from "next/server";

export async function GET() {
  await connection();

  try {
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

    const response = await fetch(
      `${apiUrl}/api/public/website-assets`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return new Response("Unable to load pharmacy logo", {
        status: 404,
      });
    }

    const result = await response.json();
    const assets = result?.data?.assets || [];

    const logo = assets.find((asset) => asset.key === "LOGO");

    if (!logo?.url) {
      return new Response("Pharmacy logo not found", {
        status: 404,
      });
    }

    const imageResponse = await fetch(logo.url, {
      cache: "no-store",
    });

    if (!imageResponse.ok) {
      return new Response("Unable to load pharmacy logo", {
        status: 404,
      });
    }

    const imageBuffer = await imageResponse.arrayBuffer();

    return new Response(imageBuffer, {
      headers: {
        "Content-Type":
          imageResponse.headers.get("content-type") ||
          logo.mimeType ||
          "image/png",
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Pharmacy favicon error:", error);

    return new Response("Unable to load pharmacy logo", {
      status: 500,
    });
  }
}
