import Link from "next/link";

export default async function Cadastro({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <main>
      <h1>Criar conta de participante</h1>
      {erro === "duplicado" && <p role="alert">Este e-mail já está cadastrado.</p>}
      {erro === "invalido" && <p role="alert">Informe nome, e-mail válido e senha com 8 a 256 caracteres.</p>}
      <form method="post" action="/api/auth/cadastro">
        <label>Nome <input name="name" required maxLength={120} autoComplete="name" /></label><br />
        <label>E-mail <input name="email" type="email" required maxLength={254} autoComplete="email" /></label><br />
        <label>Senha <input name="password" type="password" required minLength={8} maxLength={256} autoComplete="new-password" /></label><br />
        <button type="submit">Cadastrar</button>
      </form>
      <Link href="/entrar">Já tenho conta</Link>
    </main>
  );
}
