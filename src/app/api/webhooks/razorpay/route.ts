import crypto from "node:crypto";
import { NextResponse } from "next/server";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        method?: string;
      };
    };
  };
}

// Tracks processed x-razorpay-event-id values to enforce webhook idempotency
const processedWebhookEvents = new Map<string, number>();

function pruneWebhookEvents() {
  const now = Date.now();
  for (const [id, exp] of processedWebhookEvents.entries()) {
    if (exp <= now) processedWebhookEvents.delete(id);
  }
}

export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      {
        error:
          "RAZORPAY_WEBHOOK_SECRET is not configured on this environment.",
      },
      { status: 503 }
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing x-razorpay-signature header." },
      { status: 401 }
    );
  }

  // Read exact raw body text before any JSON parsing
  const rawBody = await request.text();
  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const sigBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expectedSignature, "utf8");

  if (
    sigBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature." },
      { status: 401 }
    );
  }

  // Check x-razorpay-event-id idempotency so duplicate deliveries do not double-process
  const eventId = request.headers.get("x-razorpay-event-id")?.trim();
  if (eventId) {
    pruneWebhookEvents();
    const existing = processedWebhookEvents.get(eventId);
    if (existing && existing > Date.now()) {
      return NextResponse.json({
        verified: true,
        duplicate: true,
        handled: false,
        eventId,
      });
    }
    processedWebhookEvents.set(eventId, Date.now() + 24 * 60 * 60 * 1000);
  }

  let eventPayload: RazorpayWebhookPayload;
  try {
    eventPayload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON webhook body." },
      { status: 400 }
    );
  }

  const eventName = eventPayload.event ?? "unknown";
  const paymentEntity = eventPayload.payload?.payment?.entity;

  if (eventName === "payment.captured" || eventName === "order.paid") {
    // TODO: Update order status to PAID in Supabase using paymentEntity.order_id and paymentEntity.id
    return NextResponse.json({
      verified: true,
      duplicate: false,
      handled: true,
      event: eventName,
      eventId: eventId ?? null,
      paymentId: paymentEntity?.id ?? null,
      orderId: paymentEntity?.order_id ?? null,
    });
  }

  return NextResponse.json({
    verified: true,
    duplicate: false,
    handled: false,
    event: eventName,
    eventId: eventId ?? null,
  });
}
