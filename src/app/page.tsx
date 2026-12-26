import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Catraca</h1>
      <nav><Link href="/cadastro">Criar conta</Link> | <Link href="/entrar">Entrar</Link> | <Link href="/conta">Minha conta</Link> | <Link href="/organizador">Área do organizador</Link></nav>
    </main>
  );
}
