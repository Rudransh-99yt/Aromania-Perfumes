import { NextRequest, NextResponse } from "next/server";
import {
  classifyMetroCity,
  getOfflinePincodeFallback,
  isValidIndianPin,
  PincodeLookupResult,
} from "@/lib/pincodeFallback";

// TODO: Plug in Shiprocket Serviceability API token for exact courier ETAs and live COD limits.

interface IndiaPostResponseItem {
  Status: string;
  PostOffice?: Array<{
    Name?: string;
    District?: string;
    Division?: string;
    State?: string;
  }> | null;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ pin: string }> }
) {
  const { pin: rawPin } = await context.params;
  const pin = (rawPin ?? "").trim();

  if (!isValidIndianPin(pin)) {
    return NextResponse.json(
      { error: "Please enter a valid 6-digit Indian PIN code." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `https://api.postalpincode.in/pincode/${pin}`,
      {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );

    if (response.ok) {
      const payload = (await response.json()) as IndiaPostResponseItem[];
      const first = Array.isArray(payload) ? payload[0] : undefined;
      const office = first?.PostOffice?.[0];

      if (first?.Status === "Success" && office) {
        const city =
          (office.District || office.Division || office.Name || "India").trim();
        const state = (office.State || "India").trim();
        const isMetro = classifyMetroCity(city, pin);

        const result: PincodeLookupResult = {
          pin,
          city,
          state,
          isMetro,
          eta: isMetro ? "2–4 business days" : "4–6 business days",
          codAvailable: true,
          source: "indiapost",
        };
        return NextResponse.json(result);
      }
    }
  } catch {
    // Gracefully fall back to reliable local Indian PIN directory when offline or timed out
  }

  const fallback = getOfflinePincodeFallback(pin);
  return NextResponse.json(fallback);
}
