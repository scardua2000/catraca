# F05 — Contrato verificável

**Pré-requisitos:** versão F01–F05 implementada, Linux/macOS ou WSL, Docker/Compose, Git, Node.js LTS; projeto no ar com seed conforme `AGENTS.md`; navegador e credenciais/API descritos no README. Itens F06 aguardam sua integração. Os veredictos de cada item constam nos relatórios de avaliação independente apontados em `../../estado.md`; ausência de relatório não é aprovação.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F05-T01 | O01, I07 | No evento A, submeter código inexistente e código de evento B: `Ingresso inválido para este evento`; código pendente/recusado: `Ingresso não confirmado`; código confirmado: `Entrada liberada` na primeira vez e `Ingresso já utilizado` na segunda. Com evento cancelado verificar aviso `Evento cancelado` ou, se houver campo, ordem R10 inclusive código de outro evento. Requer F06 para última parte. |
| F05-T02 | O01 | Fazer duas solicitações simultâneas para o mesmo código confirmado: somente uma libera entrada; a outra informa já utilizado. Correr check-in contra cancelamento e repetir as duas ordens: se cancelamento concluiu primeiro, nunca liberar entrada; se check-in confirmou primeiro, cancelamento estorna o ingresso. Requer F06 para a corrida. |
| F05-T03 | O02, I08 | Evento com dois ingressos confirmados de R$100 (um vitrine, um API), após mudança de preço um confirmado API de R$150 e check-in de um: painel mostra confirmados 3, pendentes 0, check-ins 1, vagas 0 para lotação 3, receita R$350 e estornados 0. Em outro evento com lotação 5, um confirmado e um pendente lento, painel mostra confirmados 1, pendentes 1 e vagas 3. Requer F04. |
| F05-T04 | O03, I06 | Como B, participante e visitante, tentar listagem, URL direta de painel e operação de check-in do evento de A: acesso negado sem expor dados; A consegue operar. |
| F05-T05 | I12 | Com F06, cancelar evento com um confirmado usado e um pendente; painel exibe confirmados 0, pendentes 0, check-ins 0, vagas 0, receita R$0, estornados 1; check-in segue R10. |

## Situação de implementação (branch feature/f05-checkin-painel)

_Registro da entrega desta feature, escrito antes das integrações com as demais; itens citados abaixo como pendentes de outra feature foram reavaliados depois. O estado atual de cada item está em `../../estado.md` e nos relatórios mais recentes._

Implementado na URL de gestão `/organizador/eventos/{id}`: formulário de check-in (`POST /api/organizador/eventos/{id}/checkin`, campo `code`, resultado exibido na gestão em `?checkin=…`) e painel com Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita e Estornados. O check-in trava a linha do evento, consulta o ingresso e aplica a precedência R10; `checked_in` só muda enquanto o ingresso está confirmado e o evento não está cancelado. Testes em `tests/checkin.test.mjs` rodam nos gates, com ingressos de vitrine e de API inseridos diretamente. Ausência de relatório de avaliação não é aprovação.

| Item | Exercitável na F05 | Pendente de integração (não aprovado) |
|---|---|---|
| F05-T01 | Código inexistente ou de outro evento, pendente/recusado, primeiro uso e uso repetido, com mensagens exatas; evento cancelado (estado alterado diretamente) respeita a ordem R10. | Cancelamento feito pelo produto: F06. |
| F05-T02 | 12 check-ins simultâneos do mesmo código liberam exatamente um. | Corrida contra cancelamento: F06. |
| F05-T03 | Painel com ingressos de vitrine e de API inseridos por SQL: confirmados 3, pendentes 0, check-ins 1, vagas 0, receita R$350, estornados 0; segundo cenário com pendente e vagas 3. | Compras reais pela API de parceiros com mudança de preço: integração F04 e F05 (verificada após o merge das duas). |
| F05-T04 | Integral: B, participante e visitante recebem 404 na URL de gestão e no POST de check-in do evento de A; A opera. | — |
| F05-T05 | Painel de evento cancelado com ingressos estornados mostra vagas 0 e estornados 1 (dados diretos). | Cancelamento e estorno pelo produto: F06. |
