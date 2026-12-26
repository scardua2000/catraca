import { notFound } from "next/navigation";
import { currentIdentity } from "../../lib/auth";

export default async function Organizador() {
  const account = await currentIdentity();
  if (!account || account.role !== "organizer") notFound();
  return (
    <main>
      <h1>Área do organizador</h1>
      <p>Olá, {account.name}.</p>
      <p>A gestão de eventos estará disponível na próxima etapa.</p>
      <form method="post" action="/api/auth/sair"><button type="submit">Sair</button></form>
    </main>
  );
}
