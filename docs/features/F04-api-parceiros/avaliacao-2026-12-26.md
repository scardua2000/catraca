# Avaliação independente — F04 e regressões cruzadas

- **Data:** 2026-12-26 (execução iniciada às 19:22:47 UTC).
- **Branch:** `feature/f04-api-parceiros`.
- **Commit avaliado:** `67a2fe817c078a1f111b83f61598c96e8d7236c8`.
- **Avaliador:** aXet.code, modelo GPT-6.1 Terra; o avaliador não implementou a feature.
- **Escopo:** testes HTTP reais e consultas SQL, sem leitura de código, de `tests/` ou de relatórios anteriores. Eventos de teste foram criados diretamente por SQL; transições de estado e alteração de `checked_in` foram feitas em transação após lock da linha do evento. A publicação por interface de gestão não foi exercitada nesta avaliação.
- **Veredito geral:** **parcial: F04 não aprovada integralmente**. Os comportamentos exercitáveis de T01–T05 passaram; T04 permanece pendente de integração com F05 e T06 permanece pendente de F06. T02 teve cancelamento simulado por SQL, não pelo produto.

## Preparação e comandos

- `git fetch`, `git checkout feature/f04-api-parceiros`, `git rev-parse HEAD` e `git status --porcelain=v1`: fetch e checkout concluídos, HEAD no commit acima e árvore limpa antes da execução.
- `unset GATEWAY_FAST_MS GATEWAY_SLOW_MS; npm run up`: build e TypeScript concluídos, serviços iniciados e saudáveis. No container worker, ambas as variáveis estavam ausentes; manteve-se o gateway no tempo padrão.
- Cliente Node.js `fetch` para chamadas HTTP; `Promise.all` para as duas corridas; consultas e fixtures via `docker compose exec -T db psql -U catraca -d catraca` com `ON_ERROR_STOP=1`. IDs aleatórios foram verificados como inexistentes antes da criação. Chave usada conforme README; cookies e senhas não foram registrados.
- `npm run down` ao final; `docker compose ps` sem serviços. Não foram executados `npm run gates` nem os testes automatizados, pois o escopo proibia ler `tests/` e pedia testes HTTP reais; o build do `up` executou TypeScript.
- Tempos HTTP abaixo são medidos no cliente com `performance.now()`, em milissegundos; os tempos das corridas são do início de `Promise.all` até a conclusão das verificações HTTP e SQL.

## F04-T01 — aprovado

Nas três rotas, sem chave e com chave inválida, as seis respostas foram **401** `{"error":"unauthorized"}`. O POST tinha JSON inválido e ID inexistente, demonstrando que a autenticação precedeu essas validações.

| Rota | Sem chave | Chave inválida |
|---|---:|---:|
| GET `/api/partner/events` | 401, 46 ms | 401, 6 ms |
| POST `/api/partner/events/{id}/purchases` | 401, 9 ms | 401, 5 ms |
| GET `/api/partner/tickets/{id}` | 401, 5 ms | 401, 4 ms |

## F04-T02 — aprovado no escopo exercitável; cancelamento pelo produto pendente de F06

- Evento `4df28404-0858-43a9-aa9d-dae67ff79571`, criado em rascunho via SQL: GET 200, ausente (12 ms); outro evento cancelado também ausente.
- Após publicar via SQL: GET 200 (5 ms), contendo `{"id":"4df28404-0858-43a9-aa9d-dae67ff79571","name":"Eval 2835c4a6-bb60-42d8-afd5-237ab7f55316 state","startsAt":"2035-06-01T12:00:00.000Z","priceCents":12345,"availableSeats":15}`.
- Após mudança para `cancelled` via SQL: GET 200 e evento ausente (6 ms). Não demonstra cancelamento pela gestão F06.

## F04-T03 — aprovado

- Com ID inexistente, JSON inválido, campo ausente, e-mail malformado e cartão com menos de 16 dígitos: cada POST respondeu **422** `{"error":"invalid_request"}` em 4–6 ms.
- Corpo válido com evento inexistente, rascunho ou cancelado: cada POST respondeu **404** `{"error":"event_not_available"}` em 4–6 ms.
- Evento de capacidade 1: primeira compra **202**; segunda **409** `{"error":"sold_out"}` em 5 ms.
- Evento disponível: **202** em 7 ms, `{"ticketId":"411828ab-3292-4981-affb-e61e000aa1b1","code":"QHC52MSE","status":"pending"}`. SQL retornou `participant_id IS NULL = true`, `status = pending` e `checked_in = false`.
- Na segunda execução, a compra API para e-mail de participante já cadastrado também retornou 202 e SQL confirmou vínculo nulo; evidências de isolamento abaixo.

## F04-T04 — parcial; integração F05 pendente

- GET ingresso de API: **200** em 5 ms, `{"ticketId":"411828ab-3292-4981-affb-e61e000aa1b1","code":"QHC52MSE","eventId":"4f587cf6-6804-4201-887b-24b5900b0a65","status":"pending","checkedIn":false}`.
- GET ingresso de vitrine: **200** em 4 ms, `{"ticketId":"57df85a2-ad41-48af-835f-aee6bed5233d","code":"3YP5V9X9","eventId":"4f587cf6-6804-4201-887b-24b5900b0a65","status":"pending","checkedIn":false}`; SQL confirmou vínculo com a conta participante.
- ID inexistente: **404** `{"error":"ticket_not_found"}` em 3 ms. Após alteração SQL de `checked_in` para true, o GET API retornou **200** e `checkedIn: true` em 4 ms; o campo foi revertido no fixture. Isso **não** comprova check-in pela gestão F05, que permanece pendente de integração.
- No evento principal de capacidade 15, após as compras API e vitrine, GET informou `availableSeats: 13` e SQL contou dois ingressos `pending`/`confirmed`. A primeira compra no evento de capacidade 1 também levou a segunda imediatamente a 409.

## F04-T05 — aprovado

Duas rodadas independentes em eventos novos de capacidade 5. Em cada uma, 30 POSTs simultâneos via `Promise.all`, e-mails distintos e cartão rápido de final 0001; só foram contados 409 com corpo `{"error":"sold_out"}` e 202 com `status: pending`.

| Rodada | Evento | Resultados | SQL: capacidade / ocupadas / total | Vagas API | Tempo total; intervalo individual |
|---|---|---|---|---:|---|
| 1 | `7f5f5ba4-bc15-4bd2-a96e-f8dcaa412ded` | 5×202, 25×409 `sold_out` | 5 / 5 / 5 | 0 | 285 ms; 48–93 ms |
| 2 | `db7577e0-fd4b-4bf4-b0e0-7cc73fdbfc88` | 5×202, 25×409 `sold_out` | 5 / 5 / 5 | 0 | 257 ms; 34–74 ms |

A contagem SQL observada após cada corrida considera `pending` e `confirmed`; não mede continuamente a ocupação durante a corrida.

## F04-T06 — pendente de integração F06

Não há cancelamento pelo produto nesta branch. Não foram comprovados `cancelled`, `refunded`, preservação após resposta tardia nem o prazo de 10 s; o teste isolado de mudança de estado via SQL não substitui F06.

## Reavaliação cruzada, sem declarar mudança de estado anterior

O estado anterior dos itens **não pôde ser determinado** sem ler os relatórios anteriores, o que foi expressamente proibido. Assim, os vereditos seguintes descrevem somente esta execução; não afirmam mudança de estado e não justificam sobrescrever ou produzir relatório de alteração de estado de F01/F02/F03.

- **F02-T02 — comportamentos cruzados exercitados aprovados; sem avaliação do fluxo de publicação pela gestão.** Com evento em rascunho, GET partner **200** sem o evento e POST **404** `{"error":"event_not_available"}`. Após publicação SQL, GET partner **200** com ID, data, preço 12345 e 5 vagas; compras posteriormente aceitas. Uma primeira busca textual por nome na vitrine produziu falso positivo porque outro evento publicado tinha o mesmo prefixo. Repetiu-se com nome único `Standalone-bd399b0d-af9a-4a60-a067-e93050f44f75`: GET `/` **200**, nome e ID ausentes em rascunho, ambos presentes após publicação; GET partner igualmente ausente/presente. A publicação foi simulada por SQL, não pelo organizador.
- **F03-T02 — canal API aprovado no escopo observado.** As duas corridas de F04-T05 produziram 5×202 e 25×409, ocupação final 5/5. Em outro evento de capacidade 1, primeira compra API 202, segunda 409 `sold_out`; GET vitrine **200** continha o nome do evento e `Ingressos esgotados`. A prova de limite é por resultados e contagem final, não monitoração contínua.
- **F03-T04 — aprovado para as contas exercitadas.** Duas compras de vitrine da primeira conta retornaram **303** para `/conta/ingressos?comprado=1` em 10 e 7 ms; SQL identificou códigos distintos `8LKQ36D6` e `AANU668E`, ambos vinculados à primeira conta. GET Meus ingressos de ambas as contas retornou **200**: os dois códigos, evento e indicação de pendente apareciam na primeira lista, mas os códigos não na segunda. Compra API `9Q75ABGA` não apareceu em nenhuma das duas; não se inspecionaram todas as contas existentes.
- **F01-T04 — aprovado para as contas exercitadas.** Duas contas novas foram cadastradas e autenticadas; compras de vitrine com final 0001 ficaram vinculadas somente à primeira. Depois do cadastro, POST API com o mesmo e-mail retornou **202** em 6 ms, `{"ticketId":"5d70d2ed-02c6-4bc7-b026-812f6fb127e9","code":"9Q75ABGA","status":"pending"}`; SQL confirmou mesmo e-mail de comprador e `participant_id IS NULL`. As listas de ambas as contas não exibiram o código API. A aprovação do gateway foi observada por polling em 2726 ms após a resposta API, com `status: confirmed`; não se cronometraram separadamente as duas compras de vitrine. Em execução anterior, SQL registrou `due_at - created_at = 2.502 s` e job concluído.

## Limpeza e preservação

- Primeira execução: em transação, removidos apenas jobs e ingressos dos sete eventos de teste, os sete eventos e as duas contas novas: `DELETE 13` jobs, `DELETE 13` ingressos, `DELETE 7` eventos, `DELETE 2` contas. Consultas finais: `events=0`, `accounts=0` para os identificadores gerados.
- Segunda execução: removidos quatro jobs, quatro ingressos, dois eventos e duas contas novas; consultas finais `events=0`, `accounts=0` para os identificadores gerados. O evento isolado de desempate foi removido separadamente, com `events=0`. Sessões das contas removidas foram excluídas por cascata. Dados preexistentes não foram deliberadamente removidos.
- `npm run down` concluiu e `docker compose ps` mostrou lista vazia; o volume PostgreSQL foi preservado. O banco já estava ativo antes de `up`; foi parado conforme solicitado.
