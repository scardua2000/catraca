# F03 — Contrato verificável

**Pré-requisitos:** Linux/macOS ou WSL, Docker/Compose, Git, Node.js LTS; versão futura no ar pelo comando de `AGENTS.md`, seed e README, navegador, relógio e ferramentas HTTP; F01/F02 disponíveis. Tempos abaixo usam configuração padrão, não relógio acelerado. As verificações ainda não foram executadas.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F03-T01 | C01, I03 | Em evento publicado, cartões com menos ou mais de 16 dígitos e valor de 16 caracteres contendo letras são rejeitados sem novo ingresso/ocupação; cartão `4000000000000001` cria exatamente um `pending`, disponível reduz em 1 e resposta ocorre antes da conclusão do gateway. Rascunho recusa compra. |
| F03-T02 | C02, I05 | Evento lotação 5 recebe 30 POSTs API simultâneos; repetir em outro evento novo: cada rodada retorna 5×202 e 25×409 `sold_out`; pendentes + confirmados nunca ultrapassam 5. Em evento lotado UI mostra `Ingressos esgotados`. Requer F04. |
| F03-T03 | C03 | Em eventos novos com vagas, comprar com finais 0001 e 0002 e observar respectivamente `confirmed`/`declined` entre 2 e 5 s; finais 0003 e 0004 entre 30 e 40 s; final diferente recusa entre 2 e 5 s. Observar vaga ocupada no pending e devolvida após recusa. Medir a partir da resposta; manter serviços disponíveis. |
| F03-T04 | C04, I02 | Participante compra duas vezes na vitrine, vê evento/status/código em Meus ingressos e compara códigos distintos; outro participante não vê os ingressos; compras API sem usuário não aparecem em nenhuma conta. Requer F04. |
| F03-T05 | I03, I08 | Comprar a R$100 e confirmar; alterar preço para R$150 e comprar novo; painel soma R$250, incluindo compra API e ingresso usado no check-in. Requer F04/F05. |
| F03-T06 | I10 | Comprar com final 0003 e cancelar evento antes de 30 s; status vira `cancelled` em até 10 s e continua assim após 45 s. Repetir com confirmado antes do cancelamento: `refunded` permanece terminal. Requer F06. |
| F03-T07 | C02 | Repetir corrida entre compra, redução de lotação e cancelamento em eventos novos; inspecionar estados e contagem após cada corrida; nenhuma combinação tem ocupadas maior que capacidade. |
