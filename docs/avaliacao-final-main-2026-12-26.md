# Avaliação final da main integrada — 2026-12-26

- Commit avaliado: `37dc3bd739834beafc64d4353ba9875f36bcc1ad` (clone confirmado por `git rev-parse HEAD`).
- Avaliador: aXet.code, modelo GPT-6.1 Terra. Execução funcional por sessão independente; verificação documental complementar por agente separado.
- **Veredito geral: entrega incompleta / não aprovada como regressão em clone limpo**. O clone era novo, mas o projeto Compose e banco não eram: os containers de `catraca-eval-final` já existiam, apontavam para `C:/tmp/catraca-eval-final`, ocupavam 3000 e continham dados anteriores. O primeiro `npm run up` no clone reutilizou os containers e executou o init. Após comunicação do ocorrido, o usuário autorizou usar o ambiente em execução. Isso invalida a alegação de banco limpo e impede atribuir com certeza a imagem em execução ao clone novo. Houve também limites de cobertura listados abaixo. Resultados positivos são evidência funcional no ambiente existente, não substituem a prova solicitada de isolamento.
- Clone: `C:/tmp/catraca-eval-final-independent-20261226`; o diretório de exemplo já estava ocupado. Antes da execução leu-se somente README do clone; contratos e estado foram lidos após o fluxo; demais documentos e histórico no passo 18. A sessão recebeu previamente instruções persistentes de projeto pelo ambiente do assistente; portanto a premissa literal de contexto vazio não é plenamente verificável.
- Comandos HTTP: Node `fetch` com `redirect: 'manual'`, `Origin: http://localhost:3000` nos POSTs e sessões independentes em memória. Não foram registrados cookies nem senhas. Gateway em tempos padrão. Os scripts de avaliação ficam fora do repositório, em `C:/tmp/catraca-eval-flow-20261226.mjs`, `C:/tmp/catraca-eval-formal-20261226.mjs`, `C:/tmp/catraca-eval-extra-20261226.mjs`; logs respectivos `catraca-eval-rerun-20261226.log`, `catraca-eval-formal-20261226.log`, `catraca-eval-extra-20261226.log` e `catraca-eval-sql-20261226.log` em `C:/tmp`. O primeiro fluxo falhou por erro de procedimento: cadastro redireciona para login e o script tentou comprar sem autenticar; foi corrigido e inteiramente repetido com dados novos. O primeiro log foi preservado em `C:/tmp/catraca-eval-flow-20261226.log`.
- SQL: `COMPOSE_PROJECT_NAME=catraca-eval-final docker compose exec -T db psql -U catraca -d catraca`; os tempos abaixo são desde o recebimento da resposta da compra, não desde o envio.

## Fluxo do avaliador

| Passo | Situação | Comando / resposta / evidência |
|---|---|---|
| 1 | **Falhou o requisito de isolamento**, acessibilidade observada | `npm run down` no projeto original; `COMPOSE_PROJECT_NAME=catraca-eval-final npm run up` no clone retornou sucesso, GET `/` 200 e contas seed entraram, mas web e db já estavam ativos e `docker inspect` apontou outro diretório de trabalho. Não houve seed de banco vazio. |
| 2 | Aprovado no ambiente existente | POST `/api/organizador/eventos` 303 criou E1 `c2ebfc05-604c-45d2-95a3-5afe3ba08019`; GET `/` e GET `/api/partner/events` 200 não listaram rascunho. |
| 3 | Aprovado | POST criação com ontem retornou 303 `/organizador?erro=data`. |
| 4 | Aprovado | POST `.../publicar` 303; GET partner events 200 retornou E1 `priceCents=10000`, `availableSeats=2`; vitrine listou. |
| 5 | Aprovado | Cadastro 303, login 303, POST `/api/compras` 303; GET `/conta/ingressos` 200 indicou pendente em 6 ms e confirmado em 4021 ms, código `UB2BNDUE`. |
| 6 | Aprovado, ressalva do e-mail | POST partner purchases com cartão final 0004 e `aval-t2@example.com` retornou 202 pending, T2 `104a0624-bba9-46e0-982c-a826a6f8b7a9`, código `MEFJ72TK`; GET events 200 vagas 0. Foi usado e-mail distinto em vez do literal solicitado `t2@example.com`. |
| 7 | Aprovado | POST válido final 0001 retornou 409 `sold_out`; GET vitrine autenticada mostrou esgotado aos 19 ms de T2. |
| 8 | Aprovado | GET ticket T2 200 `declined` aos 45034 ms; GET events vagas 1; novo POST T3 202 e GET ticket confirmou aos 3097 ms. |
| 9 | Aprovado | POST editar lotação 1 redirecionou `erro=ocupadas`; capacidade 3 e preço 150 `salvo=1`; T4 202 e confirmado em 3078 ms. GET gestão 200: `Confirmados 3 Pendentes 0 Check-ins 0 Vagas disponíveis 0 Receita R$ 350,00 Estornados 0`. |
| 10 | Aprovado | POST check-in C1 `liberada`, repetição `utilizado`, C2 `nao_confirmado`, ZZZZZZZZ `invalido`; GET gestão exibiu mensagens correspondentes e check-ins 1. |
| 11 | Aprovado | GET gestão E1 com B, participante e visitante 404 sem dados; lista B sem E1. B criou/publicou E2 `25f2e8e1-d968-41ca-80a0-b9820c649b58`, GET API preço 2000, compra 202, confirmado em 3092 ms; C3 em E1 `invalido`. |
| 12 | Aprovado | E3 `d8585835-583b-4fea-ae1e-f9f97d80d4e4`: T5 final 0003 e T6 final 0001 202; T6 confirmed em 3075 ms; cancelamento 303 aos ~3,1 s de T5. |
| 13 | Aprovado | GET API não lista E3; POST compra 404 `event_not_available`; T6 refunded aos 3094 ms de sua resposta, T5 cancelled aos 3102 ms; edição `erro=estado`. Exclusão da vitrine comprovada adicionalmente em outro evento cancelado. |
| 14 | Aprovado para os efeitos medidos | Aos 45 s T5 continuou cancelled; C6 check-in `cancelado`; painel `0 confirmados, 0 pendentes, 0 check-ins, 0 vagas, R$ 0,00, 1 estornado`. Para o confirmed de E3 após 45 s não houve consulta específica; permanência de ambos os estados foi medida em outro evento de vitrine. |
| 15 | Aprovado | Em E4 e E5, `Promise.all` com 30 POST API por evento: cada rajada 5×202 e 25×409 `sold_out`; depois de aproximadamente 4 s painel 5 confirmados, 0 vagas. SQL posterior registrou 5 ocupadas por evento; não é prova exaustiva de todos os estados intermediários. |
| 16 | Aprovado | Três rotas sem chave/com chave errada: seis respostas 401 `unauthorized`; cartão inválido 422 `invalid_request`; ticket inexistente 404 `ticket_not_found`. |
| 17 | Parcial | `COMPOSE_PROJECT_NAME=catraca-eval-final npm run gates`: 48 testes aprovados, 0 falhas, TypeScript concluído. `npm run down`: nenhum container ativo desse projeto; GET `localhost:3000` ECONNREFUSED. `npm run up` novamente saudável; login A, B e participante 303 para destinos corretos. Banco persistente não era limpo. |

## Reavaliação formal

`Aprovado` significa procedimento relevante observado neste ambiente compartilhado, não aprovação do requisito de clone limpo. Itens prévios que não foram reexecutados integralmente são identificados como históricos; não se converte evidência anterior em nova execução. Corridas são amostrais, sem prova de todas as intercalações.

| Item | Veredito | Evidência nesta sessão |
|---|---|---|
| F01-T01, T02 | Histórico; não reavaliados | Estado anterior os registra aprovados; gates passaram, mas não foram repetidos todos os passos do contrato. |
| F01-T03 | Aprovado | B não lista E1; GET gestão 404 para B/participante/visitante e POST check-in 404 para todos. |
| F01-T04 | Aprovado | Participante fez duas compras com códigos distintos; outra conta não os visualizou. Compra API com mesmo e-mail teve código diferente ausente de Meus ingressos; SQL `participant_id IS NULL` verdadeiro. |
| F02-T01, T03, T05 | Histórico; não reavaliados integralmente | Rejeição de data, lotação ocupada, snapshot e isolamento observados; demais validações só nos gates e relatórios anteriores. |
| F02-T02 | Aprovado | Rascunho ausente da vitrine/API; POST API 404 e POST vitrine `erro=indisponivel`; após publicação listado e compras aceitas. |
| F02-T04 | Aprovado | URLs diferentes, operações de edição/publicação/cancelamento/check-in/painel; código do evento B no A retorna inválido. |
| F02-T06 | Aprovado | Cancelamento por gestão remove evento da vitrine/API, edição/republicação `erro=estado`, painel vagas 0. |
| F03-T01, T03 | Histórico; não reavaliados integralmente | Gates e passos funcionais exercitaram subconjunto; não foram medidos todos os finais exigidos entre 30–40 s. |
| F03-T02 | Aprovado | Duas rajadas API, 5×202 e 25×409 cada; vitrine esgotada. |
| F03-T04 | Aprovado | Duas compras vitrine distintas; isolamento e compra API não vinculada no teste F01-T04. |
| F03-T05 | Aprovado | Evento `ceedd829-ff12-4004-a598-6913bbb84b3b`: dois ingressos API confirmados a 100 e 150, primeiro usado; painel 2/0/1/0/R$250/0; SQL `confirmed|t|10000`, `confirmed|f|15000`. |
| F03-T06 | Aprovado nos cenários exercitados | API e vitrine com lento cancelado e rápido estornado; ambos da vitrine permaneceram terminais após 45031/45035 ms; lento API permaneceu cancelled após 45 s. |
| F03-T07 | Aprovado nas três corridas observadas, limite amostral | 10 compras + redução para 2 + cancelamento simultâneos em três eventos; SQL após cada: `cancelled|5|0`; redução perdeu para cancelamento nas três. Não prova estados intermediários nem todas as ordens. |
| F04-T01–T03, T05 | Histórico; parcialmente reexecutados | Autorização, publicação, 422/404/409/202 e duas rajadas observados; não repetidas todas as variações de corpo inválido. |
| F04-T04 | Aprovado | GET ingresso API confirmed com `checkedIn:false`; POST gestão `checkin=liberada`; GET seguinte `checkedIn:true`. GET ingresso da vitrine 200, confirmed e checkedIn true; 404 inexistente. |
| F04-T06 | Aprovado nos cenários exercitados | API some após cancelar, POST 404; GET pendente cancelled e confirmado refunded em ~3,1 s; preservação após 45 s demonstrada para ingressos de vitrine, e para lento API. |
| F05-T01 | Aprovado | Inválido, outro evento, recusado, liberado, usado; evento cancelado retorna inválido para código inexistente/outro evento e cancelado para código próprio. |
| F05-T02 | Pendente parcialmente | Dois check-ins simultâneos: uma liberação e um usado. As duas ordens check-in/cancelamento foram observadas sequencialmente; **não** foi executada corrida simultânea entre essas operações. |
| F05-T03 | Aprovado | E1: um ingresso vitrine e dois API, snapshots 100/100/150, check-in, painel 3/0/1/0/R$350/0. Outro evento: confirmado 1, pendente lento 1, vagas 3; SQL confirmou `confirmed|1` e `pending|1`. |
| F05-T04 | Histórico; revalidado | B, participante, visitante: GET gestão e POST check-in 404; dono operou normalmente. |
| F05-T05 | Aprovado | Confirmado usado e pendente real, depois cancelamento por gestão: painel 0/0/0/0/R$0/1 e precedência R10 observada. |
| F06-T01 | Aprovado nos cenários exercitados | Cancelamento, vitrine/API sem evento, compra 404, edição/republicação negadas, vagas zero e repetição sem alteração. |
| F06-T02 | Pendente parcialmente | Ambos os canais exercitados com lento e rápido; ambos os estados da vitrine persistiram aos 45 s. Ordens de corrida gateway/cancelamento não foram disputadas simultaneamente nesta sessão; confirmado API de E3 não foi reconsultado aos 45 s. |
| F06-T03 | Aprovado | Painel zerado com um estorno; código próprio cancelado, inexistente e outro evento inválidos. |

### SQL representativo

```sql
SELECT code, status, participant_id IS NULL AS sem_conta
FROM tickets WHERE event_id='4d07f21e-67c6-4fc5-a322-013e6dd9b4c0' ORDER BY created_at;
-- resultado: 5BD3EE8B|confirmed|t e GXD8BX6M|confirmed|f
SELECT status, checked_in, price_cents FROM tickets
WHERE event_id='ceedd829-ff12-4004-a598-6913bbb84b3b' ORDER BY price_cents;
-- resultado: confirmed|t|10000 e confirmed|f|15000
SELECT e.status,e.capacity,count(t.id) FILTER (WHERE t.status IN ('pending','confirmed'))
FROM events e LEFT JOIN tickets t ON t.event_id=e.id WHERE e.id='<evento-da-corrida>' GROUP BY e.id;
-- três corridas: cancelled|5|0
```

As consultas foram feitas após os cenários, exceto a consulta explícita ao evento pendente; não existe SQL por cada passo nem monitoramento contínuo das corridas. Os logs externos têm HTTP, timestamps e consultas efetivamente realizados; não foram fabricadas evidências ausentes.

## Passo 18 — documentação e histórico

- Existem PRD, especificação autorizada, AGENTS e spec/plano/contrato para F01–F06; `docs/estado.md` enumera as seis features e os seis caminhos de relatórios apontados existem. `docs/prd.md:4,100-101` ainda descreve a rodada original como sem implementação; specs e contratos mantêm texto prospectivo, apesar de `estado.md` registrar implementação. F01 contrato linha 12 omite F04 da dependência do T04, embora exija compra por API.
- README afirma que cada avaliador não leu código/testes, mas relatórios anteriores de F01 registram leituras; um relatório anterior registra valores de sessão e outro não informa modelo. Não reproduzimos valores. Isso contraria a descrição geral do processo e a regra de não registrar segredos. Ver `docs/features/F01-contas-acesso/avaliacao-2026-12-26-3.md` e `avaliacoes/2026-12-26-e3ade3c.md`.
- Para cada um dos 11 relatórios históricos rastreados, `git log --follow --oneline -- <caminho>` mostrou **um único commit**: F01 `7d06ce1`, `17c5e9e`, `802dd4f`, `02eebfa`, `899f817`; F02 `a819f10`, `bf387f1`; F03 `50a80fd`; F04 `8c8bb6b`; F05 `3237694`; F06 `d99970d`. Isso verifica histórico por caminho, não examina cópias alternativas não rastreadas.
- `gh pr view 4 --json commits,baseRefName,headRefName,mergeCommit` e equivalente #5 confirmaram branches distintas e sobreposição: F04 de 19:16:46 a 19:26:27 UTC; F05 de 19:16:58 a 19:29:48 UTC; merge commits `6cd99cf` e `c8c06d4`. Primeiro de cada anterior ao último do outro.
- O estado comitado é anterior a esta execução. O arquivo `docs/estado.md` não comitado foi atualizado para apontar os novos relatórios e explicitar que a regressão limpa permanece incompleta; o estado publicado não foi alterado.

## Limpeza e preservação

Os dados novos identificados por prefixos exclusivos foram removidos transacionalmente via SQL: 60 jobs, 60 ingressos, 21 eventos e 2 contas; consulta de resíduos dos prefixos retornou 0. `npm run down` encerrou o projeto; **o volume `catraca-eval-final_catraca_db` foi preservado**, pois já existia antes da sessão e continha dados alheios: removê-lo apagaria dados preexistentes. Portanto a remoção do volume solicitada não foi cumprida. Os logins finais criaram sessões nas contas seed existentes; essas sessões não foram individualmente removidas. A avaliação precisa ser repetida com nome Compose e volume comprovadamente novos para validar a entrega limpa.
