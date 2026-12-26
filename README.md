# Catraca

Venda local de ingressos para eventos pequenos: vitrine pública, compra com gateway simulado, check-in e painel por evento, API de parceiros e cancelamento com estorno. Projeto do desafio do MBA Full Cycle; a fonte autorizada é [`enunciado-especificacao.md`](enunciado-especificacao.md), uma especificação reescrita. O estágio real de cada feature e os relatórios de avaliação mais recentes estão em [`docs/estado.md`](docs/estado.md).

## Como rodar

Pré-requisitos: Git, Node.js LTS com npm, Docker em execução e Docker Compose v2; acesso à rede na primeira construção. Os comandos são iguais no Windows (cmd, PowerShell ou terminal do VS Code), Linux e macOS; WSL também é suportado. Não é necessário instalar dependências no host.

```sh
git clone https://github.com/scardua2000/catraca.git
cd catraca
npm run up
```

`up` constrói a aplicação, inicia o PostgreSQL, aplica o schema e a seed, inicia o worker do gateway e o Next.js, e espera os serviços ficarem saudáveis. Nenhum passo extra é necessário. Se a porta 3000 estiver em uso, libere-a e repita.

```sh
npm run gates   # constrói a imagem, executa testes automatizados e TypeScript
npm run down    # encerra containers e rede do projeto; libera a porta 3000; preserva o volume do banco
npm run seed    # reaplica schema e seed sem duplicar nem substituir contas
```

Se `gates` for executado com os serviços derrubados, deixa banco e init ativos; `npm run down` encerra tudo. Os comandos usam Node para invocar o Docker Compose e não dependem de shell específico.

## Endereços

| Variável | Endereço | Uso |
|---|---|---|
| `$WEB` | `http://localhost:3000` | vitrine (`/`), cadastro (`/cadastro`), entrada (`/entrar`), conta (`/conta`), Meus ingressos (`/conta/ingressos`), gestão do organizador (`/organizador` e `/organizador/eventos/{id}`) |
| `$API` | `http://localhost:3000` | API de parceiros em `/api/partner/...` |

É a única porta exposta no host; o PostgreSQL fica na rede interna do Compose.

API de parceiros (cabeçalho `X-Api-Key` obrigatório em todas as rotas; sem chave ou com chave inválida, `401 {"error":"unauthorized"}`):

| Rota | Resposta |
|---|---|
| `GET /api/partner/events` | `200` com os eventos publicados e não cancelados: `id`, `name`, `startsAt`, `priceCents`, `availableSeats` |
| `POST /api/partner/events/{eventId}/purchases` com JSON `buyerEmail` e `cardNumber` | `202` com `ticketId`, `code`, `status: "pending"`; erros nesta ordem: `422 invalid_request`, `404 event_not_available`, `409 sold_out` |
| `GET /api/partner/tickets/{ticketId}` | `200` com `ticketId`, `code`, `eventId`, `status`, `checkedIn`; `404 ticket_not_found` |

Gateway simulado, pelo final do cartão de 16 dígitos: `0001` aprova em 2,5 s, `0002` recusa em 2,5 s, `0003` aprova em 32 s, `0004` recusa em 32 s, qualquer outro final recusa em 2,5 s. O ingresso nasce `pending` e já ocupa vaga; recusa libera a vaga. Estados do ingresso: `pending`, `confirmed`, `declined`, `cancelled` (pendente no cancelamento do evento) e `refunded` (confirmado no cancelamento do evento); o check-in é o campo separado `checkedIn`.

## Credenciais

Credenciais públicas e exclusivamente locais; não usar em produção.

| Papel | E-mail | Senha |
|---|---|---|
| Organizador A | `organizador.a@catraca.local` | `CatracaLocal123!` |
| Organizador B | `organizador.b@catraca.local` | `CatracaLocal123!` |
| Participante | `participante@catraca.local` | `CatracaLocal123!` |

Chave de parceiro (`$KEY`): `catraca-local-partner-key`. Organizadores só existem via seed; participantes se cadastram em `/cadastro`. O modo padrão é `GATEWAY_MODE=simulated`: vende sem nenhuma chave de pagamento e nenhum gateway real é usado.

## Mapa dos artefatos

- [PRD: features, dependências, waves, critérios e fora de escopo](docs/prd.md)
- [Estado das features e caminho do relatório mais recente de cada uma](docs/estado.md)
- [AGENTS.md: comandos, regras e mapa para agentes](AGENTS.md); o aXet.code lê o `AGENTS.md` da raiz diretamente
- [Especificação reescrita](enunciado-especificacao.md)
- Cada pasta de feature tem `spec.md`, `plano.md`, `contrato.md` e os relatórios de avaliação independente (`avaliacao-*.md`, e `avaliacoes/` na F01):
  - [F01 Contas e acesso](docs/features/F01-contas-acesso/)
  - [F02 Eventos e vitrine](docs/features/F02-eventos-vitrine/)
  - [F03 Compra e gateway](docs/features/F03-compra-gateway/)
  - [F04 API de parceiros](docs/features/F04-api-parceiros/)
  - [F05 Check-in e painel](docs/features/F05-checkin-painel/)
  - [F06 Cancelamento e estorno](docs/features/F06-cancelamento-estorno/)
- Código e harness: `src/` (aplicação), `db/schema.sql`, `scripts/` (comando de infraestrutura, seed e worker), `tests/` (testes dos gates), `compose.yaml` e `Dockerfile`.

PRs por feature (merge commit em todos): [F01 #1](https://github.com/scardua2000/catraca/pull/1), [F02 #2](https://github.com/scardua2000/catraca/pull/2), [F03 #3](https://github.com/scardua2000/catraca/pull/3), [F06 #6](https://github.com/scardua2000/catraca/pull/6).

**Wave paralela (wave 4):** [F04 API de parceiros, PR #5](https://github.com/scardua2000/catraca/pull/5) e [F05 Check-in e painel, PR #4](https://github.com/scardua2000/catraca/pull/4), desenvolvidos em branches simultâneas a partir da mesma main (`54be12b`). O primeiro commit da F04 (`de87892`, 19:16:46 UTC) é anterior ao último da F05 (`c98f9c5`, 19:29:48 UTC), e o primeiro da F05 (`3f68dad`, 19:16:58 UTC) é anterior ao último da F04 (`6d30569`, 19:26:27 UTC). Os commits podem ser conferidos com `gh pr view 4 --json commits` e `gh pr view 5 --json commits`; as branches permanecem no repositório.

## Decisões

**Stack.** Next.js (App Router) com TypeScript em Node.js LTS, PostgreSQL 17 e Docker Compose. Uma única aplicação serve a interface, as rotas HTTP e a API de parceiros, o que mantém o projeto pequeno e o `up` em um comando; o PostgreSQL dá transações, locks de linha e restrições declarativas que sustentam as regras de capacidade e de estados; o Compose entrega banco, seed, worker e aplicação reprodutíveis em qualquer sistema com Docker. Valores monetários são inteiros em centavos e datas são instantes UTC.

**Garantia de lotação sob concorrência (R07).** Toda escrita que muda ocupação, capacidade, estado do evento ou resposta do gateway abre uma transação `READ COMMITTED`, trava a linha do evento com `SELECT ... FOR UPDATE` e só depois conta os ingressos `pending` e `confirmed`; a ordem é sempre evento e então ingresso e job. Isso vale para a compra da vitrine e da API (mesmo serviço), a edição de lotação, a publicação, o cancelamento, o check-in e o worker. Como todas disputam o mesmo lock, a ocupação nunca passa da lotação: o teste das rajadas dispara 30 compras simultâneas em eventos novos de lotação 5, duas rodadas pela vitrine e duas pela API, e obtém exatamente 5 aceitas (`202`) e 25 recusadas (`409 sold_out`).

**Resposta assíncrona do gateway.** A compra grava o ingresso `pending` e um job persistente (resultado e horário devido derivados do final do cartão, sem o número do cartão) na mesma transação e responde imediatamente, sem esperar o gateway. O serviço `worker` consulta os jobs devidos; para cada candidato inicia uma transação, trava primeiro o evento, depois o job, revalida que ainda está devido e não concluído, e só então atualiza o ingresso se ele ainda estiver `pending` e o evento `published`, concluindo o job na mesma transação. Vários workers podem ver o mesmo candidato, mas só o primeiro processa; em falha o rollback preserva o job para nova tentativa. O cancelamento do evento usa o mesmo lock: o que o adquirir primeiro decide o resultado, e uma resposta tardia nunca ressuscita um ingresso `cancelled`, `refunded` ou `declined`. Os atrasos têm padrão de 2,5 s e 32 s; as variáveis `GATEWAY_FAST_MS` e `GATEWAY_SLOW_MS` existem só para acelerar os testes automatizados e não são definidas no Compose.

**Isolamento da avaliação.** Quem implementa não avalia. Cada avaliação roda em sessão separada, em princípio com contexto vazio: lê o README e o contrato da feature, sobe o produto e executa os procedimentos do contrato com comandos e chamadas HTTP reais, anotando comando, resposta e consulta SQL. Cada relatório declara o escopo que leu: as avaliações da F01 anteriores à reavaliação `avaliacao-2026-12-26-5.md` leram partes do código, e as avaliações da F02 em diante não leram código nem testes. O aXet.code carrega o `AGENTS.md` da raiz automaticamente em qualquer sessão, o que não equivale a ler o código do produto. Uma avaliação em ambiente Compose preexistente não prova clone limpo: a avaliação final de 2026-12-26 registrou exatamente essa limitação e por isso a regressão em clone com banco novo foi repetida (ver `docs/estado.md`). Cada execução produz um relatório novo com data, commit avaliado, ferramenta e modelo, evidência e veredito por item; relatórios entram em commit próprio e nunca são editados depois, e correções geram outro relatório. Itens que dependem de outra feature ficam como pendentes de integração, e não aprovados, até uma avaliação na integração. A regressão final executa o fluxo completo a partir de um clone limpo da main. Isolamento de acesso no produto: o organizador só vê e opera os próprios eventos, inclusive por URL direta; participante e visitante não acessam a gestão.
