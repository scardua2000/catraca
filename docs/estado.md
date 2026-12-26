# Estado do projeto

Atualização de 2026-12-26: F01 a F06 implementadas e integradas na main. A [segunda avaliação final](avaliacao-final-main-2026-12-26-2.md), commit `6853c3b1da39d77925f6266d7c35624ab3aeaaca`, executou o fluxo do avaliador (passos 1 a 17) em clone, projeto Compose e banco comprovadamente novos (volume inexistente antes, seed recém-aplicada, volume removido ao final) e **os cenários funcionais passaram**, com 49 testes nos gates. O veredito estrito dela é **incompleto**, por três razões declaradas pelo próprio avaliador: a sessão tinha contexto anterior (não era literalmente de contexto vazio), nem todo passo tem SQL próprio e a vitória do gateway em disputa simultânea com o cancelamento não foi comprovada no canal vitrine. A [primeira avaliação final](avaliacao-final-main-2026-12-26.md) tinha sido invalidada para clone limpo por reaproveitar um projeto Compose preexistente. Corridas concorrentes observadas por avaliadores são amostrais.

Este estado não afirma aprovação do procedimento estrito. Há agora um teste automatizado determinístico para a disputa gateway × cancelamento, mas teste escrito pelo implementador não substitui avaliação independente.

| Feature | Wave | Status dos itens | Relatório mais recente |
|---|---:|---|---|
| F01 Contas e acesso | 1 | T01 e T02 aprovados, reexecutados no banco novo; T03 e T04 aprovados nos cenários de integração observados (banco reaproveitado), isolamento reobservado no fluxo do banco novo | [avaliacao-2026-12-26-6.md](features/F01-contas-acesso/avaliacao-2026-12-26-6.md) |
| F02 Eventos e vitrine | 2 | T01 aprovado, reexecutado no banco novo; T02, T04 e T06 aprovados nos cenários observados (banco reaproveitado); T03 e T05 aprovados em avaliações anteriores e reobservados no fluxo | [avaliacao-2026-12-26-4.md](features/F02-eventos-vitrine/avaliacao-2026-12-26-4.md) |
| F03 Compra e gateway | 3 | T01 e T03 aprovados, reexecutados no banco novo (finais 0001 a 0005 medidos); T02 e T04 a T07 aprovados nos cenários observados, com rajadas repetidas | [avaliacao-2026-12-26-3.md](features/F03-compra-gateway/avaliacao-2026-12-26-3.md) |
| F04 API de parceiros | 4 | T01 a T03 e T05 aprovados, reexecutados no banco novo; T06 aprovado nos cenários do fluxo, com os dois estados reconsultados aos 45 s; T04 aprovado no banco reaproveitado (`checkedIn` falso, depois verdadeiro após check-in pela gestão) | [avaliacao-2026-12-26-3.md](features/F04-api-parceiros/avaliacao-2026-12-26-3.md) |
| F05 Check-in e painel | 4 | T02 aprovado em seis corridas simultâneas check-in × cancelamento; T01, T03 e T05 aprovados nos cenários observados (T03 com compras reais pela API); T04 aprovado | [avaliacao-2026-12-26-3.md](features/F05-checkin-painel/avaliacao-2026-12-26-3.md) |
| F06 Cancelamento e estorno | 5 | T01 e T03 aprovados; T02 aprovado na avaliação da feature e com reconsulta aos 45 s cumprida na regressão, mas **a ordem "gateway vence" em disputa simultânea no canal vitrine não foi comprovada pela avaliação independente** (coberta só por teste automatizado, ver abaixo) | [avaliacao-2026-12-26-3.md](features/F06-cancelamento-estorno/avaliacao-2026-12-26-3.md); avaliação da feature: [avaliacao-2026-12-26.md](features/F06-cancelamento-estorno/avaliacao-2026-12-26.md) |

## Pendências para a aprovação estrita

- Repetir a avaliação final em uma sessão sem contexto anterior (a sessão do avaliador carrega o `AGENTS.md` do projeto, o que é declarado nos relatórios), com SQL registrado por passo.
- F06-T02: obter, na avaliação independente, a disputa simultânea em que o gateway vence também no canal vitrine. O teste `disputa determinística gateway x cancelamento` em `tests/cancel.test.mjs` já prova as duas ordens nos canais API e vitrine, colocando o worker e o cancelamento na fila do lock do evento e liberando-a na ordem desejada (gateway primeiro: `refunded`; cancelamento primeiro: `cancelled`; estados e jobs estáveis depois).

## Observações

- A wave paralela F04 ([PR 5](https://github.com/scardua2000/catraca/pull/5), mergeado em `6cd99cf`) e F05 ([PR 4](https://github.com/scardua2000/catraca/pull/4), mergeado em `c8c06d4`) foi desenvolvida em branches simultâneas a partir de `54be12b`: F04 de 19:16:46 a 19:26:27 UTC e F05 de 19:16:58 a 19:29:48 UTC, e o primeiro commit de cada PR é anterior ao último do outro (conferido no passo 18 das duas avaliações finais).
- Cada relatório de avaliação aparece em um único commit no histórico do seu caminho (conferido com `git log --follow` no passo 18 da segunda avaliação final).
- O relatório histórico `features/F01-contas-acesso/avaliacao-2026-12-26-3.md` registra valores completos de cookie de sessão e senhas de contas de teste descartáveis; a avaliação final apontou que a documentação não comprova a invalidação de todas as sessões. As contas de teste foram removidas (as sessões caem em cascata), e as credenciais seed são públicas e locais (README). Relatórios são imutáveis e não foram editados; os relatórios seguintes redigem esses valores como `[REDACTED]`.
- Relatórios da F01 até `avaliacao-2026-12-26-4.md` e `avaliacoes/2026-12-26-e3ade3c.md` incluíram leitura de código pelo avaliador, declarada neles.
- As seções "Situação de implementação" dos contratos F02 a F06 são o registro da entrega de cada feature (antes das integrações); o estado atual dos itens está nesta página e nos relatórios mais recentes.
