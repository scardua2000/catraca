# Estado do projeto

Atualização de 2026-12-26: F01 a F06 implementadas e integradas na main. A avaliação final da main (commit `37dc3bd739834beafc64d4353ba9875f36bcc1ad`, [relatório](avaliacao-final-main-2026-12-26.md)) concluiu **entrega incompleta**: o fluxo do avaliador, passos 1 a 17, passou funcionalmente, mas foi executado em projeto Compose e volume preexistentes, reutilizados com autorização do usuário, o que impede afirmar clone com banco limpo. Itens abaixo marcados como aprovados valem para os cenários observados nesse ambiente; corridas concorrentes são amostrais e não provam todas as intercalações. Para a aprovação final falta repetir a regressão em clone e projeto Compose realmente novos.

| Feature | Wave | Status | Relatório mais recente |
|---|---:|---|---|
| F01 Contas e acesso | 1 | T01 e T02 aprovados em avaliações históricas; T03 e T04 aprovados nos cenários de integração observados | [avaliacao-2026-12-26-5.md](features/F01-contas-acesso/avaliacao-2026-12-26-5.md) |
| F02 Eventos e vitrine | 2 | T02, T03, T04, T05 e T06 aprovados; T01 aprovado em avaliação histórica | [avaliacao-2026-12-26-3.md](features/F02-eventos-vitrine/avaliacao-2026-12-26-3.md) |
| F03 Compra e gateway | 3 | T02 e T04 a T07 aprovados nos cenários observados (corridas amostrais); T01 e T03 aprovados em avaliações históricas | [avaliacao-2026-12-26-2.md](features/F03-compra-gateway/avaliacao-2026-12-26-2.md) |
| F04 API de parceiros | 4 | T01 a T03 e T05 aprovados (históricos, parcialmente reexecutados); T04 e T06 aprovados nos cenários observados | [avaliacao-2026-12-26-2.md](features/F04-api-parceiros/avaliacao-2026-12-26-2.md) |
| F05 Check-in e painel | 4 | T01, T03, T04 e T05 aprovados; T02 parcial: a avaliação independente não executou a corrida simultânea check-in e cancelamento (coberta agora por teste automatizado nos gates, ainda sem reavaliação independente) | [avaliacao-2026-12-26-2.md](features/F05-checkin-painel/avaliacao-2026-12-26-2.md) |
| F06 Cancelamento e estorno | 5 | T01 e T03 aprovados; T02 aprovado na avaliação da feature e parcial na regressão final (sem corrida simultânea gateway e cancelamento, sem reconsulta do confirmado API aos 45 s) | [avaliacao-2026-12-26-2.md](features/F06-cancelamento-estorno/avaliacao-2026-12-26-2.md); avaliação da feature: [avaliacao-2026-12-26.md](features/F06-cancelamento-estorno/avaliacao-2026-12-26.md) |

## Pendências para aprovação final

- Regressão em clone limpo: repetir o fluxo do avaliador (passos 1 a 17) com nome de projeto Compose novo e volume inexistente antes da execução, e remover o volume ao final.
- F05-T02 e F06-T02: reavaliação independente das corridas simultâneas (check-in e cancelamento; gateway e cancelamento nas duas ordens) e reconsulta aos 45 s do confirmado estornado pela API. Há testes automatizados para essas corridas em `tests/cancel.test.mjs`, mas teste do implementador não substitui a avaliação independente.
- F01-T01 e T02, F02-T01, F03-T01 e T03 e F04-T01 a T03 e T05 só têm aprovação histórica, não foram reexecutados integralmente na main integrada.

## Observações

- A wave paralela F04 ([PR 5](https://github.com/scardua2000/catraca/pull/5), mergeado em `6cd99cf`) e F05 ([PR 4](https://github.com/scardua2000/catraca/pull/4), mergeado em `c8c06d4`) foi desenvolvida em branches simultâneas a partir de `54be12b`; o primeiro commit de cada PR é anterior ao último do outro (conferido no passo 18 da avaliação final).
- O relatório histórico `features/F01-contas-acesso/avaliacao-2026-12-26-3.md` registra valores completos de cookie de sessão de contas de teste. Essas contas foram removidas ao final por SQL (a tabela de sessões apaga em cascata) e o relatório documenta o logout, então os valores não dão acesso a nada; como relatórios são imutáveis, não foram editados. Relatórios seguintes redigem esses valores.
- Itens da F01 até `avaliacao-2026-12-26-4.md` e `avaliacoes/2026-12-26-e3ade3c.md` incluíram leitura de código pelo avaliador, declarada nos relatórios.
- Documentos de PRD, specs e contratos foram atualizados para refletir o estado implementado; os procedimentos dos contratos não mudaram.
