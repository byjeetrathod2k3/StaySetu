import { NextResponse } from "next/server";
import { getAdConfig } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const adConfig = await getAdConfig();
  const pubId = adConfig.publisherId?.trim();

  if (!pubId || !/^(ca-)?pub-\d{16}$/.test(pubId)) {
    return new NextResponse(
      "# StaySetu ads.txt — AdSense publisher ID not yet configured.\n",
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      }
    );
  }

  const normalizedPub = pubId.startsWith("ca-") ? pubId.slice(3) : pubId;
  return new NextResponse(
    `google.com, ${normalizedPub}, DIRECT, f08c47fec0942fa0\n`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
