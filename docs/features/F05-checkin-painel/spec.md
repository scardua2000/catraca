# F05 — Check-in e painel: especificação

Fonte: `../../prd.md`, O01–O03, I06–I08, I12. Previsto, não implementado.

Na URL de gestão F02, verificar sessão e propriedade F01 no servidor; processar código na ordem exata R10. Em transação, bloquear primeiro o evento, depois consultar o ingresso e aplicar a precedência; atualização de `checkedIn` é atômica e só ocorre enquanto confirmado e evento não cancelado. Cancelamento segue o mesmo lock: a operação que o adquire primeiro determina a ordem, sem liberar entrada após o cancelamento confirmado. Duas requisições concorrentes não podem liberar o mesmo ingresso. Painel consulta ingressos F03 independentemente de canal: somente confirmados somam receita pelo preço do ingresso e check-ins, inclusive os já utilizados contam como confirmados; pending, refunded e vagas seguem PRD. Evento cancelado tem vagas zero; UI pode substituir campo por aviso. A funcionalidade não importa o adaptador HTTP F04 e usa dados de domínio compartilhados.
