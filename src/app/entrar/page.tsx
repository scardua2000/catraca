import Link from "next/link";

export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string; cadastro?: string; saiu?: string }> }) {
  const { erro, cadastro, saiu } = await searchParams;
  return (
    <main>
      <h1>Entrar</h1>
      {erro && <p role="alert">E-mail ou senha inválidos.</p>}
      {cadastro && <p>Conta criada. Entre para continuar.</p>}
      {saiu && <p>Você saiu da conta.</p>}
      <form method="post" action="/api/auth/entrar">
        <label>E-mail <input name="email" type="email" required autoComplete="email" /></label><br />
        <label>Senha <input name="password" type="password" required autoComplete="current-password" /></label><br />
        <button type="submit">Entrar</button>
      </form>
      <Link href="/cadastro">Criar conta</Link>
    </main>
  );
}
