# F06 — Contrato verificável

**Pré-requisitos:** todas as features futuras implementadas; Linux/macOS ou WSL, Docker/Compose, Git e Node.js LTS; serviços em execução conforme `AGENTS.md`, seed, navegador, `$API`, `$KEY` e credenciais conforme README futuro. Testar gateway com tempos padrão e serviços disponíveis. Nada abaixo foi executado nesta rodada.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F06-T01 | X01, I09, I11 | Criar e publicar evento, cancelar como proprietário: some da vitrine e GET events da API; novo POST válido responde 404 `event_not_available`; tentar editar e republicar é negado; vagas são zero. Repetir cancelamento não desfaz estado. |
| F06-T02 | X02, I10, I11 | Em evento com lotação 5, criar compra API final 0003 e outra 0001; aguardar segunda confirmar e cancelar antes de 30 s da primeira. Em até 10 s GET tickets mostra primeira `cancelled`, segunda `refunded`; após 45 s permanecem assim. Repetir com ingresso da vitrine e testar as duas ordens de corrida resultado/cancelamento. |
| F06-T03 | X03, I12 | Após F06-T02, painel exibe confirmados 0, pendentes 0, check-ins 0, vagas 0, receita R$0, estornados 1. Em check-in exibir `Evento cancelado` ou substituir o campo; se houver campo, código inexistente/de outro evento continua tendo precedência de inválido. |
