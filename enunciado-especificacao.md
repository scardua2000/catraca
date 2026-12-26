# Catraca — especificação reescrita

## Contexto e objetivo
Produto de venda de ingressos para eventos pequenos. O problema central é integração: compra, check-in, cancelamento, painel e concorrência precisam funcionar em conjunto, não apenas isoladamente. Começar do zero e entregar em repositório público no GitHub: produto funcional subindo com um comando; PRD com features, dependências, waves e critérios, inclusive cross-feature; spec, plano e contrato por feature; relatórios de avaliação independentes; arquivo de estado; harness mínimo com subir/derrubar/gates, seed e AGENTS.md; ao menos uma wave paralela integrada por PRs; README com execução e mapa de artefatos. Esforço de referência: 8–12 horas incluindo agentes.

## Atores
- Visitante sem login: vê vitrine.
- Participante: cadastra-se com nome, e-mail e senha; entra/sai; compra; vê os próprios ingressos.
- Organizador: contas somente via seed; cria e opera apenas os próprios eventos.
- Parceiro: sistema externo autenticado por chave na API.

## Status do ingresso
UI/API: pendente/`pending` aguardando gateway; confirmado/`confirmed` aprovado; recusado/`declined` recusado; cancelado/`cancelled` estava pendente no cancelamento do evento; estornado/`refunded` estava confirmado no cancelamento. Check-in não é status: campo API `checkedIn`.

## Regras R01–R13
- R01: evento possui nome, início (data/hora), local, lotação inteira mínima 1 e preço em reais >0. Início deve ser futuro na criação e edição.
- R02: evento nasce rascunho. Somente publicado e não cancelado aparece na vitrine/API de parceiros e aceita compras.
- R03: lotação nunca abaixo das vagas ocupadas definidas em R05. Novo preço só afeta compras posteriores.
- R04: cada evento tem URL própria de gestão para editar, publicar, cancelar, check-in e painel.
- R05: ocupadas = pendentes + confirmados. Disponíveis = lotação − ocupadas; evento cancelado tem 0 disponíveis.
- R06: cada compra é um ingresso, pela vitrine ou API. Nasce pendente, ocupa vaga imediatamente e responde sem aguardar gateway.
- R07: sem vaga, vitrine mostra "Ingressos esgotados" no lugar da compra ou como resposta; API retorna `sold_out`. Ocupadas jamais excedem lotação, inclusive sob concorrência. Pesquisar/provar a garantia concorrente faz parte do desafio.
- R08: aprovação do gateway confirma; recusa marca recusado e libera vaga.
- R09: cada ingresso tem código único para check-in. Em "Meus ingressos", participante vê evento, status e código de cada compra própria.
- R10: check-in na gestão recebe código. Aplicar primeira condição verdadeira nesta ordem e mostrar exatamente: código inexistente ou de outro evento → "Ingresso inválido para este evento"; evento cancelado → "Evento cancelado"; ingresso não confirmado → "Ingresso não confirmado"; já utilizado → "Ingresso já utilizado"; demais casos → "Entrada liberada". Em evento cancelado, a mensagem de cancelamento pode substituir o campo; se campo existir, vale a ordem.
- R11: organizador pode cancelar evento publicado; irreversível. Sai da vitrine/API, para vendas, não pode editar nem republicar. Em até 10s, confirmados viram estornados e pendentes viram cancelados. Resposta tardia do gateway não altera nenhum deles.
- R12: painel soma vitrine+API: Confirmados = confirmados inclusive com check-in; Pendentes = pendentes; Check-ins = confirmados já utilizados; Vagas disponíveis conforme R05; Receita = soma dos valores pagos dos confirmados usando preço vigente em cada compra; Estornados = estornados.
- R13: organizador só vê/opera eventos próprios, inclusive por URL direta de outro organizador. Participante e visitante não acessam área do organizador.

## Gateway simulado padrão
Cartão deve ter 16 dígitos; formato inválido rejeita antes de criar ingresso. Pelo final: 0001 aprova em 2–5s; 0002 recusa em 2–5s; 0003 aprova em 30–40s; 0004 recusa em 30–40s; qualquer outro final recusa em 2–5s. Exemplo válido de aprovação rápida: 4000000000000001.

## API de parceiros — contrato fixo
Toda rota exige header `X-Api-Key` com chave documentada no README. Ausente/inválida: HTTP 401 e `{"error":"unauthorized"}`. IDs são strings em formato livre.

1. `GET /api/partner/events` → 200, array apenas de publicados não cancelados. Item: `id`, `name`, `startsAt`, `priceCents`, `availableSeats` conforme R05.
2. `POST /api/partner/events/{eventId}/purchases`, JSON `buyerEmail` e `cardNumber` → 202 com `ticketId`, `code`, `status:"pending"`. Após autenticação, validar nesta ordem: corpo inválido/campo ausente/e-mail malformado/cartão sem 16 dígitos → 422 `{"error":"invalid_request"}`; evento inexistente/rascunho/cancelado → 404 `{"error":"event_not_available"}`; sem vaga → 409 `{"error":"sold_out"}`.
3. `GET /api/partner/tickets/{ticketId}` → 200 com `ticketId`, `code`, `eventId`, `status`, `checkedIn`, para ingresso de qualquer canal. Inexistente → 404 `{"error":"ticket_not_found"}`.
Compras API não vinculam conta de participante, mas contam igualmente para lotação, painel, check-in e cancelamento.

## Requisitos de processo/artefatos
1. PRD: mínimo 5 features com ID; declarar provides/consumes de cada uma; grafo de dependências e waves, com ao menos uma wave de 2+ features; critérios por feature; para cada dependência, ao menos um critério cross-feature provando integração; citar R01–R13 cada uma em ao menos um critério; seção fora de escopo.
2. Por feature: spec com decisões técnicas, plano em etapas e contrato exercitável pelo avaliador, incluindo pré-requisitos de ambiente, itens verificáveis por comando/efeito observável e mapeamento de cada critério do PRD para ao menos um item. Cada critério cross-feature deve estar em ao menos um contrato das features envolvidas. Formato livre.
3. Harness: um comando sobe tudo de clone limpo com seed e nenhum passo extra; um derruba tudo iniciado; um roda gates incluindo testes automatizados e passa na main; seed cria dois organizadores e um participante, é idempotente/reexecutável sem erro; credenciais e chave parceiro no README; padrão usa gateway simulado sem chave real; `AGENTS.md` na raiz contém comandos, regras e mapa; arquivo específico da ferramenta, se houver, aponta para ele.
4. Waves/paralelismo: implementar na ordem das waves; ao menos uma wave com 2+ features simultâneas, cada uma em branch/worktree ou equivalente, integradas à main por PRs. Prova pelos commits dos PRs no GitHub, mesmo após squash/branch apagada: primeiro commit de cada PR da wave anterior ao último commit dos outros.
5. Avaliação independente: implementador não avalia. Agente com contexto separado avalia cada feature contra contrato; cada avaliação gera relatório novo e imutável após commit, com data, commit avaliado, ferramenta/modelo e veredito por item com evidência (comando, HTTP, screenshot). Falha volta para correção e nova avaliação até relatório mais recente aprovar tudo. Regressões posteriores são detectadas pelo fluxo do avaliador na main final.
6. Estado: arquivo de formato livre, por feature, com status e caminho do relatório mais recente; deve refletir a realidade na entrega.

## Tecnologias/restrições
Agente: Claude Code, Codex, Gemini CLI ou Cursor, podendo combinar. Git/GitHub com PRs e Docker. Stack livre, mas máquina avaliadora só tem Linux/macOS, Docker, Git e Node.js LTS; runtime além de Node deve rodar em container. Windows: usar WSL.

## Fora de escopo
Deploy/ambiente além do local; gateway real, e-mail e notificações; app mobile e qualidade visual/design; cadastro de organizador pelo produto; mais de um ingresso por compra, mapa de assentos, cancelamento/transferência pelo participante; tempo real (recarregar basta); fuso horário livre, pois fluxo usa datas com ao menos um dia de folga.

## Critérios de aceite obrigatórios
Ambiente/harness: clone limpo sobe acessível com seed por um comando; derrubar e subir novamente funciona inclusive seed; derrubar encerra portas/containers do projeto; gates passam na main e executam testes; modo simulado vende sem chave de pagamento; AGENTS.md contém comandos/mapa e arquivo da ferramenta aponta para ele.
Produto: rascunho fora de vitrine/API e publicado dentro; passado rejeitado; reduzir lotação abaixo de ocupadas rejeitado e aumentar aceito; compra vitrine nasce pendente, confirma em até 5s com final 0001 e aparece em Meus ingressos com evento/status/código; pendente ocupa vaga e recusa libera; esgotado na UI e 409 `sold_out` na API; em duas rodadas, evento novo lotação 5 com 30 compras API simultâneas gera exatamente cinco 202 e vinte e cinco 409; receita usa preço de cada compra; check-in retorna mensagens exatas R10; cancelado sai vitrine/API, compra API 404 `event_not_available`, não edita; após cancelamento, confirmados→estornados e pendentes→cancelados em até 10s e permanecem após gateway; números do painel batem; isolamento R13 por lista e URL direta, incluindo participante/visitante.
API: três rotas conforme campos/status/erros; sem/com chave inválida 401 `unauthorized`; compras API contam em lotação/painel/check-in/cancelamento.
Especificação: PRD mínimo 5 features/IDs, provides/consumes, grafo, waves com uma 2+, fora de escopo; critério cross-feature por dependência; R01–R13 citadas; spec/plano/contrato por feature e mapeamentos completos, incluindo cross-feature.
Avaliação/estado: relatório por feature com data/commit/ferramenta/modelo/vereditos/evidências; mais recente aprova tudo; nenhum relatório alterado após commit criador; estado lista todas concluídas e caminhos existentes.
Paralelismo/entrega: wave 2+ em branches simultâneas, PRs mergeados/listados no README e timestamps de commits provando sobreposição; README completo conforme Entregável.

## Fluxo do avaliador reescrito
Variáveis: `$WEB` produto, `$API` API, `$KEY` chave, contas seed organizador A/B e participante.
1. Clonar em pasta vazia e executar subida do README; produto acessível em `$WEB`, seed carregada, sem passo extra.
2. A cria E1 lotação 2, R$100, data no mês seguinte, sem publicar. Deslogado, vitrine e `GET $API/api/partner/events` com chave não mostram E1.
3. A tenta evento com data de ontem; criação rejeitada.
4. Publicar E1; aparece vitrine/API com `availableSeats=2`, `priceCents=10000`; guardar `$E1`.
5. Criar participante novo pela UI e comprar E1 com 4000000000000001. Em Meus ingressos: pendente e, recarregando, confirmado em até 5s; guardar código C1.
6. Comprar E1 via API com final 0004 e e-mail t2@example.com. Resposta 202 pending; guardar `$T2`/C2. Listagem mostra `availableSeats=0`.
7. Antes de 30s do passo 6, nova compra API final 0001 retorna 409 `sold_out`; vitrine mostra esgotado ao participante.
8. Após 45s do passo 6, consultar `$T2`: `declined`; E1 volta a `availableSeats=1`. Comprar via API final 0001 (T3); em até 5s `confirmed`.
9. A tenta lotação 1: rejeitado. Altera preço para R$150 e lotação 3: aceito. Compra API final 0001 (T4) e aguarda confirmação. Painel E1: Confirmados 3, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$350, Estornados 0.
10. Check-in E1: C1 libera; C1 novamente já utilizado; C2 não confirmado; ZZZZZZZZ inválido. Painel Check-ins=1. Copiar URL de gestão.
11. B não vê E1 na lista nem dados pela URL direta (ID na URL não conta). B cria/publica E2 lotação 1/R$20, obtém ID pela API, compra final 0001 e guarda C3. Participante seed e visitante também não veem dados pela URL. Como A, C3 no check-in de E1 é inválido para este evento.
12. A cria/publica E3 lotação 5/R$50, guarda `$E3`, mantém gestão aberta. Compra API final 0003 (`$T5`) e logo final 0001 (`$T6`, C6). Aguarda T6 confirmed e cancela E3 antes de 30s da compra T5.
13. E3 some vitrine/API; compra API 404 `event_not_available`. Em até 10s T6 `refunded`, T5 `cancelled`; gestão não permite editar.
14. Após 45s de T5, continua `cancelled`. Check-in C6 retorna evento cancelado ou mensagem substitui campo. Painel E3: Confirmados 0, Pendentes 0, Check-ins 0, Vagas 0, Receita R$0, Estornados 1.
15. A cria/publica E4 lotação 5/R$10, guarda `$E4`, dispara 30 compras API simultâneas com e-mails distintos e final 0001. Resultado exato: cinco 202, vinte e cinco 409. Em até 10s painel Confirmados 5/Vagas 0. Repetir em E5 novo com mesmo resultado.
16. Três rotas sem header e com chave errada: 401 `unauthorized`. Compra com cardNumber 123: 422 `invalid_request`. Ticket inexistente: 404 `ticket_not_found`.
17. Gates passam. Derrubar: nenhuma porta aberta responde e nenhum container do projeto roda. Subir novamente sem erro; credenciais seed funcionam.
18. Pelo mapa README, conferir PRD, spec/plano/contrato, relatórios, estado, AGENTS.md e PRs paralelos contra critérios. Relatório imutável aparece em um único commit no histórico Git do caminho. Falha em qualquer verificação 1–17 torna entrega incompleta, independentemente dos relatórios.

## Entregável/README
Repositório público GitHub, tudo na main. README deve conter: como rodar (pré-requisitos e comandos subir/derrubar/gates); endereços `$WEB`/`$API`; credenciais A/B/participante seed e chave parceiro; mapa de PRD, pasta de cada feature com spec/plano/contrato/relatórios, estado, AGENTS.md e links dos PRs paralelos; decisões de stack e justificativa, garantia R07 sob concorrência, implementação da resposta assíncrona do gateway e isolamento da avaliação. Um projeto por repositório; PRs paralelos permanecem visíveis, branches podem ser apagadas após merge.

## Dicas operacionais
Atraso do gateway pode ser configurável em testes locais, desde que padrão do avaliador siga os tempos acima. Repetir rajada concorrente várias vezes em eventos novos. Após último merge, rodar fluxo inteiro na main a partir de clone limpo.
