import Link from "next/link";
import { notFound } from "next/navigation";
import { currentIdentity } from "../../../../lib/auth";
import { checkinMessages, eventPanel } from "../../../../lib/checkin";
import { formatCents, formatUtc, getOwnedEvent, statusLabels } from "../../../../lib/events";
import { ErrorList, EventFields } from "../../event-form";

export const dynamic = "force-dynamic";

export default async function Evento({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ erro?: string; criado?: string; salvo?: string; publicado?: string; cancelado?: string; checkin?: string }> }) {
  const account = await currentIdentity();
  if (!account || account.role !== "organizer") notFound();
  const { eventId } = await params;
  const event = await getOwnedEvent(account.id, eventId);
  if (!event) notFound();
  const { erro, criado, salvo, publicado, cancelado, checkin } = await searchParams;
  const panel = await eventPanel(account.id, eventId);
  if (!panel) notFound();
  const checkinMessage = checkin && Object.hasOwn(checkinMessages, checkin) ? checkinMessages[checkin as keyof typeof checkinMessages] : null;
  return (
    <main>
      <h1>Gestão do evento: {event.name}</h1>
      {criado && <p>Evento criado como rascunho.</p>}
      {salvo && <p>Evento atualizado.</p>}
      {publicado && <p>Evento publicado.</p>}
      {cancelado && <p>Evento cancelado: ingressos confirmados estornados e pendentes cancelados.</p>}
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
      <h2>Check-in</h2>
      {checkinMessage && <p role="status" data-testid="checkin-result">{checkinMessage}</p>}
      <form method="post" action={`/api/organizador/eventos/${event.id}/checkin`}>
        <label>Código do ingresso <input name="code" required maxLength={64} autoComplete="off" /></label>
        <button type="submit">Registrar entrada</button>
      </form>
      <h2>Painel</h2>
      <table data-testid="panel">
        <tbody>
          <tr><th>Confirmados</th><td>{String(panel.confirmed)}</td></tr>
          <tr><th>Pendentes</th><td>{String(panel.pending)}</td></tr>
          <tr><th>Check-ins</th><td>{String(panel.checkedIn)}</td></tr>
          <tr><th>Vagas disponíveis</th><td>{String(panel.availableSeats)}</td></tr>
          <tr><th>Receita</th><td>{formatCents(panel.revenueCents)}</td></tr>
          <tr><th>Estornados</th><td>{String(panel.refunded)}</td></tr>
        </tbody>
      </table>
      {event.status === "published" && (
        <form method="post" action={`/api/organizador/eventos/${event.id}/cancelar`}>
          <p>O cancelamento é irreversível.</p>
          <button type="submit">Cancelar evento</button>
        </form>
      )}
      <p><Link href="/organizador">Voltar</Link></p>
    </main>
  );
}
