import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  isOtpLocked,
  recordOtpFailure,
  resetOtpAttempts,
} from "@/lib/otpStore";

const OTP_SIGNING_SECRET =
  process.env.RAZORPAY_KEY_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "aromania_demo_otp_secret";

function verifyOtpToken(token: string, mobile: string, otp: string): boolean {
  try {
    const decoded = JSON.parse(
      Buffer.from(token, "base64url").toString("utf8")
    ) as { mobile?: string; exp?: number; hmac?: string };

    if (
      decoded.mobile !== mobile ||
      typeof decoded.exp !== "number" ||
      Date.now() > decoded.exp ||
      typeof decoded.hmac !== "string"
    ) {
      return false;
    }

    const expected = crypto
      .createHmac("sha256", OTP_SIGNING_SECRET)
      .update(`${mobile}:${otp}:${decoded.exp}`)
      .digest("hex");

    const actualBuf = Buffer.from(decoded.hmac, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    return (
      actualBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(actualBuf, expectedBuf)
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: { mobile?: string; otp?: string; token?: string };
  try {
    body = (await request.json()) as {
      mobile?: string;
      otp?: string;
      token?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const mobile = (body.mobile ?? "").trim();
  const otp = (body.otp ?? "").trim();
  const token = (body.token ?? "").trim();

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return NextResponse.json(
      { error: "Invalid mobile number." },
      { status: 400 }
    );
  }

  if (isOtpLocked(mobile)) {
    return NextResponse.json(
      {
        error:
          "Too many incorrect OTP attempts. Please request a new verification code.",
      },
      { status: 429 }
    );
  }

  if (!/^\d{4}$/.test(otp)) {
    recordOtpFailure(mobile);
    return NextResponse.json(
      { error: "Enter the 4-digit numeric OTP." },
      { status: 400 }
    );
  }

  const isLiveResend = Boolean(process.env.RESEND_API_KEY);
  const validByToken = token ? verifyOtpToken(token, mobile, otp) : false;
  const validDemoFallback = !isLiveResend && otp === "1234";

  if (!validByToken && !validDemoFallback) {
    const remaining = recordOtpFailure(mobile);
    return NextResponse.json(
      {
        error: isLiveResend
          ? `Incorrect or expired OTP. ${remaining} attempt(s) remaining.`
          : `Incorrect OTP. In Demo Mode, enter 1234 (${remaining} attempt(s) remaining).`,
      },
      { status: 400 }
    );
  }

  resetOtpAttempts(mobile);
  return NextResponse.json({
    verified: true,
    demoMode: !isLiveResend,
  });
}
