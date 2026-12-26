# F02 — Contrato verificável

**Pré-requisitos:** projeto implementado; Linux/macOS ou WSL, Docker/Compose, Git e Node.js LTS; subida e seed conforme `AGENTS.md`, URLs/credenciais/chave no README, navegador e F01. Itens cruzados dependem também das features indicadas. Os veredictos de cada item constam nos relatórios de avaliação independente apontados em `../../estado.md`; ausência de relatório não é aprovação.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F02-T01 | E01 | Como A criar e editar eventos com nome/local ausente, data passada, lotação 0 ou fracionária, preço não positivo: rejeitados. Criar evento com todos válidos e data futura: aceito. |
| F02-T02 | E02, I03, I04 | Criar rascunho: vitrine e GET partner events não o exibem e tentativa de compra é negada. Publicá-lo: vitrine e API o exibem com preço e lotação disponíveis corretos; compra passa a ser aceita. Requer F03/F04. |
| F02-T03 | E03, I03 | Publicar com lotação 2 e preço R$100; criar dois ingressos ocupantes. Reduzir lotação a 1 é rejeitado; aumentar para 3 e alterar preço a R$150 é aceito; nova compra captura R$150 e anteriores preservam R$100. Requer F03. |
| F02-T04 | E04, I07 | Confirmar URL própria por evento com operações de editar/publicar/cancelar/check-in/painel; comparar duas URLs, inserir código de ingresso do outro evento no check-in e obter `Ingresso inválido para este evento`. Requer F05/F06 para controles completos. |
| F02-T05 | I01 | A cria evento; B não o encontra na lista nem vê dados por URL direta; participante e visitante também não acessam gestão. |
| F02-T06 | I09 | Cancelar evento publicado: desaparece da vitrine, edição e republicação são negadas e vagas tornam-se zero. Requer F06. |

## Situação de implementação (branch feature/f02-eventos)

_Registro da entrega desta feature, escrito antes das integrações com as demais; itens citados abaixo como pendentes de outra feature foram reavaliados depois. O estado atual de cada item está em `../../estado.md` e nos relatórios mais recentes._

Implementado: criação, edição e publicação por organizador proprietário, URL própria `/organizador/eventos/{id}`, vitrine pública na página inicial e testes automatizados em `tests/events.test.mjs` (gates). Execução do contrato e aprovação dependem de relatório de avaliação independente, registrado em `docs/estado.md`; ausência de relatório não é aprovação.

| Item | Exercitável na F02 | Pendente de integração (não aprovado) |
|---|---|---|
| F02-T01 | Integral: criação e edição com campos ausentes, data passada, lotação 0/fracionária e preço não positivo rejeitados; criação válida aceita, nasce rascunho. | — |
| F02-T02 | Vitrine oculta rascunho para visitante e participante e exibe publicado com preço e vagas. | GET partner events e aceite/negação de compra: F03/F04. |
| F02-T03 | Lotação mínima 1 e preço maior que zero na edição; aumento de lotação e troca de preço aceitos. | Rejeição de lotação abaixo das ocupadas com ingressos reais e preço novo só para compras posteriores (snapshot): F03. A checagem sob lock existe no código, mas só se considera provada com compras reais da F03. |
| F02-T04 | URL própria por evento com edição e publicação, e isolamento por proprietário. | Cancelar, check-in e painel e a mensagem `Ingresso inválido para este evento`: F05/F06. |
| F02-T05 | Integral: lista e URL direta isoladas entre A e B; visitante e participante negados. | — |
| F02-T06 | — | Cancelamento de evento publicado, vitrine e vagas zero: F06. |
