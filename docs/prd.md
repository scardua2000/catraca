# PRD — Catraca

## Objetivo e origem
Venda local de ingressos para eventos pequenos, integrando vitrine, compras, gateway simulado, check-in, painel, API de parceiros e cancelamento. Fonte autorizada: `enunciado-especificacao.md`, uma reescrita do desafio; não se afirma que seja o texto original da plataforma. O PRD nasceu como especificação; as features F01–F06 foram implementadas depois, e o estágio real e os relatórios de avaliação estão em `docs/estado.md`.

## Atores e estados
Visitante consulta a vitrine; participante cadastra-se, autentica-se e compra; organizadores provisionados por seed gerenciam somente seus eventos; parceiro usa chave de API. Eventos: `draft`, `published`, `cancelled`. Ingressos: `pending`, `confirmed`, `declined`, `cancelled`, `refunded`; check-in é booleano independente. Valores são inteiros em centavos e datas são instantes UTC.

## Features, interfaces e dependências
| ID / feature | Provê | Consome | Depende |
|---|---|---|---|
| F01 Contas e acesso | identidade, sessão, papéis, autorização e seed de usuários | persistência e configuração locais | — |
| F02 Eventos e vitrine | gestão por proprietário, publicação, vitrine e consulta de eventos | identidade/autorização F01 | F01 |
| F03 Compra e gateway | serviço único de ingressos, ocupação, histórico próprio, processamento assíncrono | F01, eventos e preços F02 | F01, F02 |
| F04 API de parceiros | endpoints e autenticação `X-Api-Key` | catálogo F02, compras/ingressos F03 | F02, F03 |
| F05 Check-in e painel | operação por evento e agregados multicanal | autorização F01, gestão F02, ingressos F03 | F01, F02, F03 |
| F06 Cancelamento e estorno | cancelamento atômico, transições e proteção contra resposta tardia | gestão F02, compras/gateway F03, API F04, operação e painel F05 | F02, F03, F04, F05 |

A divisão reúne compra da vitrine e gateway em F03 para que os dois canais reutilizem uma única regra de capacidade. Cancelamento fica após as integrações para validar o efeito completo sobre API, check-in e painel; F04 e F05 não dependem entre si.

## Grafo e waves
Setas apontam do provedor ao consumidor. A mesma seta consta como critério cross-feature na seção seguinte.

```text
F01 → F02, F03, F05
F02 → F03, F04, F05, F06
F03 → F04, F05, F06
F04 → F06
F05 → F06
```

- Wave 1: F01.
- Wave 2: F02.
- Wave 3: F03.
- Wave 4: F04 e F05 **em paralelo real**, após F03 estabilizar as interfaces de eventos e ingressos. Cada uma em branch/worktree e PR próprios; F04 altera adaptadores da API de parceiros e F05 a gestão/check-in/painel, sem dependência de código uma da outra. Primeiro commit de cada PR anterior ao último commit do outro; preservar links/evidências no README. A integração e testes multicanal ocorrem após ambos os merges; não alegar paralelismo antes da evidência.
- Wave 5: F06 após integração de F04 e F05.

## Critérios de aceite por feature
IDs estáveis; todos devem ser observados na execução, não apenas por inspeção de código. Critérios cross-feature abaixo são adicionais.

### F01 — Contas e acesso
- A01: participante cadastra nome, e-mail e senha; entra, sai e não recebe privilégios de organizador.
- A02: seed reexecutável cria dois organizadores distintos e um participante; não cria organizadores por cadastro público.
- A03: visitante e participante não acessam área de organização; organizador B não lista nem lê/opera eventos de A, inclusive por URL direta (R13).

### F02 — Eventos e vitrine
- E01: criar/editar exige nome, início futuro, local, lotação inteira >= 1 e preço > 0; data passada é rejeitada (R01).
- E02: evento nasce rascunho; só publicado e não cancelado aparece na vitrine e aceita compra (R02).
- E03: alteração de lotação abaixo de pendentes + confirmados é rejeitada, aumento é aceito e alteração de preço só afeta compras posteriores (R03, R05).
- E04: cada evento tem URL própria de gestão com edição, publicação, cancelamento, check-in e painel (R04).

### F03 — Compra e gateway
- C01: cartão sem exatamente 16 dígitos é rejeitado antes da criação; cada compra da vitrine cria exatamente um ingresso `pending`, ocupando uma vaga e respondendo sem esperar o gateway (R06).
- C02: vagas ocupadas = pendentes + confirmados; disponíveis = lotação − ocupadas; lotação nunca é excedida, mesmo sob concorrência; ao esgotar, vitrine mostra `Ingressos esgotados` (R05, R07).
- C03: simulador final 0001/0002 aprova/recusa em 2–5 s; 0003/0004 aprova/recusa em 30–40 s; outros finais recusam em 2–5 s. Aprovação confirma; recusa libera vaga (R08).
- C04: ingresso possui código único; participante visualiza apenas seus ingressos com evento, status e código (R09).

### F04 — API de parceiros
- P01: as três rotas exigem `X-Api-Key`; ausente ou inválida resulta 401 `{"error":"unauthorized"}`.
- P02: `GET /api/partner/events` retorna 200 e array apenas de publicados não cancelados, com `id`, `name`, `startsAt`, `priceCents`, `availableSeats` (R02, R05).
- P03: `POST /api/partner/events/{eventId}/purchases`, após autenticação, valida nesta ordem: corpo/e-mail/cartão inválido → 422 `invalid_request`; evento indisponível → 404 `event_not_available`; sem vaga → 409 `sold_out`; sucesso → 202 com `ticketId`, `code`, `status: "pending"`. Cada ingresso é desvinculado de conta participante (R06, R07).
- P04: `GET /api/partner/tickets/{ticketId}` retorna `ticketId`, `code`, `eventId`, `status`, `checkedIn` de qualquer canal; inexistente → 404 `ticket_not_found`.
- P05: em duas rodadas independentes, cada evento novo com lotação 5 recebe 30 compras API simultâneas: exatamente 5 respostas 202 e 25 respostas 409 `sold_out`; ocupação nunca ultrapassa 5 (R07).

### F05 — Check-in e painel
- O01: gestão recebe código e aplica primeira condição verdadeira: inexistente/outro evento → `Ingresso inválido para este evento`; evento cancelado → `Evento cancelado`; não confirmado → `Ingresso não confirmado`; já utilizado → `Ingresso já utilizado`; demais → `Entrada liberada`. Em evento cancelado a mensagem pode substituir o campo; se houver campo, respeitar ordem (R10).
- O02: painel por evento soma ambos os canais: confirmados incluem os usados; pendentes; check-ins são confirmados usados; vagas seguem R05; receita soma preços históricos dos confirmados; estornados conta `refunded` (R05, R12).
- O03: apenas organizador proprietário pode consultar e operar check-in e painel, inclusive por URL direta (R13).

### F06 — Cancelamento e estorno
- X01: proprietário cancela evento publicado de modo irreversível; ele sai da vitrine/API, para vendas e não pode ser editado nem republicado; cancelado tem zero vagas (R02, R05, R11).
- X02: em até 10 s, confirmados viram `refunded` e pendentes `cancelled`; respostas de gateway posteriores não alteram tais estados terminais (R11).
- X03: painel do evento cancelado mostra confirmados, pendentes, check-ins, vagas e receita zerados e estornados igual aos ingressos estornados; check-in respeita R10 (R10, R12).

## Critérios cross-feature por dependência
| ID | Dependência | Aceite integrado |
|---|---|---|
| I01 | F01 → F02 | A cria evento; B não o lista nem acessa seus dados pela URL; visitante e participante também não acessam gestão (R13). |
| I02 | F01 → F03 | participante autenticado compra na vitrine e somente ele visualiza ingresso próprio; compra API sem conta não aparece em outra conta (R09). |
| I03 | F02 → F03 | rascunho não aceita compra; publicado aceita; mudança de preço e de capacidade respeita ingressos existentes (R02, R03). |
| I04 | F02 → F04 | API exclui rascunho e lista evento publicado com preço e vagas atuais (R02, R05). |
| I05 | F03 → F04 | compra API cria ingresso no mesmo domínio da vitrine, ocupa vaga imediatamente e pode ser consultada; 30 concorrentes respeitam capacidade (R05–R07). |
| I06 | F01 → F05 | somente proprietário autenticado usa check-in/painel; outros papéis e outro organizador são negados (R13). |
| I07 | F02 → F05 | check-in/painel são associados ao evento da URL; código de outro evento é inválido e nenhum dado de outro evento vaza (R04, R10). |
| I08 | F03 → F05 | ingressos dos dois canais entram no painel e check-in; receita soma preço histórico, sem excluir confirmados usados (R09, R12). |
| I09 | F02 → F06 | cancelar publicado remove da vitrine, proíbe edição/republicação e força vagas zero (R02, R05, R11). |
| I10 | F03 → F06 | cancelamento transforma pendente/confirmado e impede que o gateway tardio altere `cancelled`/`refunded` (R11). |
| I11 | F04 → F06 | após cancelar, evento some da API, compra responde 404 `event_not_available` e consultas de ingressos dos dois canais refletem estados finais (R11). |
| I12 | F05 → F06 | após cancelar, painel reflete estornos e demais métricas zeradas; check-in observa precedência R10 (R10, R12). |

## Decisões técnicas e garantia
- Node.js LTS com TypeScript, aplicação web Next.js (interface e rotas HTTP), PostgreSQL e Docker Compose; toda a execução, inclusive worker, em containers. Node/Docker/Git são os únicos pré-requisitos locais. Compose é o plugin Docker; sem runtime ou banco instalado no host. Escolha reduz ferramentas e permite uma única origem para UI e API. Comandos exatos planejados constam em `AGENTS.md` e só existirão quando implementados.
- Banco mantém `events` e `tickets`, preço em centavos capturado no ingresso e código único por constraint. A ocupação é contagem de `pending` + `confirmed`, nunca um valor calculado fora da transação para decidir venda.
- PostgreSQL: em transação `READ COMMITTED`, toda mutação que altera ocupação, lotação ou cancelamento adquire primeiro `SELECT ... FOR UPDATE` da mesma linha de evento e, após obter o lock, lê estado, lotação e ocupação em comandos subsequentes. Cria ingresso e trabalho do gateway na mesma transação; edição de capacidade, resultado do gateway e cancelamento respeitam a mesma ordem evento → ingresso/trabalho. Lock serializa operações por evento; cada decisão vê commits anteriores, preservando `ocupadas <= lotação` por indução. Não usar contagem antes do lock nem outros caminhos de escrita sem essa disciplina. Rollback libera lock e desfaz ingresso/trabalho. Validar com duas rajadas de 30 em eventos novos e testes de corrida entre compra, edição, gateway e cancelamento.
- Gateway simulado: após validação, persistir na mesma transação ingresso `pending` e job durável com resultado derivado do final do cartão e `due_at` (2,5 s para rápido e 32 s para lento); não persistir cartão integral. Responder após commit sem aguardar worker. Worker Node separado reclama jobs de forma segura e os retoma após reinício; transação com lock de evento e atualização condicional somente se ingresso ainda `pending` e evento `published`; job concluído de forma idempotente. Cancelamento bloqueia o mesmo evento, altera evento e ingressos atomicamente e invalida trabalhos pendentes: se o gateway ganhar o lock primeiro, cancelamento transforma confirmação em estorno; se cancelar ganhar, resposta tardia não muda estado. Se o processo/banco estiver indisponível, prazos de parede não são garantidos; avaliador deve manter serviços disponíveis. Não inventar chamada externa nem guardar dados de cartão.

## Fora de escopo
Deploy, gateway real, e-mail/notificações, app mobile, refinamento visual, cadastro de organizador, múltiplos ingressos por compra, assentos marcados, cancelamento/transferência pelo participante e atualização em tempo real. Recarregar é suficiente; fluxos de data consideram pelo menos um dia de margem.

## Processo e conclusão
Harness: subir de clone limpo com seed em um comando; derrubar todos os serviços; gates automatizados; seed idempotente com duas contas organizadoras e uma participante. O README registra URLs, credenciais e chave de teste, mapa e PRs. Avaliação independente por agente em contexto separado para cada feature e regressão na main final: relatórios novos imutáveis após commit, data, commit avaliado, ferramenta/modelo, veredito e evidências por item; correção exige novo relatório. `docs/estado.md` é a fonte de status. A implementação, os PRs, os testes de produto e as avaliações constam no repositório; `docs/estado.md` informa o que foi comprovado e o que segue pendente.
