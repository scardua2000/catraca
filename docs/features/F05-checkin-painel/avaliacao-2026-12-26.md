# Avaliação independente — F05

- Data: 2026-12-26
- Commit avaliado: `7baa0f40bf778a11a7049ca7c1653ee36ef3f995`
- Branch solicitada: `feature/f05-checkin-painel`. Após fetch e checkout, apontava para `f0967fc916776908129625761cca504f36a23426`, não para o commit solicitado. Nenhum arquivo rastreado modificado; havia `.gates.log` não rastreado, preservado e não lido.
- Execução: worktree destacada no commit solicitado, sem alterações rastreadas no início; branch não foi movida. Banco/Compose isolados com projeto `catraca_eval_f05_20261226`. Logo, esta avaliação verifica o commit solicitado, não o HEAD atual da branch.
- Ferramenta/modelo: aXet.code / GPT-6.1 Terra, sessão independente; avaliador não implementou a funcionalidade.
- Escopo documental: AGENTS.md, README.md e contratos F05, F01 e F02; sem leitura de código, testes ou relatórios anteriores.

## Comandos e método

- `git fetch`, `git checkout feature/f05-checkin-painel`, `git rev-parse HEAD`, `git status --porcelain` e `git worktree add --detach ... 7baa0f4`.
- `COMPOSE_PROJECT_NAME=catraca_eval_f05_20261226 npm run up`, com tempos padrão: build e TypeScript concluídos, serviços saudáveis. O banco do projeto original já estava ativo e foi preservado.
- Node fetch com `redirect: 'manual'` e Origin igual à origem em todos os POSTs; sessões separadas de A, B e participante, além do visitante. Criação/publicação pela aplicação; compras pelo POST de vitrine com gateway simulado. SQL via `docker compose exec -T db psql -U catraca -d catraca` para estrutura, evidência e dados de API/cancelamento simulados. Ingressos de API foram inseridos com `participant_id` nulo, não comprados via API.
- Após execução: remoção dos 7 jobs, 11 ingressos, 7 eventos e 8 sessões criados no banco exclusivamente da avaliação; contagens finais das quatro tabelas: zero. `npm run down` no projeto isolado e remoção do volume criado para a avaliação. O volume e serviços originais não foram removidos.

**Mudança concorrente detectada:** na verificação final, o workspace original estava em `main` no commit `6cd99cfff6cd5c42e214352272381fbf2139863c`, e `.gates.log` não estava mais presente. Isso ocorreu fora desta avaliação; não foi feita tentativa de restaurar branch ou arquivo. A worktree isolada permaneceu no commit avaliado.

## Resultados F05

| Item | Evidência observada | Veredito |
|---|---|---|
| F05-T01 | Inexistente e ingresso de outro evento: “Ingresso inválido para este evento”; pendente e recusado: “Ingresso não confirmado”; confirmado: “Entrada liberada”, depois “Ingresso já utilizado”. Após cancelar por SQL, inexistente e outro evento permanecem inválidos; pendente, recusado e confirmado já usado retornam “Evento cancelado”. | Parte exercitável aprovada; cancelamento pelo produto pendente F06. |
| F05-T02 | 12 POSTs simultâneos para o mesmo código confirmado: exatamente 1 “Entrada liberada” e 11 “Ingresso já utilizado”. | Parte exercitável aprovada; corrida com cancelamento e estorno pelo produto pendentes F06. |
| F05-T03 | Lotação 3: um ingresso real de vitrine a R$ 100 e dois simulados por SQL a R$ 100 e R$ 150, com edição de preço e um check-in: Confirmados 3, Pendentes 0, Check-ins 1, Vagas 0, Receita R$ 350,00, Estornados 0. Lotação 5: confirmado 1, pendente lento 1, vagas 3. | Parte exercitável aprovada; compras reais via API de parceiros e integração F04/F05 pendentes. |
| F05-T04 | B: lista HTTP 200 sem o evento de A; participante e visitante: lista 404. Todos receberam 404 na gestão/painel e POST de check-in, sem nome do evento nas respostas verificadas. A listou, acessou e operou o evento. | Aprovado no escopo exercitado. |
| F05-T05 | Evento marcado cancelado e ingresso marcado estornado por SQL: Confirmados 0, Pendentes 0, Check-ins 0, Vagas 0, Receita R$ 0,00, Estornados 1. Precedência de check-in no cancelamento também observada em T01. | Parte exercitável aprovada; cancelamento e estorno pelo produto pendentes F06. |

**Veredito geral: parcial — cenários exercitáveis aprovados; integração F04 e F06 pendente, não aprovada.**

## Regressões adicionais

- F01-T03: parte exercitada aprovada nesta execução: isolamento em lista, gestão/painel e POST de check-in para B, participante e visitante; A acessa e opera. Nenhum relatório de F01 foi lido; estado anterior impossível de determinar, portanto não se afirma mudança de estado e não se grava novo relatório F01.
- F02-T04: URLs distintas de dois eventos responderam HTTP 200 para A; código do outro evento retornou “Ingresso inválido para este evento”. Parte exercitada aprovada; cancelamento pelo produto permanece pendente F06. Nenhum relatório de F02 foi lido; estado anterior impossível de determinar, portanto não se afirma mudança de estado e não se grava novo relatório F02.

Não foram executados gates automatizados, pois a solicitação restringe a avaliação aos cenários externos e proíbe ler testes/código. Nenhum segredo, cartão integral ou cookie foi registrado neste relatório. Nenhum commit ou push realizado.
