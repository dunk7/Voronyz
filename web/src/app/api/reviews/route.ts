import { NextResponse } from "next/server";
import {
  getApprovedReviewStatsSafe,
  googlePlaceId,
  googleReviewsUrl,
  listApprovedReviews,
} from "@/lib/reviews";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [reviews, stats] = await Promise.all([
    listApprovedReviews(50),
    getApprovedReviewStatsSafe(),
  ]);

  return NextResponse.json({
    reviews,
    stats: stats ?? { count: 0, average: null },
    googleReviewsUrl: googleReviewsUrl(),
    googlePlaceId: googlePlaceId(),
  });
}
