# F02 — Eventos e vitrine: especificação

Fonte: `../../prd.md`, E01–E04, I01, I03, I04, I07, I09. Implementada; estado e relatórios em `../../estado.md`.

Eventos têm proprietário, nome, instante UTC, local, capacidade inteira, preço em centavos e estado `draft`/`published`/`cancelled`. Validar dados no servidor em criação e edição, inclusive data futura e preço positivo. Publicação apenas de rascunho válido; vitrine pública somente publicados. Gestão em URL própria, com operações de edição, publicação, cancelamento, check-in e painel, sujeitas à autorização F01. F03 fornece contagem transacional de ocupação; editar capacidade adquire lock do evento antes da contagem. Preço na compra é snapshot do ingresso. Serviços para consulta pública e autorizada têm filtros explícitos; o adaptador de cancelamento foi concluído pela F06.
