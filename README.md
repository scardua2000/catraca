# Catraca

Produto de ingressos para o desafio do MBA Full Cycle. Cadastro de participantes, acesso, gestão de eventos (criar, editar, publicar) e vitrine pública estão disponíveis; vendas, gateway, check-in, cancelamento e API ainda não estão implementados. A fonte autorizada é [`enunciado-especificacao.md`](enunciado-especificacao.md), uma especificação reescrita.

## Executar

Pré-requisitos: Git, Node.js LTS com npm, Docker em execução e Docker Compose v2; acesso à rede na primeira construção. Comandos iguais no Windows (cmd, terminal do VS Code ou PowerShell), Linux e macOS; WSL também é suportado. Não é necessário instalar dependências no host.

```sh
git clone https://github.com/scardua2000/catraca.git
cd catraca
npm run up
```

`up` constrói a aplicação, inicia PostgreSQL, aplica o schema e seed e inicia o Next.js. Acesse **http://localhost:3000**. É a única porta exposta ao host; PostgreSQL permanece na rede interna. De clone limpo a primeira construção baixa imagens e pacotes. O comando espera os serviços iniciarem; se a porta estiver em uso, libere-a e tente novamente.

```sh
npm run down
npm run gates
npm run seed
```

`down` para e remove containers e rede do projeto, liberando a porta 3000; preserva o volume PostgreSQL para o próximo `up`. `gates` constrói a imagem, inicia o banco e executa testes automatizados e TypeScript; se executado após `down`, deixa banco/init ativos, que podem ser encerrados com `down`. `seed` aplica novamente o schema inicial e a seed sem duplicar ou substituir contas existentes. Estes comandos usam Node para invocar Docker Compose, sem depender de shell específico.

## Seed e configuração local

| Conta | E-mail | Senha |
|---|---|---|
| Organizador A | `organizador.a@catraca.local` | `CatracaLocal123!` |
| Organizador B | `organizador.b@catraca.local` | `CatracaLocal123!` |
| Participante | `participante@catraca.local` | `CatracaLocal123!` |

Chave de parceiro de desenvolvimento: `catraca-local-partner-key`. São credenciais públicas e exclusivamente locais; não usar em produção. Use `/cadastro` para criar conta de participante e `/entrar` para acessar as contas; `/organizador` é restrita a organizadores, que criam, editam e publicam seus eventos em `/organizador/eventos/{id}`; a vitrine pública está na página inicial (`/`) e lista só eventos publicados. A API de parceiros ainda não existe. O padrão configura `GATEWAY_MODE=simulated`; nenhum gateway, cobrança ou chave real de pagamento foi implementado nesta rodada.

## Arquitetura e estado

Next.js/TypeScript em Node.js LTS e PostgreSQL em containers; Compose coordena bootstrap e persistência. `db/schema.sql` contém contas, eventos, ingressos com cinco estados e `checked_in` separado, e jobs persistentes sem dados de cartão. Para funcionalidades futuras, a decisão de lock transacional de capacidade e processamento assíncrono idempotente está no PRD; não estão implementados nem comprovados pela fundação. Um worker será criado ao implementar F03.

## Artefatos

- [PRD, grafo, waves e decisões](docs/prd.md)
- [Estado das features](docs/estado.md)
- [Instruções para agentes e comandos](AGENTS.md)
- Cada pasta contém `spec.md`, `plano.md` e `contrato.md`:
  - [F01 Contas e acesso](docs/features/F01-contas-acesso/)
  - [F02 Eventos e vitrine](docs/features/F02-eventos-vitrine/)
  - [F03 Compra e gateway](docs/features/F03-compra-gateway/)
  - [F04 API de parceiros](docs/features/F04-api-parceiros/)
  - [F05 Check-in e painel](docs/features/F05-checkin-painel/)
  - [F06 Cancelamento e estorno](docs/features/F06-cancelamento-estorno/)

Avaliações independentes e links de PRs paralelos serão registrados quando existirem; consulte o estado para integrações ainda pendentes.
