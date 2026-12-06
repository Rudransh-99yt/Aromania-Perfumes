import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isOtpLocked, resetOtpAttempts } from "@/lib/otpStore";

const OTP_SIGNING_SECRET =
  process.env.RAZORPAY_KEY_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "aromania_demo_otp_secret";

function signOtpToken(mobile: string, otp: string, exp: number): string {
  const data = `${mobile}:${otp}:${exp}`;
  const hmac = crypto
    .createHmac("sha256", OTP_SIGNING_SECRET)
    .update(data)
    .digest("hex");
  return Buffer.from(JSON.stringify({ mobile, exp, hmac })).toString(
    "base64url"
  );
}

export async function POST(request: Request) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (!rawJson || typeof rawJson !== "object" || Array.isArray(rawJson)) {
    return NextResponse.json(
      { error: "Invalid OTP request payload." },
      { status: 400 }
    );
  }

  const body = rawJson as { mobile?: unknown; email?: unknown };
  const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit Indian mobile number." },
      { status: 400 }
    );
  }

  if (isOtpLocked(mobile)) {
    return NextResponse.json(
      {
        error:
          "Too many incorrect OTP attempts. Please try again after 10 minutes.",
      },
      { status: 429 }
    );
  }

  resetOtpAttempts(mobile);

  const resendApiKey = process.env.RESEND_API_KEY;
  const exp = Date.now() + 10 * 60 * 1000;

  if (resendApiKey && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const code = String(crypto.randomInt(1000, 10000));
    const token = signOtpToken(mobile, code, exp);

    try {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "AROMANIA Concierge <onboarding@resend.dev>",
          to: [email],
          subject: "Your AROMANIA COD Verification Code",
          html: `<div style="background:#070708;color:#F7F3EB;padding:32px;font-family:sans-serif;"><h2 style="color:#D4AF37;">AROMANIA — Essence of Elegance</h2><p>Use the 4-digit verification code below to confirm your Cash on Delivery order:</p><p style="font-size:28px;letter-spacing:6px;color:#F3E2B3;font-weight:600;">${code}</p><p style="color:#9E968A;font-size:12px;">Valid for 10 minutes.</p></div>`,
        }),
      });

      if (resendRes.ok) {
        return NextResponse.json({
          ok: true,
          demoMode: false,
          token,
          message: `4-digit verification code sent to ${email}.`,
        });
      }
    } catch {
      // Fall back safely to Demo Mode if Resend network fails
    }
  }

  const demoToken = signOtpToken(mobile, "1234", exp);
  return NextResponse.json({
    ok: true,
    demoMode: true,
    token: demoToken,
    message: "Demo Mode: enter verification code 1234.",
  });
}
