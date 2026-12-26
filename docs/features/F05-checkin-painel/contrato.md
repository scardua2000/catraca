# F05 — Contrato verificável

**Pré-requisitos:** versão futura F01–F05 implementada, Linux/macOS ou WSL, Docker/Compose, Git, Node.js LTS; projeto no ar com seed conforme `AGENTS.md`; navegador e credenciais/API descritos no README. Itens F06 aguardam sua integração. Não houve execução nesta rodada.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F05-T01 | O01, I07 | No evento A, submeter código inexistente e código de evento B: `Ingresso inválido para este evento`; código pendente/recusado: `Ingresso não confirmado`; código confirmado: `Entrada liberada` na primeira vez e `Ingresso já utilizado` na segunda. Com evento cancelado verificar aviso `Evento cancelado` ou, se houver campo, ordem R10 inclusive código de outro evento. Requer F06 para última parte. |
| F05-T02 | O01 | Fazer duas solicitações simultâneas para o mesmo código confirmado: somente uma libera entrada; a outra informa já utilizado. Correr check-in contra cancelamento e repetir as duas ordens: se cancelamento concluiu primeiro, nunca liberar entrada; se check-in confirmou primeiro, cancelamento estorna o ingresso. Requer F06 para a corrida. |
| F05-T03 | O02, I08 | Evento com dois ingressos confirmados de R$100 (um vitrine, um API), após mudança de preço um confirmado API de R$150 e check-in de um: painel mostra confirmados 3, pendentes 0, check-ins 1, vagas 0 para lotação 3, receita R$350 e estornados 0. Em outro evento com lotação 5, um confirmado e um pendente lento, painel mostra confirmados 1, pendentes 1 e vagas 3. Requer F04. |
| F05-T04 | O03, I06 | Como B, participante e visitante, tentar listagem, URL direta de painel e operação de check-in do evento de A: acesso negado sem expor dados; A consegue operar. |
| F05-T05 | I12 | Com F06, cancelar evento com um confirmado usado e um pendente; painel exibe confirmados 0, pendentes 0, check-ins 0, vagas 0, receita R$0, estornados 1; check-in segue R10. |
