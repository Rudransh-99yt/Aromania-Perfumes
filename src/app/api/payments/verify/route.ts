import crypto from "node:crypto";
import { NextResponse } from "next/server";

interface VerifyPaymentBody {
  serverOrderId?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  demoMode?: boolean;
}

export async function POST(request: Request) {
  let body: VerifyPaymentBody;
  try {
    body = (await request.json()) as VerifyPaymentBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON verification payload." },
      { status: 400 }
    );
  }

  const orderId = (body.serverOrderId || body.razorpay_order_id || "").trim();
  const paymentId = (body.razorpay_payment_id || "").trim();
  const signature = (body.razorpay_signature || "").trim();

  if (!orderId || !paymentId) {
    return NextResponse.json(
      { error: "Missing orderId or razorpay_payment_id." },
      { status: 400 }
    );
  }

  const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!razorpaySecret) {
    if (body.demoMode && orderId.startsWith("order_demo_")) {
      return NextResponse.json({
        verified: true,
        demoMode: true,
        orderId,
        paymentId,
      });
    }
    return NextResponse.json(
      { error: "RAZORPAY_KEY_SECRET is not configured on this server." },
      { status: 503 }
    );
  }

  if (!signature) {
    return NextResponse.json(
      { error: "Missing razorpay_signature." },
      { status: 401 }
    );
  }

  const expectedSignature = crypto
    .createHmac("sha256", razorpaySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");

  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return NextResponse.json(
      { error: "Payment signature verification failed." },
      { status: 401 }
    );
  }

  // TODO: Mark order status PAID in Supabase upon successful checkout callback verification.

  return NextResponse.json({
    verified: true,
    demoMode: false,
    orderId,
    paymentId,
  });
}
