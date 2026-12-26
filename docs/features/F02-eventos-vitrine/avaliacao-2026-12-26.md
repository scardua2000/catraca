# Avaliação independente — F02 Eventos e vitrine

- Data: 2026-12-26.
- Commit avaliado: `3fae64871033aeb0ba1dd5669a11fb2ca8c27212`, branch `feature/f02-eventos`, árvore limpa antes da avaliação.
- Avaliador: aXet.code, modelo GPT-6.1 Terra; contexto independente da implementação. Não foram consultados relatórios anteriores nem o histórico da implementação.
- Veredito geral: **pendente de integração**. Dos seis itens do contrato: **2 passaram, 0 falharam, 4 pendentes**. Os itens cruzados não são aprovados mesmo quando suas partes exercitáveis passaram.
- Ambiente: `npm run up` terminou com banco e web `Healthy`, build e TypeScript concluídos; `npm run gates` terminou com 16 testes aprovados, zero falhas, e `tsc --noEmit` concluído. São evidências complementares, não substitutos dos testes HTTP abaixo. `npm run down` terminou com web, init, banco e rede removidos; volume preservado.

## Procedimento e identificação

As chamadas foram feitas com Node.js `fetch` real para `http://127.0.0.1:3000`, usando `redirect: 'manual'`, cabeçalho `Origin` igual à origem e formulário `application/x-www-form-urlencoded` nos POSTs. O script foi executado na raiz com `node <<'NODE'` e usou a forma `fetch(base + path, {method, headers, body: new URLSearchParams(data), redirect: 'manual'})`; GETs usaram a mesma função sem corpo. Cookies de sessão foram mantidos em memória e não são reproduzidos aqui. As credenciais dos três usuários de seed foram usadas sem registrar senha ou cookie. Os logins `POST /api/auth/entrar` retornaram HTTP 303 e `Location: /organizador` para A e B e `/conta` para participante.

Dados-base submetidos por A: `name=F02-A-1798310437923`, `location=Local F02 A`, `startsAt=2099-06-10T12:00`, `capacity=2`, `price=100,00`. Identificador criado por A: `533f409b-c4db-4895-86eb-cb5eaf64f04a` (abaixo, **AID**). B criou `F02-B-1798310437923`, local `Local F02 B`, mesmo instante, capacidade e preço, identificador `d27f9547-6058-45c5-a851-25af3b42b808` (**BID**). Nos comandos abaixo, `<AID>` e `<BID>` substituem esses identificadores; `<campos-base>` são os dados-base acima.

## F02-T01 — Passou

- Comando: `POST /api/organizador/eventos` como A, com `<campos-base>`, substituindo individualmente os campos abaixo. Todas as respostas foram HTTP 303, com o `Location` e efeito indicados:

| Alteração | Location retornado | Efeito |
|---|---|---|
| `name=` | `/organizador?erro=nome` | rejeitado |
| `location=` | `/organizador?erro=local` | rejeitado |
| `startsAt=2000-01-01T12:00` | `/organizador?erro=data` | rejeitado |
| `capacity=0` | `/organizador?erro=lotacao` | rejeitado |
| `capacity=1.5` | `/organizador?erro=lotacao` | rejeitado |
| `price=0` | `/organizador?erro=preco` | rejeitado |
| `price=-1` | `/organizador?erro=preco` | rejeitado |

- Comando: `POST /api/organizador/eventos` como A com `<campos-base>` válidos. Saída: HTTP 303, `Location: /organizador/eventos/<AID>?criado=1`. `GET /organizador/eventos/<AID>` como A: HTTP 200, nome, preço `R$ 100,00`, estado `Rascunho`, formulários de editar e publicar presentes.
- Comando: `POST /api/organizador/eventos/<AID>/editar` como A com cada uma das sete alterações da tabela e os demais campos válidos. Todas retornaram HTTP 303, `Location: /organizador/eventos/<AID>?erro=<código>`, com códigos respectivamente `nome`, `local`, `data`, `lotacao`, `lotacao`, `preco`, `preco`. Um `GET` posterior da gestão retornou HTTP 200, nome original, data `2099-06-10 12:00 UTC` e preço original. A comparação literal automatizada `Lotação: 2` retornou `false` porque o HTML do React intercala comentários entre rótulo e valor, não por uma capacidade errada; a capacidade inicial de 2 também foi observada nas duas vagas da vitrine após publicação.

## F02-T02 — Pendente de integração F03/F04

- Parte F02 exercitável passou: antes da publicação, `GET /` como visitante e participante retornou HTTP 200 e a busca pelo nome único de A deu `false` para ambos.
- Comando: `POST /api/organizador/eventos/<AID>/publicar` como A. Saída: HTTP 303, `Location: /organizador/eventos/<AID>?publicado=1`.
- Comando: `GET /` como visitante e participante. Ambos HTTP 200; buscas pelo nome único, `R$ 100,00` e `2 vagas` retornaram `true` após publicar. Os únicos eventos criados pela avaliação foram A e B; B permaneceu rascunho.
- GET de parceiro e negação/aceitação de compra não foram executados: exigem F04 e F03. Permanecem **pendentes, não aprovados**.

## F02-T03 — Pendente de integração F03

- Parte sem compra real: como A, `POST /api/organizador/eventos/<AID>/editar` no evento publicado com `<campos-base>` e `capacity=0` retornou HTTP 303, `Location: /organizador/eventos/<AID>?erro=lotacao`; com `price=0`, HTTP 303, `?erro=preco`. Com `capacity=3` e `price=150,00`, HTTP 303, `?salvo=1`.
- `GET /organizador/eventos/<AID>` como A: HTTP 200, estado `Publicado` e detalhe renderizado `Preço: R$ 150,00 | Lotação: 3 | Vagas ocupadas: 0`. `GET /` como visitante: HTTP 200, elemento `<li>` do evento A contendo `R$ 150,00` e `3 vagas`. A busca inicial literal `Lotação: 3` também deu `false` devido aos comentários intercalados do React; o trecho HTML foi inspecionado em chamada posterior.
- Comando de confirmação: `docker compose exec -T db psql -U catraca -d catraca -c "SELECT name, status, capacity, price_cents, starts_at AT TIME ZONE 'UTC' AS inicio_utc FROM events WHERE name LIKE 'F02-%-1798310437923' ORDER BY name;"`. Saída: A `published | 3 | 15000 | 2099-06-10 12:00:00`; B `draft | 2 | 10000 | 2099-06-10 12:00:00`. HTTP não aplicável à consulta SQL.
- Dois ingressos ocupantes por compra real, rejeição de redução abaixo da ocupação e snapshots de compras anteriores/posteriores dependem de F03; não foram comprovados e permanecem **pendentes, não aprovados**. O teste automatizado com ingressos não substitui esta integração real.

## F02-T04 — Pendente de integração F05/F06

- Parte F02 exercitável passou: `POST /api/organizador/eventos` como B retornou HTTP 303 e `Location: /organizador/eventos/<BID>?criado=1`. `GET /organizador/eventos/<AID>` como A e `GET /organizador/eventos/<BID>` como B retornaram HTTP 200, nomes próprios e formulários de editar e publicar; URLs diferentes. Isolamento também foi exercitado em T05.
- Cancelamento, check-in, painel e teste de ingresso de outro evento exigem F05/F06: não executados, **pendentes, não aprovados**.

## F02-T05 — Passou

- `GET /organizador` como A: HTTP 200, nome de A presente e de B ausente. Como B: HTTP 200, nome de B presente e de A ausente.
- `GET /organizador/eventos/<AID>` como B: HTTP 404, sem nome de A; `POST /api/organizador/eventos/<AID>/editar` e `POST /api/organizador/eventos/<AID>/publicar` como B: ambos HTTP 404, sem alteração autorizada.
- Para participante e visitante, respectivamente: `GET /organizador`, `GET /organizador/eventos/<AID>`, `POST /api/organizador/eventos/<AID>/editar` e `POST /api/organizador/eventos/<AID>/publicar` retornaram todos HTTP 404; nome de A ausente nas respostas de gestão. A publicação posterior por A funcionou e confirmou que as tentativas anteriores não publicaram o rascunho.

## F02-T06 — Pendente de integração F06

- Cancelar evento publicado, remoção da vitrine, bloqueio de edição/republicação e vagas zero não foram executados porque dependem de F06. HTTP e efeito observável: não aplicáveis nesta execução. **Pendente, não aprovado.**
