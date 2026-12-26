# F04 — Contrato verificável

**Pré-requisitos:** implementação de F01–F04 em execução em Linux/macOS ou WSL com Docker/Compose, Git e Node.js LTS; seed, `$API`, `$KEY` e credenciais documentados no README; navegador e cliente HTTP. Os veredictos de cada item constam nos relatórios de avaliação independente apontados em `../../estado.md`; ausência de relatório não é aprovação.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F04-T01 | P01 | Nas três rotas, repetir requisição sem `X-Api-Key` e com chave inválida: em todos os seis casos HTTP 401 e JSON `{"error":"unauthorized"}`, mesmo com corpo inválido. |
| F04-T02 | P02, I04 | Criar evento rascunho, consultar GET `/api/partner/events` com chave: ausente. Publicar e consultar: 200 array com `id`, `name`, `startsAt`, `priceCents`, `availableSeats` corretos; somente publicados não cancelados. |
| F04-T03 | P03 | POST com chave e corpo inválido, campo ausente, e-mail malformado ou cartão fora de 16 dígitos retorna 422 `{"error":"invalid_request"}`, inclusive quando evento não existe. Para corpo válido e evento inexistente/rascunho/cancelado retorna 404 `{"error":"event_not_available"}`; para evento lotado retorna 409 `{"error":"sold_out"}`; para evento disponível retorna 202 com `ticketId`, `code`, `status` igual a `pending`. Compra não é vinculada a conta. |
| F04-T04 | P04, I05 | Consultar GET `/api/partner/tickets/{ticketId}` de compra API e de vitrine: 200 com `ticketId`, `code`, `eventId`, `status`, `checkedIn` corretos; verificar `checkedIn: false` antes e `true` depois de check-in confirmado com F05. ID inexistente retorna 404 `{"error":"ticket_not_found"}`. Após POST API a vaga é imediatamente ocupada. |
| F04-T05 | P05, I05 | Em dois eventos novos separados, lotação 5, enviar em paralelo 30 POSTs válidos com e-mails distintos e final 0001: em cada rodada exatamente cinco 202 e 25 respostas 409 `sold_out`; consultar vagas 0 e não mais que cinco ingressos ocupantes. |
| F04-T06 | I11 | Com F06, cancelar evento publicado com ingresso pendente lento e confirmado; GET events deixa de listá-lo, novo POST retorna 404 `event_not_available`; GET tickets retorna respectivamente `cancelled` e `refunded` em até 10 s e após resposta tardia. |

## Situação de implementação (branch feature/f04-api-parceiros)

_Registro da entrega desta feature, escrito antes das integrações com as demais; itens citados abaixo como pendentes de outra feature foram reavaliados depois. O estado atual de cada item está em `../../estado.md` e nos relatórios mais recentes._

Implementado: `GET /api/partner/events`, `POST /api/partner/events/{eventId}/purchases` e `GET /api/partner/tickets/{ticketId}`, com `X-Api-Key` validada antes de qualquer outra verificação (chave em `PARTNER_API_KEY`, definida no Compose; sem a variável todas as rotas respondem 401). A compra reutiliza `purchaseTicket` da F03 (mesmo lock do evento e mesmo job de gateway), sem vínculo a participante. Testes em `tests/partner.test.mjs` rodam nos gates. Ausência de relatório de avaliação não é aprovação.

| Item | Exercitável na F04 | Pendente de integração (não aprovado) |
|---|---|---|
| F04-T01 | Integral: seis casos (três rotas, sem chave e chave inválida) retornam 401 `unauthorized`, inclusive com corpo inválido. | — |
| F04-T02 | Integral: rascunho ausente; publicado listado com `id`, `name`, `startsAt`, `priceCents`, `availableSeats`; cancelado ausente quando o estado é alterado diretamente. | Cancelamento pelo produto: F06. |
| F04-T03 | Integral: 422 `invalid_request` (corpo inválido, campo ausente, e-mail malformado, cartão sem 16 dígitos, mesmo com evento inexistente), 404 `event_not_available` (inexistente, rascunho, cancelado), 409 `sold_out`, 202 com `ticketId`, `code`, `status: pending` sem vínculo a conta. | — |
| F04-T04 | Consulta de ingresso de API e de vitrine; 404 `ticket_not_found`; `checkedIn` acompanha o campo do ingresso. | `checkedIn: true` após check-in feito pela gestão da F05: integração entre as duas features. |
| F04-T05 | Integral: duas rodadas em eventos novos de lotação 5, 30 POSTs simultâneos com e-mails distintos e final 0001, exatamente cinco 202 e 25 409 `sold_out`; vagas 0 e cinco ocupantes. | — |
| F04-T06 | — | Cancelamento de evento, `cancelled`/`refunded` e 404 após cancelar: F06. |
