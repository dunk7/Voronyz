import { NextRequest, NextResponse } from "next/server";
import {
  countRecentNewsletterSignups,
  hashNewsletterIp,
  normalizeNewsletterEmail,
  saveNewsletterSignup,
} from "@/lib/newsletterSignup";
import { getClientIp } from "@/lib/uploadAntiSpam";
import { notifyNewsletterSignup } from "@/lib/adminNotifyEmail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fakeSuccess(code: string) {
  return NextResponse.json({
    success: true,
    code,
    message: `You're on the list. Use ${code} for 10% off your first pair.`,
  });
}

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
    }

    // Honeypot — bots fill hidden "company" / "website"
    const honeypot = String(body.company ?? body.website ?? "").trim();
    if (honeypot) {
      return fakeSuccess("DROP10");
    }

    const email = normalizeNewsletterEmail(String(body.email ?? ""));
    if (!email) {
      return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
    }

    const source = String(body.source ?? "drop-alerts").trim().slice(0, 64);
    const clientIp = getClientIp(request);
    const ipHash = hashNewsletterIp(clientIp);

    if (!process.env.DATABASE_URL?.trim()) {
      notifyNewsletterSignup({ email, source, id: "email-only" });
      return fakeSuccess("DROP10");
    }

    if (ipHash) {
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recent = await countRecentNewsletterSignups(ipHash, hourAgo);
      if (recent >= 8) {
        return NextResponse.json(
          { error: "Too many signups from this network. Try again later." },
          { status: 429 },
        );
      }
    }

    const result = await saveNewsletterSignup({ email, source, ipHash });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    if (result.created) {
      notifyNewsletterSignup({ email, source, id: result.id });
    }

    return NextResponse.json({
      success: true,
      id: result.id,
      code: result.code,
      message: result.created
        ? `You're on the list. Use ${result.code} for 10% off your first pair.`
        : `You're already on the list. Use ${result.code} for 10% off your first pair.`,
    });
  } catch (err) {
    console.error("Newsletter signup failed:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
