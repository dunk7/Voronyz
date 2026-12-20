import { NextRequest, NextResponse } from "next/server";
import {
  REVIEW_STATUSES,
  deleteReview,
  isReviewStatus,
  updateReviewStatus,
  type ReviewStatus,
} from "@/lib/reviews";
import { ensureReviewTable } from "@/lib/ensureReviewTable";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin is not configured on the server." },
      { status: 503 },
    );
  }

  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  try {
    await ensureReviewTable();
  } catch (schemaErr) {
    console.error("Review schema ensure failed:", schemaErr);
    return NextResponse.json(
      { error: "Review database is not ready yet." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing review id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const status =
    body &&
    typeof body === "object" &&
    "status" in body &&
    typeof (body as { status: unknown }).status === "string"
      ? ((body as { status: string }).status as ReviewStatus)
      : null;

  if (!status || !isReviewStatus(status) || !REVIEW_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Status must be pending, approved, or rejected." },
      { status: 400 },
    );
  }

  const updated = await updateReviewStatus(id, status);
  if (!updated) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  return NextResponse.json({ review: updated });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin is not configured on the server." },
      { status: 503 },
    );
  }

  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing review id." }, { status: 400 });
  }

  try {
    await ensureReviewTable();
  } catch (schemaErr) {
    console.error("Review schema ensure failed:", schemaErr);
    return NextResponse.json(
      { error: "Review database is not ready yet." },
      { status: 503 },
    );
  }

  const deleted = await deleteReview(id);
  if (!deleted) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id });
}
