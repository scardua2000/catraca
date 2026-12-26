# F01 — Contrato verificável

**Pré-requisitos:** versão implementada, Linux/macOS ou WSL, Docker com Compose, Git, Node.js LTS; subir projeto pelo comando de `AGENTS.md`, seed ativo, navegador e credenciais do README. Os veredictos de cada item constam nos relatórios de avaliação independente apontados em `../../estado.md`; ausência de relatório não é aprovação. Usar dados novos e sessão independente para cada ator.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F01-T01 | A01 | Cadastrar participante novo com nome/e-mail/senha; autenticar, verificar acesso de participante, sair e confirmar que sessão não dá acesso privado. Tentar criar organizador no cadastro público: não é possível. |
| F01-T02 | A02 | Rodar explicitamente o comando de seed documentado no README duas vezes sem apagar dados; confirmar execução bem-sucedida em ambas e consultar a persistência para verificar exatamente uma conta por e-mail seed; entrar com dois organizadores e participante seed. |
| F01-T03 | A03, I01, I06 | Como A criar evento; B não o lista nem obtém dados pela URL direta de gestão/painel/check-in. Repetir com visitante e participante; nenhum dado é exposto e operação é negada. |
| F01-T04 | I02 | Como participante novo comprar na vitrine com cartão rápido aprovado; confirmar ingresso apenas em sua lista, não na lista de outro participante; comprar pela API com e-mail idêntico e confirmar que ingresso API não é vinculado a essa conta. |

I01 exige F02, I02 exige F03 e F04 (compra pela API) e I06 exige F05 integradas; enquanto a integração não for avaliada, marcar bloqueado, não aprovado.
