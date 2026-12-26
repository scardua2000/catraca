# F06 — Contrato verificável

**Pré-requisitos:** todas as features implementadas; Linux/macOS ou WSL, Docker/Compose, Git e Node.js LTS; serviços em execução conforme `AGENTS.md`, seed, navegador, `$API`, `$KEY` e credenciais conforme README. Testar gateway com tempos padrão e serviços disponíveis. Os veredictos de cada item constam nos relatórios de avaliação independente apontados em `../../estado.md`; ausência de relatório não é aprovação.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F06-T01 | X01, I09, I11 | Criar e publicar evento, cancelar como proprietário: some da vitrine e GET events da API; novo POST válido responde 404 `event_not_available`; tentar editar e republicar é negado; vagas são zero. Repetir cancelamento não desfaz estado. |
| F06-T02 | X02, I10, I11 | Em evento com lotação 5, criar compra API final 0003 e outra 0001; aguardar segunda confirmar e cancelar antes de 30 s da primeira. Em até 10 s GET tickets mostra primeira `cancelled`, segunda `refunded`; após 45 s permanecem assim. Repetir com ingresso da vitrine e testar as duas ordens de corrida resultado/cancelamento. |
| F06-T03 | X03, I12 | Após F06-T02, painel exibe confirmados 0, pendentes 0, check-ins 0, vagas 0, receita R$0, estornados 1. Em check-in exibir `Evento cancelado` ou substituir o campo; se houver campo, código inexistente/de outro evento continua tendo precedência de inválido. |

## Situação de implementação (branch feature/f06-cancelamento)

_Registro da entrega desta feature, escrito antes das integrações com as demais; itens citados abaixo como pendentes de outra feature foram reavaliados depois. O estado atual de cada item está em `../../estado.md` e nos relatórios mais recentes._

Implementado: `POST /api/organizador/eventos/{id}/cancelar` (botão na gestão do evento), em uma única transação que trava a linha do evento, exige evento publicado e dono, marca `cancelled`, converte `confirmed` em `refunded` e `pending` em `cancelled` e conclui os jobs abertos. O worker já exigia evento publicado e ingresso `pending` sob o mesmo lock, então a ordem de commit decide e uma resposta tardia nunca altera os dois estados. Evento cancelado sai da vitrine e da API, compra (vitrine ou API) é negada (`404 event_not_available` na API), edição e republicação são negadas, repetir o cancelamento não muda nada, e rascunho não pode ser cancelado. O painel de evento cancelado mostra Confirmados 0, Pendentes 0, Vagas 0, Receita R$0 e Estornados com a contagem de estornados; Check-ins considera apenas ingressos confirmados, logo é 0 após o estorno (como em F05-T05). Testes em `tests/cancel.test.mjs` rodam nos gates, com tempos de gateway reduzidos só nos testes. Ausência de relatório de avaliação não é aprovação.

| Item | Exercitável | Observação |
|---|---|---|
| F06-T01 | Integral: cancelar como dono, vitrine e GET events sem o evento, `404 event_not_available`, edição e republicação negadas, vagas zero, repetição sem efeito. | — |
| F06-T02 | Integral: pendente lento e confirmado, cancelamento antes de 30 s, `cancelled` e `refunded` imediatos (em até 10 s) e preservados após o gateway tardio; compras API e da vitrine; corridas resultado/cancelamento. | Os testes automatizados usam tempos reduzidos; a avaliação independente deve usar os tempos padrão. |
| F06-T03 | Integral: painel zerado com estornados 1, e check-in com a precedência R10 (inválido, depois cancelado). | — |
