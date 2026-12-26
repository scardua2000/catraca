# F04 — API de parceiros: especificação

Fonte: `../../prd.md`, P01–P05, I04, I05, I11. Implementada; estado e relatórios em `../../estado.md`.

Implementar três rotas HTTP sob `/api/partner`, com chave de desenvolvimento documentada no README e validação de `X-Api-Key` anterior a qualquer validação de rota. GET events retorna somente publicados não cancelados com campos fixos; POST purchases valida JSON/e-mail/cartão, então disponibilidade do evento e então capacidade exatamente nessa ordem, devolvendo os códigos e envelopes do PRD; GET tickets retorna os campos fixos de qualquer canal e 404 quando ausente. IDs são strings opacas. Nenhuma cópia de regras de estoque/gateway: usar serviço transacional F03; catálogo de F02 e estados F06 são a única fonte de verdade. Evitar dependência de implementação F05.
