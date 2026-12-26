# F01 — Contas e acesso: especificação

Fonte: `../../prd.md`, critérios A01–A03 e integrações I01, I02, I06. Implementada; estado e relatórios em `../../estado.md`.

## Decisões
Usuários com nome, e-mail único normalizado, hash de senha e papel `participant` ou `organizer`; senha jamais persistida em texto. Cadastro público cria somente participante; seed idempotente cria dois organizadores e um participante com credenciais locais no README. Sessão por cookie HttpOnly, SameSite=Lax, Secure quando HTTPS; sair invalida sessão. Autorização é verificada no servidor a cada operação; proprietário é verificado no banco antes de retornar dados. Resposta negada não revela dados do evento. Aplicação Next.js/TypeScript e PostgreSQL conforme PRD.

## Interfaces
Prover identidade da sessão, proteção de papel e consulta segura por proprietário para F02/F05; associar ID autenticado ao ingresso da vitrine para F03. API parceira usa chave própria, não sessão de participante. Organizador só existe via seed nesta versão.
