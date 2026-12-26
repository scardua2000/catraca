# Avaliação independente — F06 cancelamento e estorno

- **Data:** 2026-12-26.
- **Commit avaliado:** `c7b22b26007cf2ec2cde1d54343b43813403877e` (`c7b22b2`).
- **Ferramenta/modelo:** aXet.code / GPT-6.1 Terra, sessão de avaliação independente; sem implementação nesta sessão.
- **Fontes lidas:** somente `README.md` e `docs/features/F06-cancelamento-estorno/contrato.md`. Não foram lidos código, testes ou relatórios anteriores.
- **Veredito geral:** **aprovado para os cenários F06 especificados e exercitados nesta integração**. Não é aprovação genérica das outras features, nem da regressão integral da main. Não foram constatadas falhas funcionais nos cenários executados. Limitações e erro operacional sem efeito funcional estão abaixo.

## Ambiente e procedimento

`git fetch` terminou com sucesso. `git worktree add --detach ../catraca-eval-f06 c7b22b2` criou uma worktree separada; `git rev-parse HEAD` devolveu o hash completo acima e `git status --porcelain` estava vazio antes da execução. A worktree principal permaneceu na branch `feature/f06-cancelamento`.

A porta 3000 estava disponível. Existia `catraca-db-1` de outro projeto, que não foi alterado. Para isolar completamente o banco, foi definido `COMPOSE_PROJECT_NAME=catraca-eval-f06-20261226-c7b22b2`, criando rede, contêineres, imagens e volume exclusivos. Foram removidas do ambiente `GATEWAY_FAST_MS` e `GATEWAY_SLOW_MS`, antes de `npm run up`. Build, TypeScript, seed e healthchecks terminaram com sucesso. SQL confirmou `due_at - created_at` de **2,50 s** para gateway rápido e **32,00 s** para lento. Não se fez teste com tempos reduzidos.

As chamadas foram feitas com `fetch` do Node 26, `redirect: 'manual'`, `Origin: http://localhost:3000` nos POSTs, sessões distintas de A, B e participante, visitante sem sessão, e a chave da API indicada no README. Foram usados formulários obtidos das páginas HTTP e JSON da API. Consultas foram executadas por `docker compose exec -T db psql -U catraca -d catraca`, sempre no projeto isolado. Senhas, cookies e números de cartão completos não foram registrados. `performance.now()` mediu os intervalos a partir do recebimento da resposta da compra, exceto onde explicitado de outro modo.

Uma primeira tentativa de iniciar o script de chamadas falhou antes de qualquer chamada HTTP por erro na extração da chave do README; a tentativa foi corrigida e todos os cenários a seguir foram executados. Uma falha de conexão interrompeu a sessão depois da execução principal; o estado do Compose e dos dados foi conferido, os testes adicionais foram concluídos e a limpeza ocorreu normalmente.

## F06-T01 — aprovado

Evento `c8b5654e-df53-48d1-a84b-4e7821cab2e2`, capacidade 5: criação e publicação responderam HTTP 303. Antes do cancelamento seu nome constava no HTML da vitrine e seu ID no `GET /api/partner/events`. O POST do proprietário em `/api/organizador/eventos/{id}/cancelar` respondeu 303 com `?cancelado=1`.

- Após cancelar, nome ausente da vitrine e ID ausente da listagem da API.
- `POST /api/partner/events/{id}/purchases`, com JSON válido, respondeu **404** `{"error":"event_not_available"}`.
- `POST /api/compras` pela sessão do participante respondeu **303** para `/?erro=indisponivel`.
- POST de edição e POST de republicação responderam **303** com `?erro=estado`; segundo cancelamento também respondeu **303** com `?erro=estado`.
- Gestão HTTP 200 indicou **Estado: Cancelado**, **Vagas disponíveis 0** e **Vagas ocupadas 0**. Consulta `SELECT status, capacity, (SELECT count(*) FROM tickets WHERE event_id=events.id AND status IN ('pending','confirmed')) FROM events WHERE id='…'` retornou `cancelled|5|0` após as tentativas. A capacidade armazenada permanece 5; as vagas disponíveis exibidas são zero.
- Teste adicional: cancelar o rascunho `13222135-2ad1-419f-b3a9-a25aedc8cea7` respondeu 303 `?erro=estado`; SQL confirmou `draft`.

## Isolamento — aprovado

Antes do cancelamento legítimo do evento acima, B, participante e visitante tentaram, cada um, `POST /api/organizador/eventos/{id}/cancelar` e `GET /organizador/eventos/{id}` diretamente. Todas as seis respostas foram **404**; após cada par a consulta `SELECT status FROM events WHERE id='…'` retornou `published`. A sessão do proprietário conseguiu então cancelar normalmente. Estas evidências abrangem o cenário solicitado, não uma auditoria exaustiva de autorização.

## F06-T02 — aprovado

Nos dois eventos abaixo, capacidade 5, a primeira compra usou cartão de final `0003`, a segunda final `0001`. Ambas nasceram `pending`. O ingresso rápido foi observado `confirmed` antes do cancelamento; o cancelamento ocorreu antes de 30 s da resposta da compra lenta. O `GET /api/partner/tickets/{ticketId}` sempre respondeu HTTP 200 nas verificações de estado.

| Canal | Evento | Primeira compra lenta | Segunda compra rápida | Confirmação rápida desde resposta lenta | Cancelamento desde resposta lenta | Estados após cancelamento | Leitura tardia desde resposta lenta |
|---|---|---|---|---:|---:|---|---:|
| API | `eca97f6b-d079-4963-ba0a-e51bdd9834c1` | `02453d22-37fb-45d4-b83e-ba0916f64024`, HTTP 202 | `7f8d9f8b-48ad-4f21-87e7-6162260c0563`, HTTP 202 | 2.829 ms | 2.836 ms, HTTP 303 `?cancelado=1` | `cancelled`, `refunded`, lidos em 8 ms após resposta do cancelamento | 46.054 ms, mesmos estados |
| Vitrine | `a9a691a7-6b3a-410c-bc36-8ac7bb745275` | `a02ad6ed-1370-4a2c-923a-0f8c00c02294`, HTTP 303 `?comprado=1` | `a83fb408-11aa-407c-a21a-06b912c9f10f`, HTTP 303 `?comprado=1` | 2.993 ms | 3.001 ms, HTTP 303 `?cancelado=1` | `cancelled`, `refunded`, lidos em 161 ms após resposta do cancelamento | 46.015 ms, mesmos estados |

Os IDs das compras de vitrine foram obtidos via SQL após cada resposta, e seus estados verificados também pela API de parceiro. A consulta agrupando `tickets.status`, `count(*)` e `count(gateway_jobs.completed_at)`, ligada por `ticket_id`, retornou em cada evento `cancelled|1|1` e `refunded|1|1`, tanto logo após cancelar quanto depois de 45 s.

### Ordens de resultado e cancelamento

- **Cancelamento primeiro, janela do gateway rápido:** na API, evento `2aa4b81e-468d-4f23-80a7-43466bbb0047`, compra HTTP 202, cancelamento HTTP 303 a 2.328 ms da resposta; ticket `19ccf5b1-953d-44f7-88d1-d612887b44de` ficou `cancelled` imediatamente e aos 4.537 ms. Na vitrine, evento `2e84b59c-5aac-433b-a63e-97452dc7f5e0`, compra HTTP 303, cancelamento HTTP 303 a 2.494 ms; ticket `01dee10d-2195-4c40-a3f6-8149f7dedf5b` ficou `cancelled` imediatamente e aos 4.707 ms. Em ambos, SQL retornou `cancelled|t` para estado e job concluído.
- **Resultado primeiro, cancelamento imediatamente após confirmação observada:** na API, evento `cd1aa2d8-e32c-498f-9c88-6da53e380224`, compra HTTP 202, ticket `4ec4daf7-018e-4398-be40-c387b5ea67af` confirmado aos 2.621 ms, cancelamento HTTP 303 aos 2.629 ms, e `refunded` imediatamente e aos 3.644 ms. Na vitrine, evento `d0b75541-3dbd-4dff-82fe-c0751439f89a`, compra HTTP 303, ticket `57a727af-5952-427e-810a-abe724f8c752` confirmado aos 2.619 ms, cancelamento HTTP 303 aos 2.627 ms, e `refunded` imediatamente e aos 3.805 ms. SQL retornou `refunded|t` nos dois casos.

Essas execuções demonstram os dois resultados em uma janela próxima ao prazo padrão, mas não instrumentam os locks ou a ordem exata dos commits; não constituem prova de todas as intercalações concorrentes.

## F06-T03 — aprovado

Nos dois eventos F06-T02, `GET /organizador/eventos/{id}` como A respondeu HTTP 200 e apresentou **Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 0,00 e Estornados 1**.

Em cada um deles, `POST /api/organizador/eventos/{id}/checkin` com o código do ingresso estornado respondeu HTTP 303 `?checkin=cancelado`; o GET seguinte exibiu **Evento cancelado** na área de check-in. Usando código inexistente e, separadamente, código pertencente ao evento `f5d4ef80-156f-40a6-9c52-60ae089c2beb`, o POST respondeu 303 `?checkin=invalido` e o GET seguinte exibiu **Ingresso inválido para este evento**. O aviso geral de evento cancelado também permanece na página, independentemente do resultado específico do check-in.

## Limitações e integrações

As integrações de conta, eventos, vitrine, compra, gateway simulado, API de parceiro, painel e check-in necessárias aos cenários acima foram exercitadas em conjunto; a aprovação está restrita aos efeitos efetivamente medidos aqui. Não há outro item F06 do contrato fornecido que dependa de feature indisponível nesta execução; qualquer integração futura não exercitada fica **pendente de integração**, não aprovada. Não foram executados `npm run gates` nem lidos testes, para preservar a independência e a restrição de não ler testes/código. O build incluído em `npm run up` executou TypeScript com sucesso. Não houve teste em navegador real nem regressão integral da main; esses resultados não são inferidos.

## Limpeza e preservação

No banco isolado, uma transação SQL apagou, nessa ordem, **9 jobs, 9 ingressos e 10 eventos** com nomes da avaliação. Contagens subsequentes retornaram zero eventos e zero ingressos API de avaliação. Não foram criadas contas de teste; sessões e dados da seed existiam apenas no volume isolado, que foi removido após `npm run down`. Contêineres e rede do projeto isolado foram removidos, assim como suas três imagens exclusivas. `docker ps` ainda listava o `catraca-db-1` preexistente.

A worktree inicialmente limpa adquiriu somente arquivos não rastreados em `.axet-code/tmp/node-compile-cache/` durante a execução. A remoção normal da worktree foi recusada pelo Git por esse cache; após verificar que eram os únicos não rastreados, `git worktree remove --force ../catraca-eval-f06` a removeu. `git worktree list --porcelain` confirmou somente a worktree principal. Não houve commit nem push.
