# Segunda avaliação final da main — 2026-12-26

- Commit avaliado: `6853c3b1da39d77925f6266d7c35624ab3aeaaca` (`git rev-parse HEAD`), em `C:/tmp/catraca-eval-2d0c1be7`.
- Avaliador: aXet.code, GPT-6.1 Terra. Não implementei a versão avaliada. Esta sessão recebeu instruções persistentes do projeto e possui contexto da avaliação anterior na conversa; portanto **não é literalmente uma sessão de contexto vazio**. Antes do fluxo apenas README do clone foi lido; depois, contratos e estado; somente no passo 18, relatórios e histórico. Revisão documental complementar por agente separado. Cookies em qualquer evidência: `[REDACTED]`; nenhuma senha é registrada.
- **Veredito funcional: aprovado nos cenários executados**, incluindo as corridas amostrais. **Veredito estrito do procedimento: incompleto** porque a sessão não tinha contexto vazio, não há SQL individual em todos os passos, e não foi demonstrada interlevação simultânea do gateway e cancelamento na ordem vencedora do gateway para o canal vitrine (nessa ordem observou-se confirmação antes do POST; ver F06-T02). Isso não comprova defeito do produto.
- Projeto Compose: `catraca-eval-2d0c1be7`, escolhido aleatoriamente. Antes de subir, os três comandos e suas saídas integrais estão abaixo; nenhuma linha contém o nome escolhido ou seu prefixo. O projeto local `catraca` foi derrubado por solicitação do usuário, preservando seu volume; nenhum outro projeto foi derrubado ou removido.
- O volume `catraca-eval-2d0c1be7_catraca_db` não existia no levantamento; `npm run up` o criou às 20:28:48 UTC e o init reportou `Schema inicial e seed aplicados.`. Antes de qualquer login, SQL retornou `accounts=3`, `events=0`, `tickets=0`, `gateway_jobs=0`, `sessions=0`; papéis 2 organizadores e 1 participante. O banco nasceu novo, vazio de dados de negócio e com seed recém-aplicada.
- Todos os comandos npm e Docker Compose no clone usaram `COMPOSE_PROJECT_NAME=catraca-eval-2d0c1be7`. Node `fetch` usou `redirect:'manual'`, `Origin` da aplicação em todos POSTs, e sessões separadas. Cartões em logs são apenas finais ou valores inválidos de teste; nenhum cookie ou senha foi gravado. Logs originais desta execução: `C:/tmp/catraca-eval-2d0c1be7-flow.log`, `C:/tmp/catraca-eval-2d0c1be7-formal.log`, `C:/tmp/catraca-eval-2d0c1be7-boundary.log`; scripts Node de mesmo prefixo com sufixos `-flow.mjs`, `-formal.mjs`, `-boundary.mjs` documentam comandos e parâmetros. Esses arquivos de evidência estão fora do clone.

## Levantamento antes da subida

```text
$ docker compose ls -a
NAME                STATUS                  CONFIG FILES
catraca             exited(1), running(1)   C:\src\catraca\compose.yaml
nestjs-project      exited(7)               C:\src\mba-ia-greenfield-project\nestjs-project\compose.yaml
pfm-monorepo        exited(1)               /mnt/c/src/pfm-monorepo/docker-compose.yml

$ docker volume ls
DRIVER    VOLUME NAME
local     1e4e9190e9489a851c8db6c10cb2cd0ef07f323b1d22047f5b712e9a7afad51b
local     5b634c8762dd64652f561fe82b59bc01e02596aa25f47b5e0a4228d11914c317
local     06f3ed03df1c8cef22828b451c497a8462f4b70fcd054a8411b2c2e8999cb018
local     61cc38ac9d9c2f9d2de1588efdb34244b0c52408267b678d424433479d6306d5
local     441a4cf5400aa64a390e265bf35d32c12bfb0506e5882401321be98f2458d4b1
local     620b6ab5d55e2389aa4f2d4f75542b62a0e769cb2bf10d47f450648b9648a2fa
local     13056885c8db0fdc37f426a385513f29d5169a60062706b507a2d276eb97a15c
local     a24a7504a88e6c5a8c47baf187d4e3ca7e9c55557bcc2db0c634b230feb8ac08
local     aec6568f20aa572ab143e7305f1f4eec771e0dcceaac3029f06c945e55b68db4
local     b7dd39cd7e149a3900ea84acf3d22df083d19deb0934930e54ac8fe040690137
local     ba03a4126eb35a571b97911cf061a46ecd30bfac30c7c7cc8795c401acee7559
local     c4204f20a11b505c50309caf6ca7328de95a31aa41f15afefa33feb45254294a
local     catraca-eval-final_catraca_db
local     catraca_catraca_db
local     catraca_validation_backup_20c6511
local     ee2a1a17f6f5b49bc82a5bbf83efd93de627d14264d9f38c44983e1b82738efd
local     nestjs-project_redis-data
local     nestjs-project_storage-data
local     pfm-monorepo_pfm_pgdata

$ docker ps -a
CONTAINER ID   IMAGE                                     COMMAND                  CREATED         STATUS                     PORTS      NAMES
acacbed0d0cb   catraca-init                              "docker-entrypoint.s…"   5 minutes ago   Exited (0) 5 minutes ago              catraca-init-1
426475bc3689   postgres:17-alpine                        "docker-entrypoint.s…"   9 minutes ago   Up 9 minutes (healthy)     5432/tcp   catraca-db-1
086afd025c41   streamtube-nestjs-dev                     "docker-entrypoint.s…"   19 hours ago    Exited (137) 5 hours ago              nestjs-project-nestjs-api-1
7cad9042daa3   streamtube-nestjs-dev                     "docker-entrypoint.s…"   19 hours ago    Exited (1) 5 hours ago                nestjs-project-video-worker-1
04234adcda29   pgsty/silo:RELEASE.2026-12-16T00-00-00Z   "sh /storage-init.sh"    23 hours ago    Exited (0) 6 hours ago                nestjs-project-storage-init-1
2d3f25a9c0ef   axllent/mailpit                           "/mailpit"               23 hours ago    Exited (0) 5 hours ago                nestjs-project-mailpit-1
d64a1d2fdf63   postgres:17                               "docker-entrypoint.s…"   23 hours ago    Exited (0) 5 hours ago                nestjs-project-db-1
1dd0cbf767ac   redis:7-alpine                            "docker-entrypoint.s…"   23 hours ago    Exited (0) 5 hours ago                nestjs-project-redis-1
1fe6ebdf3640   pgsty/silo:RELEASE.2026-12-16T00-00-00Z   "/usr/bin/docker-ent…"   23 hours ago    Exited (0) 5 hours ago                nestjs-project-storage-1
7130d669db06   postgres:17-alpine                        "docker-entrypoint.s…"   4 weeks ago     Exited (0) 5 days ago                 pfm-postgres
```

## Fluxo 1–17

Tempos contados desde a resposta da compra. SQL abaixo usa `docker compose exec -T db psql -U catraca -d catraca`; ausência de consulta por passo está explicitada, não inferida.

| # | Veredito | Comando e evidência HTTP/SQL |
|---|---|---|
| 1 | Aprovado | `npm run up`, GET `/` 200, três logins seed 303. SQL inicial 3 contas e zero eventos/ingressos/jobs/sessões. |
| 2 | Aprovado | POST `/api/organizador/eventos` 303 criou E1 `4c3a12f1-e035-4bc0-9547-5e40979e4ace`, lotação 2 e R$100. GET `/` e GET `/api/partner/events` 200 não o listaram. SQL `SELECT name,status,capacity,price_cents FROM events WHERE id='<E1>'` → `draft|2|10000`. |
| 3 | Aprovado | POST criar com data de ontem 303 `erro=data`; sem SQL específico. |
| 4 | Aprovado | POST `.../publicar` 303; GET `/` 200 contém E1, GET partner events 200 `availableSeats=2, priceCents=10000`; sem SQL específico. |
| 5 | Aprovado | POST cadastro 303, login 303, POST `/api/compras` 303; GET Meus ingressos 200 pendente aos 10 ms, confirmado aos 2941 ms, C1 `XJRLQ222`; SQL posterior no passo 6 confirmou o ingresso. |
| 6 | Aprovado | POST `/api/partner/events/<E1>/purchases`, `buyerEmail=t2@example.com`, final 0004: 202 pending, T2 `c2c60ae5-bd10-4590-aa6c-150ba6fcfa9a`, C2 `6JQUG5RK`; GET API vagas 0. SQL `SELECT status,count(*) ... GROUP BY status` → `confirmed|1`, `pending|1`. |
| 7 | Aprovado | POST compra final 0001 409 `sold_out`; GET vitrine participante mostrou `Ingressos esgotados` aos 21 ms de T2; SQL de passo 6 confirmou ocupação. |
| 8 | Aprovado | GET T2 200 declined aos 45025 ms, API vagas 1; POST T3 202, GET confirmed aos 2916 ms. Sem SQL específico. |
| 9 | Aprovado | POST editar para 1 → 303 `erro=ocupadas`; preço R$150/lotação 3 → `salvo=1`; T4 202 e confirmed até 5 s. GET painel: confirmados 3, pendentes 0, check-ins 0, vagas 0, receita R$350, estornados 0. SQL agrupou os snapshots e estados. |
| 10 | Aprovado | POST check-in C1 `liberada`, repetição `utilizado`, C2 `nao_confirmado`, ZZZZZZZZ `invalido`; GET painel check-ins 1. Sem SQL específico. |
| 11 | Aprovado | B não listou E1; GET gestão como B, participante seed e visitante 404 sem dados. B criou/publicou E2 `309db61f-0ead-43b9-b206-e93af8aec6ed`, API 200 preço 2000 e uma vaga; compra 202 confirmou, C3 em E1 `invalido`. Sem SQL específico. |
| 12 | Aprovado | E3 `8fe382e7-5df3-4f52-a01d-c09197c9b3d3`, POST API lento T5 202 e rápido T6 202; GET T6 confirmed; POST cancelar 303 aos 2939 ms de T5. |
| 13 | Aprovado | GET vitrine e GET API 200 sem E3; POST compra 404 `event_not_available`; GET T5 cancelled e T6 refunded em menos de 10 s; edição `erro=estado`. SQL `GROUP BY status` → `cancelled|1`, `refunded|1`. |
| 14 | Aprovado | GET T5 `cancelled` aos 45039 ms, GET T6 `refunded` aos 45037 ms; check-in C6 `cancelado`; GET painel 0/0/0/0/R$0/1. SQL do passo 13; sem nova consulta SQL aos 45 s. |
| 15 | Aprovado | `Promise.all` com 30 POSTs por evento novo E4 e E5, final 0001: cada um 5×202 e 25×409. GET painel após ~3,8 s 5 confirmados e 0 vagas; SQL confirmou cinco `confirmed` em cada e GET API `availableSeats=0`. |
| 16 | Aprovado | GET eventos, POST compra e GET ticket, sem chave/com chave inválida: 6×401 `unauthorized`; cartão `123` 422 `invalid_request`; ID inexistente 404 `ticket_not_found`. Sem SQL específico. |
| 17 | Aprovado | `npm run gates`: 49 testes passaram, nenhum falhou, TypeScript sem erro. `npm run down`: `docker ps` do projeto vazio, porta 3000 `ECONNREFUSED`; `npm run up` saudável, login A/B/participante 303. |

## Reavaliação de itens parciais e históricos

| Item | Veredito | Evidência |
|---|---|---|
| F01-T01 | Aprovado | POST cadastro com campo `role=organizer` 303; login 303, `/conta` 200, `/organizador` 404; SQL da conta nova `role=participant`. POST logout 303 e reapresentação da sessão antiga `[REDACTED]` resultou em 307 para entrada. |
| F01-T02 | Aprovado | `npm run seed` duas vezes, ambas `Schema inicial e seed aplicados`; SQL `GROUP BY email,role` mostra exatamente 1 por cada conta seed. Logins A, B e participante funcionaram após reinício. |
| F02-T01 | Aprovado | Criação e edição com nome/local vazios, data passada, lotação 0/fracionária, preço 0/negativo retornaram 303 com `erro=nome/local/data/lotacao/preco`; criação válida 303, SQL evento permaneceu `draft|5|10000`. |
| F03-T01 | Aprovado | POST vitrine com cartão curto, longo e contendo letra → `erro=cartao`; SQL zero ingressos. Cartão válido retornou 303 antes do gateway, SQL `pending|1`, vagas 5→4; rascunho `erro=indisponivel`. |
| F03-T03 | Aprovado | Cinco POSTs API 202 com finais 0001, 0002, 0003, 0004 e 0005. GET tickets mediu respectivamente confirmed 2659 ms, declined 2655 ms, confirmed 32029 ms, declined 32025 ms, declined 2645 ms. Vagas 10→5 pendentes→8; SQL final 2 confirmed/3 declined. |
| F04-T01 | Aprovado | Três rotas com chave ausente e errada: 6×401 `unauthorized`, POST com JSON inválido também. |
| F04-T02 | Aprovado | GET eventos 200 omitiu rascunho/cancelado e listou E1 publicado com os campos, preço e vagas; passo 4 e cancelamento E3. |
| F04-T03 | Aprovado | JSON malformado, e-mail ausente, cartão ausente, e-mail malformado e cartão inválido: todos 422 `invalid_request`, tanto para rascunho quanto ID inexistente; corpos válidos para inexistente/rascunho/cancelado 404 `event_not_available`, lotado 409, disponível 202 pending. SQL `participant_id IS NULL` → true. |
| F04-T05 | Aprovado | Duas rajadas independentes E4/E5 5×202 e 25×409; GET API vagas zero e SQL cinco ocupantes em cada. |
| F05-T02 | Aprovado nas seis corridas observadas | Seis eventos novos com ingresso confirmado antes do disparo; `Promise.all` de POST check-in e POST cancelar. Três resultados `liberada` + `refunded/checkedIn=true`; três `cancelado` + `refunded/checkedIn=false`. SQL confirmou os seis. Duas chamadas de check-in simultâneas no mesmo ingresso retornaram uma liberada e uma utilizado. Ensaios amostrais não demonstram todas as intercalações. |
| F06-T02 | Pendente para prova estrita de simultaneidade da ordem gateway-primeiro na vitrine | Nos dois canais, cancelamento agendado em ~2300 ms observou pending→cancelled; aos ~3200 ms observou confirmed→refunded; ambos estados permaneceram em GET aos 45 s. O POST dos 3200 ms ocorreu **após** observar confirmação, portanto prova ordem, não disputa simultânea. Ensaios adicionais com POST aos 2460–2580 ms produziram API pending→refunded em ~2512 ms (gateway ganhou durante a janela) e API/vitrine pending→cancelled; nenhuma vitrine teve gateway comprovadamente vencedor dentro da disputa. T5/T6 do fluxo, ambos API, foram reconsultados aos 45 s. |

## Passo 18 — verificação documental

- PRD, enunciado, AGENTS, spec/plano/contrato F01–F06 e relatórios existem; os seis caminhos de `docs/estado.md` existem. A documentação ainda contém referências de estágio anterior: `docs/features/F02-eventos-vitrine/spec.md:5` e `docs/features/F03-compra-gateway/contrato.md:17-29` descrevem integração futura, embora F04/F06 estejam integradas. `docs/estado.md` não classifica T03/T05 de F02 como histórico tão explicitamente quanto seu relatório mais recente. O relatório anterior é um registro histórico e não foi reescrito.
- `docs/estado.md:23` afirma remoção de contas relacionadas a sessões históricas, mas relatório F01 anterior também registra valores de sessão seed; sua invalidação integral não é demonstrada pela documentação. Há também senhas registradas em relatórios históricos F01. Valores sempre `[REDACTED]` nesta avaliação; não foram alterados relatórios imutáveis.
- `git log --follow --oneline -- <caminho>` em cada um dos 18 relatórios rastreados (incluindo o final anterior) mostrou exatamente um commit por caminho: `197cba3`; F01 `7d06ce1`, `17c5e9e`, `802dd4f`, `02eebfa`, `d4fd075`, `899f817`; F02 `a819f10`, `bf387f1`, `d681699`; F03 `50a80fd`, `f4193f7`; F04 `8c8bb6b`, `61af213`; F05 `3237694`, `7b80429`; F06 `d99970d`, `013dbd8`.
- `gh pr view 4 --json commits,baseRefName,headRefName,mergeCommit` e equivalente PR 5: F04 19:16:46–19:26:27 UTC; F05 19:16:58–19:29:48 UTC. Primeiro de cada é anterior ao último do outro; branches diferentes, merges `6cd99cf` e `c8c06d4`.

## Limpeza

Antes da remoção, SQL contou 30 eventos, 43 ingressos, 43 jobs e 5 contas neste banco exclusivo. `COMPOSE_PROJECT_NAME=catraca-eval-2d0c1be7 docker compose down -v` removeu containers, rede e volume, apagando os dados da avaliação. Listas posteriores por label de containers e volumes vazias; `docker compose ls -a --filter name=catraca-eval-2d0c1be7` sem linhas; `docker volume inspect catraca-eval-2d0c1be7_catraca_db` retornou `no such volume`; porta 3000 `ECONNREFUSED`. O erro de `inspect` é a confirmação esperada da inexistência.
