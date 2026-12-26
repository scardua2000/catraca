import { NextRequest } from "next/server";
import { createEvent, parseEventForm } from "../../../../lib/events";
import { redirectTo } from "../../../../lib/http";
import { organizerForPost } from "../../../../lib/organizer";

export async function POST(request: NextRequest) {
  const auth = await organizerForPost(request);
  if ("response" in auth) return auth.response;
  let data: FormData;
  try { data = await request.formData(); } catch { return redirectTo(request, "/organizador?erro=invalido"); }
  const parsed = parseEventForm(data);
  if (!parsed.ok) return redirectTo(request, `/organizador?erro=${parsed.errors.join(",")}`);
  const id = await createEvent(auth.account.id, parsed.value);
  return redirectTo(request, `/organizador/eventos/${id}?criado=1`);
}
