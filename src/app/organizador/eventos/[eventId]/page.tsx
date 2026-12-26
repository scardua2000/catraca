import Link from "next/link";
import { notFound } from "next/navigation";
import { currentIdentity } from "../../../../lib/auth";
import { formatCents, formatUtc, getOwnedEvent, statusLabels } from "../../../../lib/events";
import { ErrorList, EventFields } from "../../event-form";

export const dynamic = "force-dynamic";

export default async function Evento({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ erro?: string; criado?: string; salvo?: string; publicado?: string }> }) {
  const account = await currentIdentity();
  if (!account || account.role !== "organizer") notFound();
  const { eventId } = await params;
  const event = await getOwnedEvent(account.id, eventId);
  if (!event) notFound();
  const { erro, criado, salvo, publicado } = await searchParams;
  return (
    <main>
      <h1>Gestão do evento: {event.name}</h1>
      {criado && <p>Evento criado como rascunho.</p>}
      {salvo && <p>Evento atualizado.</p>}
      {publicado && <p>Evento publicado.</p>}
      <ErrorList codes={erro} />
      <p>Estado: {statusLabels[event.status]}</p>
      <p>Início: {formatUtc(event.startsAt)} | Local: {event.location} | Preço: {formatCents(event.priceCents)} | Lotação: {event.capacity} | Vagas ocupadas: {event.occupied}</p>
      {event.status === "cancelled" ? <p>Evento cancelado: edição e publicação não são permitidas.</p> : (
        <>
          <h2>Editar</h2>
          <form method="post" action={`/api/organizador/eventos/${event.id}/editar`}>
            <EventFields event={event} />
            <button type="submit">Salvar</button>
          </form>
        </>
      )}
      {event.status === "draft" && (
        <form method="post" action={`/api/organizador/eventos/${event.id}/publicar`}>
          <button type="submit">Publicar</button>
        </form>
      )}
      <p>Cancelamento, check-in e painel serão disponibilizados com F06 e F05.</p>
      <p><Link href="/organizador">Voltar</Link></p>
    </main>
  );
}
