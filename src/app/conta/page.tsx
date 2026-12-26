import { redirect } from "next/navigation";
import { currentIdentity } from "../../lib/auth";

export default async function Conta() {
  const account = await currentIdentity();
  if (!account) redirect("/entrar");
  return (
    <main>
      <h1>Minha conta</h1>
      <p>Olá, {account.name}.</p>
      {account.role === "participant" && <p><a href="/conta/ingressos">Meus ingressos</a></p>}
      <form method="post" action="/api/auth/sair"><button type="submit">Sair</button></form>
    </main>
  );
}
