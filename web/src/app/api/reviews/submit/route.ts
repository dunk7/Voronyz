import { NextRequest, NextResponse } from "next/server";
import {
  checkUploadSpam,
  getClientIp,
  hashClientIp,
  verifyTurnstileIfConfigured,
} from "@/lib/uploadAntiSpam";
import {
  checkReviewSubmitRateLimit,
  parseReviewSubmitInput,
  persistPendingReview,
} from "@/lib/reviews";
import { ensureReviewTable } from "@/lib/ensureReviewTable";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fakeSuccess() {
  return NextResponse.json({
    success: true,
    id: "received",
    message: "Thanks! Your review was received and will appear after we approve it.",
  });
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.DATABASE_URL?.trim()) {
      return NextResponse.json(
        { error: "Reviews are temporarily unavailable. Please try again later." },
        { status: 503 },
      );
    }

    try {
      await ensureReviewTable();
    } catch (schemaErr) {
      console.error("Review schema ensure failed:", schemaErr);
      return NextResponse.json(
        { error: "Reviews are not fully set up yet. Please try again shortly." },
        { status: 503 },
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
    }

    const clientIp = getClientIp(request);
    const ipHash = hashClientIp(clientIp);
    const spam = checkUploadSpam({
      honeypot: String(body.company ?? ""),
      formStartedAt: Number(body._formStartedAt),
      turnstileToken: String(body["cf-turnstile-response"] ?? ""),
    });
    if (!spam.ok) {
      if (spam.silentReject) return fakeSuccess();
      return NextResponse.json({ error: spam.message }, { status: 400 });
    }

    const turnstile = await verifyTurnstileIfConfigured(
      String(body["cf-turnstile-response"] ?? ""),
      clientIp,
    );
    if (!turnstile.ok) {
      if (turnstile.silentReject) return fakeSuccess();
      return NextResponse.json({ error: turnstile.message }, { status: 400 });
    }

    const parsed = parseReviewSubmitInput(body);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const rateLimit = await checkReviewSubmitRateLimit(ipHash);
    if (rateLimit) {
      return NextResponse.json({ error: rateLimit.error }, { status: rateLimit.status });
    }

    const row = await persistPendingReview({ ...parsed, ipHash });

    return NextResponse.json({
      success: true,
      id: row.id,
      message: "Submitted for review.",
    });
  } catch (err) {
    console.error("Customer review submission failed:", err);
    const message =
      err instanceof Error &&
      (err.message.includes("Review") || err.message.includes("does not exist"))
        ? "Reviews are not fully set up yet. Please try again shortly."
        : "Something went wrong saving your review. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
