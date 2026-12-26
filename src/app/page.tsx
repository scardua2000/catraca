import Link from "next/link";
import { formatCents, formatUtc, listPublishedEvents } from "../lib/events";

export const dynamic = "force-dynamic";

export default async function Home() {
  const events = await listPublishedEvents();
  return (
    <main>
      <h1>Catraca</h1>
      <nav><Link href="/cadastro">Criar conta</Link> | <Link href="/entrar">Entrar</Link> | <Link href="/conta">Minha conta</Link> | <Link href="/organizador">Área do organizador</Link></nav>
      <h2>Eventos</h2>
      {events.length === 0 ? <p>Nenhum evento disponível no momento.</p> : (
        <ul>
          {events.map((event) => (
            <li key={event.id}>
              <strong>{event.name}</strong> — {formatUtc(event.startsAt)} — {event.location} — {formatCents(event.priceCents)} — {event.availableSeats > 0 ? `${event.availableSeats} vagas` : "Ingressos esgotados"}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
