import Link from "next/link";
import { notFound } from "next/navigation";
import { currentIdentity } from "../../lib/auth";
import { formatCents, formatUtc, listOwnedEvents, statusLabels } from "../../lib/events";
import { ErrorList, EventFields } from "./event-form";

export const dynamic = "force-dynamic";

export default async function Organizador({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const account = await currentIdentity();
  if (!account || account.role !== "organizer") notFound();
  const { erro } = await searchParams;
  const events = await listOwnedEvents(account.id);
  return (
    <main>
      <h1>Área do organizador</h1>
      <p>Olá, {account.name}.</p>
      <h2>Meus eventos</h2>
      {events.length === 0 ? <p>Você ainda não criou eventos.</p> : (
        <ul>
          {events.map((event) => (
            <li key={event.id}>
              <Link href={`/organizador/eventos/${event.id}`}>{event.name}</Link> — {statusLabels[event.status]} — {formatUtc(event.startsAt)} — {event.location} — {formatCents(event.priceCents)} — lotação {event.capacity}
            </li>
          ))}
        </ul>
      )}
      <h2>Novo evento</h2>
      <ErrorList codes={erro} />
      <form method="post" action="/api/organizador/eventos">
        <EventFields />
        <button type="submit">Criar rascunho</button>
      </form>
      <form method="post" action="/api/auth/sair"><button type="submit">Sair</button></form>
    </main>
  );
}
