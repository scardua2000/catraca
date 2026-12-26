import Link from "next/link";
import { currentIdentity } from "../lib/auth";
import { formatCents, formatUtc, listPublishedEvents } from "../lib/events";

export const dynamic = "force-dynamic";

const purchaseErrors: Record<string, string> = {
  cartao: "Cartão inválido: informe exatamente 16 dígitos.",
  esgotado: "Ingressos esgotados.",
  indisponivel: "Evento indisponível para compra.",
};

export default async function Home({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const [events, account] = await Promise.all([listPublishedEvents(), currentIdentity()]);
  return (
    <main>
      <h1>Catraca</h1>
      <nav><Link href="/cadastro">Criar conta</Link> | <Link href="/entrar">Entrar</Link> | <Link href="/conta">Minha conta</Link> | <Link href="/conta/ingressos">Meus ingressos</Link> | <Link href="/organizador">Área do organizador</Link></nav>
      <h2>Eventos</h2>
      {erro && Object.hasOwn(purchaseErrors, erro) && <p role="alert">{purchaseErrors[erro]}</p>}
      {events.length === 0 ? <p>Nenhum evento disponível no momento.</p> : (
        <ul>
          {events.map((event) => (
            <li key={event.id}>
              <strong>{event.name}</strong> — {formatUtc(event.startsAt)} — {event.location} — {formatCents(event.priceCents)} — {event.availableSeats > 0 ? `${event.availableSeats} vagas` : "Ingressos esgotados"}
              {event.availableSeats > 0 && account?.role === "participant" && (
                <form method="post" action="/api/compras">
                  <input type="hidden" name="eventId" value={event.id} />
                  <label>Cartão (16 dígitos) <input name="cardNumber" inputMode="numeric" autoComplete="off" required /></label>
                  <button type="submit">Comprar</button>
                </form>
              )}
              {event.availableSeats > 0 && !account && <span> — <Link href="/entrar">Entre para comprar</Link></span>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
