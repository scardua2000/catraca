# Avaliação final da main — 2026-12-26

- Commit avaliado: `63683b8ac73388ee7a2c3d8447a18a383f3d4f5b` (`git rev-parse HEAD`).
- Ferramenta/modelo: aXet.code / GPT-6.1 Terra. Clone: `C:/tmp/catraca-avaliador-cfcd5268`.
- **Veredito geral: cenários funcionais aprovados; independência estrita não comprovada.** Esta conversa já continha contexto de avaliações anteriores e o ambiente do assistente também forneceu instruções persistentes do projeto. Não é correto declarar que o avaliador não tinha contexto anterior. Não li código, testes ou relatórios anteriores nesta execução; li apenas o README do clone. O fluxo 1–17 foi executado segundo os passos descritos no contexto da solicitação. Gates são testes executados, não lidos.
- Projeto Compose isolado `catraca-avaliador-cfcd5268`: antes da subida, `docker compose ls -a`, `docker ps -a` e `docker volume ls` não mostraram o nome escolhido. `COMPOSE_PROJECT_NAME=catraca-avaliador-cfcd5268 npm run up` criou volume e containers novos; init informou schema e seed aplicados. Não foi alterado nenhum projeto preexistente. Após execução e reinício, `npm run down` encerrou apenas este projeto e preservou seu volume, conforme README.
- O README foi a única leitura do clone anterior à execução. Os registros gerados estão na raiz do clone: `avaliacao-evidencias.jsonl` e `avaliacao-corrida.jsonl`; não contêm senhas nem cookies. Os scripts temporários de avaliação foram removidos após a execução porque continham credenciais locais de teste. Os tempos são medidos desde a resposta da compra.
- Chamadas: Node `fetch` com `redirect:'manual'`, `Origin` igual à origem da aplicação em POSTs, sessões separadas; SQL sempre via `COMPOSE_PROJECT_NAME=catraca-avaliador-cfcd5268 docker compose exec -T db psql -U catraca -d catraca`. Na tabela, `<E1>`, `<E2>`, `<E3>`, `<E4>`, `<E5>` denotam os IDs abaixo. O SQL 16 prova a contagem final, não estabelece sozinho que nenhum ingresso foi criado por cada pedido inválido: o HTTP fornece a evidência desses erros.

## Identificadores

- E1 `317931bf-24d7-4b7d-aa44-56d89dc32168`; E2 `49197e47-6395-43ee-92e5-9f56179f9254`; E3 `da781956-b73a-4735-9376-a1bf6a62bf9d`.
- E4 `761ae207-bdc8-4e1b-a553-30887436de8e`; E5 `597c4ddc-a170-40da-953b-ebf45d0523d2`.
- C1 `TEE2BVJ2`; T2 `3595875b-bb70-4d3c-b961-fdcdcb664f01`; T5 `1ecd7f41-7b77-43d1-8ade-ab3765517b33`; T6 `23be50b6-8c8d-4749-a9ce-bb3d7c96fdfd`.

## Fluxo do avaliador

| Passo | Veredito | Chamada, HTTP e efeito observável | SQL executado e resultado |
|---|---|---|---|
| 1 | Aprovado | `npm run up`; GET `/` 200; login A, B e participante seed 303. Init: schema e seed aplicados. | `SELECT 'accounts',count(*) FROM accounts UNION ALL SELECT 'events',count(*) FROM events UNION ALL SELECT 'tickets',count(*) FROM tickets` → `accounts=3, events=0, tickets=0`. |
| 2 | Aprovado | POST `/api/organizador/eventos` criou rascunho E1 capacidade 2 e R$100, 303; GET `/` e GET `/api/partner/events` 200 não o exibiram. | `SELECT name,status,capacity,price_cents FROM events WHERE id='<E1>'` → `Avaliacao E1|draft|2|10000`. |
| 3 | Aprovado | POST criação com data de ontem → 303 `erro=data`. | `SELECT count(*) FROM events WHERE name='Avaliacao ontem'` → `0`. |
| 4 | Aprovado | POST `/api/organizador/eventos/<E1>/publicar` → 303; GET vitrine 200 exibe; GET API 200 `availableSeats=2, priceCents=10000`. | `SELECT status,capacity,price_cents FROM events WHERE id='<E1>'` → `published|2|10000`. |
| 5 | Aprovado | Cadastro de participante e login 303; POST `/api/compras` 303. GET `/conta/ingressos` 200 mostra pendente aos 13 ms e confirmado aos 2823 ms, C1. | `SELECT status,participant_id IS NOT NULL FROM tickets WHERE event_id='<E1>'` → `pending|t` imediatamente após compra. |
| 6 | Aprovado | POST `/api/partner/events/<E1>/purchases`, comprador `t2@example.com`, final 0004 → 202 pending; GET events 200 vagas 0. | `SELECT status,count(*) FROM tickets WHERE event_id='<E1>' GROUP BY status ORDER BY status` → `confirmed|1`, `pending|1`. |
| 7 | Aprovado | POST compra final 0001 → 409 `sold_out`; GET vitrine participante mostra esgotado aos 191 ms de T2. | Mesmo SQL do passo 6 → `confirmed|1`, `pending|1`; não entrou ingresso adicional. |
| 8 | Aprovado | GET T2 200 declined aos 45030 ms; GET events vagas 1; POST T3 202, GET confirmed aos 2910 ms. | `SELECT status,count(*) FROM tickets WHERE event_id='<E1>' GROUP BY status ORDER BY status` → `confirmed|2`, `declined|1`. |
| 9 | Aprovado | POST editar capacidade 1 → 303 `erro=ocupadas`; capacidade 3 e preço R$150 → `salvo=1`; POST T4 202, GET confirmed em 2645 ms. Painel GET 200: confirmados 3, pendentes 0, check-ins 0, vagas 0, receita R$350, estornados 0. | `SELECT status,price_cents,count(*) FROM tickets WHERE event_id='<E1>' GROUP BY status,price_cents ORDER BY status,price_cents` → `confirmed|10000|2`, `confirmed|15000|1`, `declined|10000|1`. |
| 10 | Aprovado | POST check-in C1 → 303 `liberada`, repetição `utilizado`, C2 `nao_confirmado`, ZZZZZZZZ `invalido`; painel GET 200 check-ins 1. | `SELECT status,checked_in,count(*) FROM tickets WHERE event_id='<E1>' GROUP BY status,checked_in ORDER BY status` → dois confirmados não usados, um confirmado usado, um recusado não usado. |
| 11 | Aprovado | B não lista E1; GET gestão por B, participante e visitante → 404 sem dados. B cria/publica E2 lotação 1/R$20; API retorna 200 e compra 202; C3 no check-in de E1 → `invalido`. | `SELECT e.name,e.capacity,e.price_cents,e.owner_id=(SELECT owner_id FROM events WHERE id='<E1>') FROM events e WHERE id='<E2>'` → `Avaliacao E2|1|2000|f`. |
| 12 | Aprovado | A cria/publica E3; POST API T5 final 0003 e T6 final 0001 → 202; GET T6 confirmed; POST cancelar 303 aos 2653 ms de T5. | `SELECT status,count(*) FROM tickets WHERE event_id='<E3>' GROUP BY status ORDER BY status` → `cancelled|1`, `refunded|1`. |
| 13 | Aprovado | GET vitrine e GET eventos API 200 sem E3; POST compra 404 `event_not_available`; GET T5 cancelled e T6 refunded em menos de 10 s; POST editar 303 `erro=estado`. | `SELECT e.status,t.status,count(*) FROM events e JOIN tickets t ON e.id=t.event_id WHERE e.id='<E3>' GROUP BY e.status,t.status ORDER BY t.status` → `cancelled|cancelled|1`, `cancelled|refunded|1`. |
| 14 | Aprovado | Após 45 s, GET T5 continua cancelled e GET T6 refunded; POST check-in C6 `cancelado`; painel GET 200: 0 confirmados, 0 pendentes, 0 check-ins, 0 vagas, R$0 e 1 estornado. | `SELECT status,checked_in,count(*) FROM tickets WHERE event_id='<E3>' GROUP BY status,checked_in ORDER BY status` → `cancelled|f|1`, `refunded|f|1`. |
| 15 | Aprovado | Dois eventos de lotação 5: `Promise.all` de 30 POSTs API por evento, final 0001, resultou em cada rodada exatamente 5×202 e 25×409. Painéis ~3,8 s depois: 5 confirmados/0 vagas; GET events 200 vagas 0. | `SELECT status,count(*) FROM tickets WHERE event_id='<E4 ou E5>' GROUP BY status ORDER BY status` → `confirmed|5` em cada. |
| 16 | Aprovado | Nas três rotas de parceiros, chave ausente/errada: seis respostas 401 `unauthorized`; POST cartão inválido 422 `invalid_request`; GET ingresso inexistente 404 `ticket_not_found`. | `SELECT count(*) FROM tickets WHERE event_id='<E1>'` → `4`; consulta da contagem após os pedidos. |
| 17 | Aprovado | `npm run gates`: 50 testes aprovados, 0 falhas, TypeScript concluído. `npm run down`: nenhum container ativo do projeto e GET porta 3000 `ECONNREFUSED`. `npm run up`: GET `/` 200 e login das três contas seed 303. Um último `npm run down` deixou o stack encerrado. | Antes e após reiniciar: `SELECT 'accounts',count(*) FROM accounts UNION ALL SELECT 'events',count(*) FROM events UNION ALL SELECT 'tickets',count(*) FROM tickets` → `4|15|27` por tabela, respectivamente; dados persistiram. |

## Disputa gateway × cancelamento pela vitrine

Foram criados dez eventos novos e dez compras de vitrine final 0001, cada POST `/api/compras` retornando 303. O cancelamento foi enviado perto do prazo padrão do gateway; a consulta do status anterior e o cancelamento são chamadas separadas. Os resultados são observações amostrais, não demonstração de todas as intercalações nem de lock simultâneo. Em três casos a consulta anterior era pending e o cancelamento foi seguido de cancelled; nos outros sete a consulta já era confirmed antes do POST e o resultado foi refunded. Assim, **as duas ordens temporais foram observadas, mas a vitória do gateway em uma disputa comprovadamente sobreposta não foi demonstrada independentemente**.

| Atraso programado após resposta | Status antes do POST | Status final e aos 45 s | Ingresso |
|---:|---|---|---|
| 2400 ms | pending | cancelled | `350dc0d1-1adc-4134-8963-c493f12d0225` |
| 2470 ms | pending | cancelled | `c4cf35e6-d233-4151-93c5-ff2ab7418d0a` |
| 2500 ms | pending | cancelled | `7f8ddb4f-8eda-4daf-9cce-e3a65748ea28` |
| 2530 ms | confirmed | refunded | `11c3fe29-9eef-4ec1-9780-f1a76bb6e7d1` |
| 2560 ms | confirmed | refunded | `02519804-8eac-4f24-a593-9d10398d0301` |
| 2590 ms | confirmed | refunded | `27cec18a-f3e1-418f-b0b9-d7cc97106210` |
| 2650 ms | confirmed | refunded | `16d268cd-e9f8-427b-82b9-da3f3df93b5b` |
| 2750 ms | confirmed | refunded | `52bcee61-519a-4f91-ae71-71cb8492c1bb` |
| 2900 ms | confirmed | refunded | `1385f90f-bc71-472d-b7bf-8030b00d83b2` |
| 3100 ms | confirmed | refunded | `f006999c-f5b8-499c-ab06-8ace9a46794a` |

Todos os POSTs de cancelamento retornaram 303; GET `/api/partner/tickets/<id>` retornou o estado acima também aos 45 s. Para cada ingresso, SQL `SELECT status,checked_in FROM tickets WHERE id='<id>'` confirmou o estado e `checked_in=false`. O output dos gates também relatou um teste automatizado de disputa determinística, mas isso não substitui a observação independente das duas ordens concorrentes.

## Encerramento

O último `COMPOSE_PROJECT_NAME=catraca-avaliador-cfcd5268 npm run down` encerrou os containers do projeto; a porta 3000 recusou conexão. O volume exclusivo foi preservado pelo comando do README, portanto os dados desta avaliação permanecem no volume `catraca-avaliador-cfcd5268_catraca_db`. Nenhum commit foi criado.
