import { NextRequest, NextResponse } from "next/server";
import { getConfiguredBlobStore } from "@/lib/netlifyBlobStore";
import {
  OCEAN_CLEANUP_BLOB_KEY,
  OCEAN_CLEANUP_BLOB_STORE,
  OceanCleanupEntry,
  parseDonationAmount,
  poundsFromDonationUsd,
  rankOceanCleanupEntries,
  sanitizeLeaderboardName,
} from "@/lib/oceanCleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readEntries(): Promise<OceanCleanupEntry[]> {
  try {
    const store = getConfiguredBlobStore(OCEAN_CLEANUP_BLOB_STORE);
    const raw = await store.get(OCEAN_CLEANUP_BLOB_KEY, { type: "json" });
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (entry): entry is OceanCleanupEntry =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof (entry as OceanCleanupEntry).id === "string" &&
        typeof (entry as OceanCleanupEntry).name === "string" &&
        typeof (entry as OceanCleanupEntry).amountUsd === "number" &&
        typeof (entry as OceanCleanupEntry).pounds === "number" &&
        typeof (entry as OceanCleanupEntry).createdAt === "string",
    );
  } catch (error) {
    console.error("ocean-cleanup read failed:", error);
    return [];
  }
}

async function writeEntries(entries: OceanCleanupEntry[]): Promise<void> {
  const store = getConfiguredBlobStore(OCEAN_CLEANUP_BLOB_STORE);
  await store.setJSON(OCEAN_CLEANUP_BLOB_KEY, entries);
}

export async function GET() {
  const entries = rankOceanCleanupEntries(await readEntries());
  return NextResponse.json({
    entries,
    totalPounds: entries.reduce((sum, entry) => sum + entry.pounds, 0),
  });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const payload = (body ?? {}) as Record<string, unknown>;
  const name = sanitizeLeaderboardName(String(payload.name ?? ""));
  const amountUsd = parseDonationAmount(payload.amountUsd ?? payload.amount);

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Enter a name or handle (at least 2 characters)." },
      { status: 400 },
    );
  }
  if (amountUsd == null || amountUsd < 1 || amountUsd > 100000) {
    return NextResponse.json(
      { error: "Enter a donation amount between $1 and $100,000." },
      { status: 400 },
    );
  }

  const entry: OceanCleanupEntry = {
    id: `oc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    amountUsd,
    pounds: poundsFromDonationUsd(amountUsd),
    createdAt: new Date().toISOString(),
  };

  try {
    const existing = await readEntries();
    const next = rankOceanCleanupEntries([entry, ...existing]).slice(0, 250);
    await writeEntries(next);
    return NextResponse.json({ ok: true, entry, entries: next });
  } catch (error) {
    console.error("ocean-cleanup write failed:", error);
    return NextResponse.json(
      {
        error:
          "Could not save your leaderboard entry right now. Your donation on The Ocean Cleanup site is unaffected.",
      },
      { status: 503 },
    );
  }
}
