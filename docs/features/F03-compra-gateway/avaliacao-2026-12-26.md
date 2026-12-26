# Avaliação independente F03 — 2026-12-26

- **Commit avaliado:** `c3efa120943bbf262d17b8a7c8e7bc4fd0b3a484`.
- **Branch:** `feature/f03-compras`; `git rev-parse HEAD` confirmou o commit e `git status --porcelain=v1` não retornou alterações antes da avaliação.
- **Ferramenta/modelo:** aXet.code / GPT-6.1 Terra; avaliador em sessão independente, sem leitura dos testes, código ou relatórios anteriores.
- **Veredito geral:** **pendente de integração**. T01 e T03 passaram; os demais itens têm partes dependentes de F04, F05 ou F06 ainda não avaliáveis. As observações concorrentes são amostrais, não uma prova de todos os estados intermediários.

## Ambiente e procedimento

Executados `git checkout feature/f03-compras`, `git rev-parse HEAD`, `git status --porcelain=v1`, `npm run up`, `docker compose ps`, `docker compose exec -T worker node -e …`, chamadas Node `fetch` com `redirect: 'manual'`, `Origin: http://localhost:3000` nos POSTs e sessões independentes, consultas e limpeza com `docker compose exec -T db psql -U catraca -d catraca`, e `npm run down`. `GATEWAY_FAST_MS` e `GATEWAY_SLOW_MS` não estavam definidos no processo nem no worker; o build e os serviços iniciaram. Foram usados os organizadores A e B, dois participantes novos e eventos novos. B recebeu HTTP 404 ao acessar diretamente a gestão do evento de A, sem exposição do nome.

Cada consulta de ocupação contou ingressos `pending` e `confirmed`, agrupados por evento; para tempo, foram consultados estados repetidamente por SQL e a primeira observação não pendente foi medida desde a resposta HTTP de cada compra. A latência de consulta e o intervalo de amostragem estão incluídos nos tempos observados.

## Evidências e vereditos

### F03-T01 — passou

Evento de lotação 10: compra em rascunho retornou HTTP 303, `Location: /?erro=indisponivel`, e SQL mostrou zero ocupadas. Após publicação, cartão de 15 dígitos, de 17 dígitos e de 16 caracteres com letra produziram individualmente HTTP 303, `Location: /?erro=cartao`, e zero ingressos ocupantes. O cartão de teste terminado em 0001 retornou HTTP 303, `Location: /conta/ingressos?comprado=1`, em 10 ms; SQL imediatamente mostrou capacidade 10, uma ocupada, uma `pending`, zero `confirmed` e zero `declined`: exatamente um ingresso, nove vagas disponíveis, resposta anterior ao gateway.

### F03-T02 — pendente de integração F04

Duas rodadas independentes, eventos novos com lotação 5, 30 POSTs simultâneos em `/api/compras`: em cada rodada foram cinco HTTP 303 com `Location: /conta/ingressos?comprado=1` e 25 HTTP 303 com `Location: /?erro=esgotado`. SQL amostral durante/após cada corrida retornou capacidade 5, ocupadas 5, `pending` 5; a vitrine exibia `Ingressos esgotados` em ambos. O monitor obteve uma amostra por rodada; não é prova contínua de todos os estados. As respostas da API de parceiros HTTP 202 e 409 `sold_out` não foram testadas: F04 não implementada.

### F03-T03 — passou

Cinco compras em evento novo, respostas HTTP 303 com `Location: /conta/ingressos?comprado=1`, cada uma em 6–8 ms. Primeira observação SQL do estado final após a resposta:

| Final do cartão de teste | Estado | Tempo observado |
|---|---|---:|
| 0001 | `confirmed` | 2,995 s |
| 0002 | `declined` | 3,031 s |
| 0003 | `confirmed` | 32,378 s |
| 0004 | `declined` | 32,410 s |
| 0005 | `declined` | 2,755 s |

SQL mostrou cada ingresso inicialmente `pending`, com ocupação crescendo de 1 a 5; após os resultados, duas ocupadas/confirmadas e três recusadas, devolvendo as três vagas recusadas.

### F03-T04 — pendente de integração F04

Duas compras do participante novo retornaram HTTP 303, `Location: /conta/ingressos?comprado=1`. SQL registrou dois códigos distintos, ambos `confirmed`; GET `/conta/ingressos` retornou HTTP 200 e continha evento, estado confirmado e os dois códigos. GET HTTP 200 da conta do outro participante não continha o evento nem qualquer dos códigos. A compra API sem conta e seu isolamento aguardam F04.

### F03-T05 — pendente de integração F04/F05

Em evento inicialmente com capacidade 2 e preço 10000 centavos, duas compras foram confirmadas antes da edição. Redução para capacidade 1 retornou HTTP 303, `Location: /organizador/eventos/cd0a53ac-8979-42a9-82e2-c29381fb05c0?erro=ocupadas`; aumento para 3 e preço 15000 retornou HTTP 303, mesma URL com `?salvo=1`. Nova compra retornou HTTP 303, `Location: /conta/ingressos?comprado=1`; SQL final, na ordem, mostrou `confirmed|10000`, `confirmed|10000`, `confirmed|15000`. Painel, compra de parceiro e check-in aguardam F04/F05.

### F03-T06 — pendente de integração F06

Cancelamento, reembolso e estados terminais frente ao gateway tardio não foram exercitados; F06 não implementada. Nenhuma aprovação inferida de testes automatizados.

### F03-T07 — pendente de integração F06

Em três eventos novos de capacidade 5, foram iniciadas concorrentemente 20 compras rápidas e uma edição para capacidade 2. Rodada 1: edição HTTP 303 `?salvo=1`, duas compras HTTP 303 `?comprado=1`, 18 HTTP 303 `/?erro=esgotado`, SQL capacidade/ocupadas `2/2`. Rodadas 2 e 3: edição HTTP 303 `?erro=ocupadas`, cinco compras aceitas e 15 esgotadas por rodada, SQL `5/5` em ambas. As amostras SQL obtidas durante as corridas também não excederam a capacidade; houve uma amostra por corrida, portanto não foi comprovado continuamente cada estado intermediário. A corrida com cancelamento aguarda F06.

## Reavaliações cruzadas

- **F02-T02: pendente de integração F04.** Rascunho ausente da vitrine e compra HTTP 303 `/?erro=indisponivel`; após publicação HTTP 303 `?publicado=1`, vitrine exibiu R$ 100,00 e duas vagas e compra retornou HTTP 303 `?comprado=1`. A listagem de parceiros segue pendente.
- **F02-T03: passou.** Com duas compras realmente confirmadas a R$100, redução abaixo das ocupadas rejeitada, aumento e edição para R$150 aceitos e terceira compra confirmada a R$150; SQL acima documenta os três snapshots. Relatório novo separado em `docs/features/F02-eventos-vitrine/avaliacao-2026-12-26-2.md`.
- **F01-T04: pendente de integração F04.** A parte de compras reais e isolamento entre participantes passou conforme F03-T04; o vínculo indevido de compra API com e-mail igual ainda não é exercitável. O estado integral não muda de pendente para aprovado.

## Limpeza

Transação SQL removeu exclusivamente os dados criados nesta avaliação: 36 jobs, 36 ingressos, 11 eventos e duas contas de teste; removeu também duas sessões de investigação e realizou logout das demais sessões criadas. Verificação SQL retornou zero eventos e zero contas de teste remanescentes. `npm run down` encerrou os containers e preservou o volume existente. Nenhum commit ou push foi feito.
