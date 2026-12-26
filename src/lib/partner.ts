import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

export function partnerAuthorized(request: NextRequest) {
  const expected = process.env.PARTNER_API_KEY;
  const provided = request.headers.get("x-api-key");
  if (!expected || !provided) return false;
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}
