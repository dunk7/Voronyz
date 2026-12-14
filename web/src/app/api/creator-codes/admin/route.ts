import { NextRequest, NextResponse } from "next/server";
import {
  createCreatorCode,
  listCreatorCodes,
  setCreatorCodeDepositRefunded,
} from "@/lib/creatorCodes";
import {
  isOrdersAdminAuthenticated,
  isOrdersAdminConfigured,
  unauthorizedOrdersResponse,
} from "@/lib/ordersAdmin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Orders admin is not configured on the server." },
      { status: 503 }
    );
  }
  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  try {
    const codes = await listCreatorCodes();
    return NextResponse.json({ codes });
  } catch (err) {
    console.error("Failed to list creator codes:", err);
    return NextResponse.json(
      { error: "Could not load creator codes." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Orders admin is not configured on the server." },
      { status: 503 }
    );
  }
  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  let body: { creatorName?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const creatorName =
    typeof body.creatorName === "string" ? body.creatorName.trim() : "";
  if (!creatorName) {
    return NextResponse.json(
      { error: "Creator name / handle is required." },
      { status: 400 }
    );
  }
  const note =
    typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;

  try {
    const code = await createCreatorCode({ creatorName, note });
    return NextResponse.json({ code }, { status: 201 });
  } catch (err) {
    console.error("Failed to create creator code:", err);
    const message = err instanceof Error ? err.message : "Could not create code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isOrdersAdminConfigured()) {
    return NextResponse.json(
      { error: "Orders admin is not configured on the server." },
      { status: 503 }
    );
  }
  if (!isOrdersAdminAuthenticated(request)) {
    return unauthorizedOrdersResponse();
  }

  let body: { id?: unknown; depositRefunded?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ error: "Code id is required." }, { status: 400 });
  }
  if (typeof body.depositRefunded !== "boolean") {
    return NextResponse.json(
      { error: "depositRefunded must be a boolean." },
      { status: 400 }
    );
  }

  try {
    const code = await setCreatorCodeDepositRefunded(id, body.depositRefunded);
    if (!code) {
      return NextResponse.json({ error: "Creator code not found." }, { status: 404 });
    }
    return NextResponse.json({ code });
  } catch (err) {
    console.error("Failed to update creator code:", err);
    return NextResponse.json(
      { error: "Could not update creator code." },
      { status: 500 }
    );
  }
}
