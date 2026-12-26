# F03 — Contrato verificável

**Pré-requisitos:** Linux/macOS ou WSL, Docker/Compose, Git, Node.js LTS; versão implementada no ar pelo comando de `AGENTS.md`, seed e README, navegador, relógio e ferramentas HTTP; F01/F02 disponíveis. Tempos abaixo usam configuração padrão, não relógio acelerado. Os veredictos de cada item constam nos relatórios de avaliação independente apontados em `../../estado.md`; ausência de relatório não é aprovação.

| Item | Critérios PRD | Procedimento e efeito observável |
|---|---|---|
| F03-T01 | C01, I03 | Em evento publicado, cartões com menos ou mais de 16 dígitos e valor de 16 caracteres contendo letras são rejeitados sem novo ingresso/ocupação; cartão `4000000000000001` cria exatamente um `pending`, disponível reduz em 1 e resposta ocorre antes da conclusão do gateway. Rascunho recusa compra. |
| F03-T02 | C02, I05 | Evento lotação 5 recebe 30 POSTs API simultâneos; repetir em outro evento novo: cada rodada retorna 5×202 e 25×409 `sold_out`; pendentes + confirmados nunca ultrapassam 5. Em evento lotado UI mostra `Ingressos esgotados`. Requer F04. |
| F03-T03 | C03 | Em eventos novos com vagas, comprar com finais 0001 e 0002 e observar respectivamente `confirmed`/`declined` entre 2 e 5 s; finais 0003 e 0004 entre 30 e 40 s; final diferente recusa entre 2 e 5 s. Observar vaga ocupada no pending e devolvida após recusa. Medir a partir da resposta; manter serviços disponíveis. |
| F03-T04 | C04, I02 | Participante compra duas vezes na vitrine, vê evento/status/código em Meus ingressos e compara códigos distintos; outro participante não vê os ingressos; compras API sem usuário não aparecem em nenhuma conta. Requer F04. |
| F03-T05 | I03, I08 | Comprar a R$100 e confirmar; alterar preço para R$150 e comprar novo; painel soma R$250, incluindo compra API e ingresso usado no check-in. Requer F04/F05. |
| F03-T06 | I10 | Comprar com final 0003 e cancelar evento antes de 30 s; status vira `cancelled` em até 10 s e continua assim após 45 s. Repetir com confirmado antes do cancelamento: `refunded` permanece terminal. Requer F06. |
| F03-T07 | C02 | Repetir corrida entre compra, redução de lotação e cancelamento em eventos novos; inspecionar estados e contagem após cada corrida; nenhuma combinação tem ocupadas maior que capacidade. |

## Situação de implementação (branch feature/f03-compras)

_Registro da entrega desta feature, escrito antes das integrações com as demais; itens citados abaixo como pendentes de outra feature foram reavaliados depois. O estado atual de cada item está em `../../estado.md` e nos relatórios mais recentes._

Implementado: compra pela vitrine (`POST /api/compras`, formulário `eventId` e `cardNumber`, sessão de participante, mesma origem), serviço transacional de compra com lock do evento, worker separado (`scripts/worker.mjs`, serviço `worker` do Compose iniciado por `npm run up`), jobs persistentes e Meus ingressos em `/conta/ingressos`. Sucesso redireciona 303 para `/conta/ingressos?comprado=1`; cartão inválido, evento indisponível e esgotado redirecionam 303 para `/?erro=cartao`, `/?erro=indisponivel` e `/?erro=esgotado`; visitante vai para `/entrar` e organizador recebe 403. Tempos padrão: 2,5 s (rápido) e 32 s (lento); as variáveis `GATEWAY_FAST_MS` e `GATEWAY_SLOW_MS` existem só para os testes automatizados e não são definidas no Compose. Não há API de parceiros ainda (F04), portanto a corrida é exercitada pelo canal vitrine, que usa o mesmo serviço. Testes em `tests/purchases.test.mjs` rodam nos gates. Ausência de relatório de avaliação não é aprovação.

| Item | Exercitável na F03 | Pendente de integração (não aprovado) |
|---|---|---|
| F03-T01 | Integral pela vitrine: cartão com menos/mais de 16 dígitos ou com letras rejeitado sem ingresso; final 0001 cria exatamente um `pending`, vagas disponíveis caem em 1 e a resposta não espera o gateway; rascunho recusa compra. | — |
| F03-T02 | Pelo canal vitrine: lotação 5 com 30 POST `/api/compras` simultâneos aceita exatamente 5 e nega 25 com esgotado, em duas rodadas com eventos novos; ocupadas nunca passam de 5; evento lotado mostra `Ingressos esgotados`. | Respostas 202/409 `sold_out` do canal API: F04. |
| F03-T03 | Integral: 0001 confirma e 0002 recusa em 2 a 5 s; 0003 confirma e 0004 recusa em 30 a 40 s; outro final recusa em 2 a 5 s; vaga ocupada no pending e devolvida na recusa. | — |
| F03-T04 | Vitrine: duas compras do participante com códigos distintos, status e evento em Meus ingressos; outro participante não os vê. | Compras API sem conta fora das listas: F04. |
| F03-T05 | Preço vigente gravado em cada compra e preservado após alteração de preço (R$100 e R$150 em compras distintas). | Soma no painel, compra API e check-in: F04/F05. |
| F03-T06 | — | Cancelamento com gateway tardio e `refunded`/`cancelled` terminais: F06. A parte do worker (não alterar `cancelled`/`refunded` e evento não publicado) é coberta por teste automatizado, sem substituir F06. |
| F03-T07 | Corrida entre compras e redução de lotação: ocupadas nunca excedem a lotação. | Cancelamento na corrida: F06. |

F02-T03 passa a ser exercitável com compras reais pela vitrine: dois ingressos ocupantes, redução de lotação para 1 rejeitada, aumento para 3 e preço R$150 aceitos, nova compra com R$150 e anteriores com R$100. O resto de F02-T02 (compra aceita após publicar) também é exercitável; a parte de API segue pendente de F04.
