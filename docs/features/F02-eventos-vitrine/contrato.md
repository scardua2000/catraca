# F02 — Contrato verificável

**Pré-requisitos:** projeto futuro implementado; Linux/macOS ou WSL, Docker/Compose, Git e Node.js LTS; subida e seed conforme `AGENTS.md`, URLs/credenciais/chave no README futuro, navegador e F01. Itens cruzados dependem também das features indicadas. Estas verificações ainda não foram executadas.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F02-T01 | E01 | Como A criar e editar eventos com nome/local ausente, data passada, lotação 0 ou fracionária, preço não positivo: rejeitados. Criar evento com todos válidos e data futura: aceito. |
| F02-T02 | E02, I03, I04 | Criar rascunho: vitrine e GET partner events não o exibem e tentativa de compra é negada. Publicá-lo: vitrine e API o exibem com preço e lotação disponíveis corretos; compra passa a ser aceita. Requer F03/F04. |
| F02-T03 | E03, I03 | Publicar com lotação 2 e preço R$100; criar dois ingressos ocupantes. Reduzir lotação a 1 é rejeitado; aumentar para 3 e alterar preço a R$150 é aceito; nova compra captura R$150 e anteriores preservam R$100. Requer F03. |
| F02-T04 | E04, I07 | Confirmar URL própria por evento com operações de editar/publicar/cancelar/check-in/painel; comparar duas URLs, inserir código de ingresso do outro evento no check-in e obter `Ingresso inválido para este evento`. Requer F05/F06 para controles completos. |
| F02-T05 | I01 | A cria evento; B não o encontra na lista nem vê dados por URL direta; participante e visitante também não acessam gestão. |
| F02-T06 | I09 | Cancelar evento publicado: desaparece da vitrine, edição e republicação são negadas e vagas tornam-se zero. Requer F06. |
