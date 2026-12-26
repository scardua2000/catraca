import { NextRequest, NextResponse } from "next/server";
import { currentIdentity, type Identity } from "./auth";
import { sameOrigin } from "./http";

export async function organizerForPost(request: NextRequest): Promise<{ account: Identity } | { response: NextResponse }> {
  if (!sameOrigin(request)) return { response: new NextResponse("Origem inválida", { status: 403 }) };
  const account = await currentIdentity();
  if (!account || account.role !== "organizer") return { response: new NextResponse("Não encontrado", { status: 404 }) };
  return { account };
}
