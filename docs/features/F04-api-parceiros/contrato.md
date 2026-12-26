# F04 — Contrato verificável

**Pré-requisitos:** implementação futura de F01–F04 em execução em Linux/macOS ou WSL com Docker/Compose, Git e Node.js LTS; seed, `$API`, `$KEY` e credenciais documentados no README; navegador e cliente HTTP. Os efeitos abaixo ainda não foram observados.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F04-T01 | P01 | Nas três rotas, repetir requisição sem `X-Api-Key` e com chave inválida: em todos os seis casos HTTP 401 e JSON `{"error":"unauthorized"}`, mesmo com corpo inválido. |
| F04-T02 | P02, I04 | Criar evento rascunho, consultar GET `/api/partner/events` com chave: ausente. Publicar e consultar: 200 array com `id`, `name`, `startsAt`, `priceCents`, `availableSeats` corretos; somente publicados não cancelados. |
| F04-T03 | P03 | POST com chave e corpo inválido, campo ausente, e-mail malformado ou cartão fora de 16 dígitos retorna 422 `{"error":"invalid_request"}`, inclusive quando evento não existe. Para corpo válido e evento inexistente/rascunho/cancelado retorna 404 `{"error":"event_not_available"}`; para evento lotado retorna 409 `{"error":"sold_out"}`; para evento disponível retorna 202 com `ticketId`, `code`, `status` igual a `pending`. Compra não é vinculada a conta. |
| F04-T04 | P04, I05 | Consultar GET `/api/partner/tickets/{ticketId}` de compra API e de vitrine: 200 com `ticketId`, `code`, `eventId`, `status`, `checkedIn` corretos; verificar `checkedIn: false` antes e `true` depois de check-in confirmado com F05. ID inexistente retorna 404 `{"error":"ticket_not_found"}`. Após POST API a vaga é imediatamente ocupada. |
| F04-T05 | P05, I05 | Em dois eventos novos separados, lotação 5, enviar em paralelo 30 POSTs válidos com e-mails distintos e final 0001: em cada rodada exatamente cinco 202 e 25 respostas 409 `sold_out`; consultar vagas 0 e não mais que cinco ingressos ocupantes. |
| F04-T06 | I11 | Com F06, cancelar evento publicado com ingresso pendente lento e confirmado; GET events deixa de listá-lo, novo POST retorna 404 `event_not_available`; GET tickets retorna respectivamente `cancelled` e `refunded` em até 10 s e após resposta tardia. |
