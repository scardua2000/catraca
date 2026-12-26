# Estado do projeto

Data inicial: 2026-12-26. Fundação, F01, F02 e F03 implementadas. F01 concluída nos itens próprios; F02 com 3 itens aprovados e 3 pendentes de integração; F03 com 2 itens aprovados e 5 pendentes de integração. F04 a F06 ainda não foram implementadas.

| Feature | Wave | Status | Relatório mais recente |
|---|---:|---|---|
| F01 Contas e acesso | 1 | Concluída nos itens próprios; 2 itens cross-feature pendentes | [avaliacao-2026-12-26-4.md](features/F01-contas-acesso/avaliacao-2026-12-26-4.md) |
| F02 Eventos e vitrine | 2 | Implementada; 3 itens aprovados (T01, T03, T05), 3 pendentes de integração (T02, T04, T06) | [avaliacao-2026-12-26-2.md](features/F02-eventos-vitrine/avaliacao-2026-12-26-2.md) (reavalia só T02 e T03; T01 e T05 constam em [avaliacao-2026-12-26.md](features/F02-eventos-vitrine/avaliacao-2026-12-26.md)) |
| F03 Compra e gateway | 3 | Implementada; 2 itens aprovados (T01, T03), 5 pendentes de integração (T02, T04, T05, T06, T07) | [avaliacao-2026-12-26.md](features/F03-compra-gateway/avaliacao-2026-12-26.md) |
| F04 API de parceiros | 4 | Especificada; implementação pendente | — |
| F05 Check-in e painel | 4 | Especificada; implementação pendente | — |
| F06 Cancelamento e estorno | 5 | Especificada; implementação pendente | — |

Mudança de estado: F02-T03 passou a aprovado após compras reais da F03 (lotação abaixo das ocupadas rejeitada, aumento e novo preço aceitos, snapshots preservados). Nenhum item da F01 mudou de estado, portanto não há relatório novo na pasta da F01: F01-T03 (I01/I06) depende de F05 e F01-T04 (I02) depende de F04; a parte de compras reais e isolamento entre participantes foi exercitada na F03-T04.

F02 pendentes: T02 (GET de parceiros: F04), T04 (cancelar, check-in e painel: F05/F06) e T06 (cancelamento: F06). F03 pendentes: T02 e T04 (canal API: F04), T05 (painel, API e check-in: F04/F05), T06 (cancelamento e gateway tardio: F06) e T07 (corrida com cancelamento: F06). A wave paralela (F04 e F05) está planejada, sem alegação de execução.
