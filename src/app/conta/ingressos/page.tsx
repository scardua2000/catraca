import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentIdentity } from "../../../lib/auth";
import { formatUtc } from "../../../lib/events";
import { listParticipantTickets, ticketStatusLabels } from "../../../lib/tickets";

export const dynamic = "force-dynamic";

export default async function MeusIngressos({ searchParams }: { searchParams: Promise<{ comprado?: string }> }) {
  const account = await currentIdentity();
  if (!account) redirect("/entrar");
  if (account.role !== "participant") notFound();
  const { comprado } = await searchParams;
  const tickets = await listParticipantTickets(account.id);
  return (
    <main>
      <h1>Meus ingressos</h1>
      {comprado && <p>Compra registrada. O ingresso fica pendente até a resposta do gateway; recarregue para atualizar.</p>}
      {tickets.length === 0 ? <p>Você ainda não comprou ingressos.</p> : (
        <ul>
          {tickets.map((ticket) => (
            <li key={ticket.id}>{ticket.eventName} — {formatUtc(ticket.eventStartsAt)} — Status: {ticketStatusLabels[ticket.status]} — Código: <strong>{ticket.code}</strong></li>
          ))}
        </ul>
      )}
      <p><Link href="/">Vitrine</Link> | <Link href="/conta">Minha conta</Link></p>
    </main>
  );
}
