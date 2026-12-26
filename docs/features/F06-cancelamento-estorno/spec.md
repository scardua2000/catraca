# F06 — Cancelamento e estorno: especificação

Fonte: `../../prd.md`, X01–X03, I09–I12. Implementada; estado e relatórios em `../../estado.md`.

Cancelamento requer proprietário e evento publicado. Em uma única transação, adquirir lock da linha do evento antes de ingressos/jobs, verificar condição e marcar `cancelled`; converter `pending` para `cancelled` e `confirmed` para `refunded`, invalidar jobs e confirmar atômica e imediatamente. A operação deve terminar e estado ser visível em até 10 s enquanto serviços estiverem disponíveis. Não alterar `declined` nem outros terminais, nem editar/republicar depois. Worker F03 usa o mesmo lock e exige `pending` e evento publicado; portanto a ordem de commit decide o resultado e nunca ressuscita cancelado/estornado. F02/F04 deixam de listar/vender; F05 deve refletir estornos e regras de precedência de check-in. Não há gateway financeiro real.
