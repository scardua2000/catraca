# Avaliação independente — F01 contas e acesso

- Data: 2026-12-26
- Branch avaliada: `feature/f01-contas`
- Commit avaliado: `899f81710f758dcbfac86df8b97c27e517ffe3ed`
- Ferramenta: `aXet.code`
- Modelo: `openai/gpt-5.4-2026-03-05`
- Avaliador: sessão independente, sem leitura de relatórios anteriores

## Escopo e método

Leitura funcional restrita a `docs/features/F01-contas-acesso/contrato.md`, `README.md` para credenciais/comandos, e apenas o código necessário para localizar rotas, autenticação, autorização e seed. A avaliação foi executada no commit atual da branch solicitada, com `npm run up`, comandos reais no host e consultas SQL reais no PostgreSQL do ambiente Docker. Dados temporários criados nesta avaliação foram removidos ao final; dados seed existentes foram preservados.

## Verificação inicial obrigatória

### Branch e commit

```text
$ git rev-parse --abbrev-ref HEAD && git rev-parse HEAD
feature/f01-contas
899f81710f758dcbfac86df8b97c27e517ffe3ed
```

Resultado: branch e commit conferem com o escopo pedido; avaliação prosseguiu.

### Subida do ambiente

```text
$ npm run up
...
Container catraca-db-1 Healthy
Container catraca-init-1 Exited
Container catraca-web-1 Healthy
```

### Estado inicial das contas

```text
$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT email, role FROM accounts ORDER BY email;"
            email            |    role
-----------------------------+-------------
 organizador.a@catraca.local | organizer
 organizador.b@catraca.local | organizer
 participante@catraca.local  | participant
(3 rows)

$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT COUNT(*) AS total_accounts FROM accounts;"
 total_accounts
----------------
              3
(1 row)
```

## Veredito por item

| Item | Veredito | Observação |
|---|---|---|
| F01-T01 | Falhou | Fluxo de participante funciona, mas a tentativa pública de “cadastrar organizador” não é bloqueada; o backend cria outra conta `participant` com o e-mail enviado. |
| F01-T02 | Aprovado | `npm run seed` executou com sucesso duas vezes e permaneceu exatamente uma conta por e-mail seed; os três logins seed funcionaram. |
| F01-T03 | Pendente | Parte dependente de F02/F05 permanece bloqueada por integração ausente; barreiras independentes testáveis para visitante/participante e URL direta de gestão retornaram negação/404. |
| F01-T04 | Pendente | Parte dependente de F02/F03/F04/F05 ausente; tentativa real de compra por API não alcança fluxo de compra, pois `/api/parceiros/pedidos` inexiste e retorna 404. |

Totais: **1 aprovado, 1 falhou, 2 pendentes**.

## Evidências detalhadas

### F01-T01 — Cadastro participante, autenticação, saída e tentativa pública de organizador

Dados temporários usados:
- Participante temporário: `avaliacao.f01.20261226.t01@catraca.local`
- Conta testando “organizador” no cadastro público: `avaliacao.f01.organizador@catraca.local`

Fluxo HTTP real:

```text
$ python C:/src/catraca/.tmp-f01-http.py
[home] status=200 body=<!DOCTYPE html><html lang="pt-BR" ...
[register] status=303 location=http://0.0.0.0:3000/cadastro?erro=duplicado
[accountBeforeLogin] status=307 location=/entrar body=<!DOCTYPE html><html id="__next_error__" ...
[loginTemp] status=303 location=http://0.0.0.0:3000/conta
[accountAfterLogin] status=200 body=<!DOCTYPE html><html lang="pt-BR" ...
[organizerDeniedParticipant] status=404 body=<!DOCTYPE html><html id="__next_error__" ...
[logoutTemp] status=303 location=http://0.0.0.0:3000/entrar?saiu=1
[accountAfterLogout] status=307 location=/entrar body=<!DOCTYPE html><html id="__next_error__" ...
[registerOrganizerAttempt] status=303 location=http://0.0.0.0:3000/cadastro?erro=duplicado
```

Confirmação no banco do efeito do fluxo acima:

```text
$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT email, role FROM accounts WHERE email IN ('avaliacao.f01.20261226.t01@catraca.local','avaliacao.f01.organizador@catraca.local') ORDER BY email;"
                  email                   |    role
------------------------------------------+-------------
 avaliacao.f01.20261226.t01@catraca.local | participant
 avaliacao.f01.organizador@catraca.local  | participant
(2 rows)
```

Interpretação:
- O acesso anônimo a `/conta` sem sessão foi redirecionado (`307 location=/entrar`).
- O login do participante temporário funcionou (`303 .../conta`) e a área do participante respondeu `200`.
- O mesmo participante recebeu negação em `/organizador` (`404`).
- Após sair, `/conta` voltou a redirecionar para `/entrar`.
- A tentativa de enviar `role=organizer` no cadastro público **não foi rejeitada**; como a conta foi persistida no banco com papel `participant`, o sistema aceitou o cadastro público em vez de torná-lo impossível. Isso viola o trecho do contrato “Tentar criar organizador no cadastro público: não é possível.”

Veredito: **Falhou**.

### F01-T02 — Seed duas vezes, unicidade por e-mail seed e logins seed

Execução dupla explícita do seed:

```text
$ npm run seed
...
Schema inicial e seed aplicados.

$ npm run seed
...
Schema inicial e seed aplicados.
```

Contagem exata por e-mail seed após as duas execuções:

```text
$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT email, role, COUNT(*) AS total FROM accounts WHERE email IN ('organizador.a@catraca.local','organizador.b@catraca.local','participante@catraca.local') GROUP BY email, role ORDER BY email;"
            email            |    role     | total
-----------------------------+-------------+-------
 organizador.a@catraca.local | organizer   |     1
 organizador.b@catraca.local | organizer   |     1
 participante@catraca.local  | participant |     1
(3 rows)

$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT COUNT(*) AS total_seed_accounts FROM accounts WHERE email IN ('organizador.a@catraca.local','organizador.b@catraca.local','participante@catraca.local');"
 total_seed_accounts
---------------------
                   3
(1 row)
```

Logins reais das três contas seed:

```text
$ python C:/src/catraca/.tmp-f01-http.py
[loginSeedOrganizerA] status=303 location=http://0.0.0.0:3000/organizador
[organizerPageA] status=200 body=<!DOCTYPE html><html lang="pt-BR" ...
[loginSeedOrganizerB] status=303 location=http://0.0.0.0:3000/organizador
[organizerPageB] status=200 body=<!DOCTYPE html><html lang="pt-BR" ...
[loginSeedParticipant] status=303 location=http://0.0.0.0:3000/conta
[participantPageSeed] status=200 body=<!DOCTYPE html><html lang="pt-BR" ...
```

Interpretação:
- As duas execuções do seed concluíram com sucesso.
- Persistiu exatamente uma conta por e-mail seed.
- Os dois organizadores e o participante seed autenticaram com sucesso e acessaram as áreas esperadas.

Veredito: **Aprovado**.

### F01-T03 — Isolamento entre organizadores, visitante e participante em rotas de gestão

O contrato já marca dependência de F02/F05; portanto a parte de “A criar evento; B não o lista” não é executável neste commit e não pode ser aprovada. Testei separadamente apenas as barreiras independentes já disponíveis.

Evidências HTTP reais:

```text
$ python C:/src/catraca/.tmp-f01-http.py
[participantOrganizerDenied] status=404 body=<!DOCTYPE html><html id="__next_error__" ...
[directEventAnon] status=404 body=<!DOCTYPE html><html id="__next_error__" ...
[directEventParticipant] status=404 body=<!DOCTYPE html><html id="__next_error__" ...
[directEventOrganizerA] status=404 body=<!DOCTYPE html><html id="__next_error__" ...
```

Leitura mínima do código relevante:
- `src/app/organizador/page.tsx:5-6` retorna `notFound()` quando não há sessão organizadora.
- `src/app/organizador/eventos/[eventId]/page.tsx:5-9` exige papel `organizer` e posse do evento; caso contrário retorna `notFound()`.

Interpretação:
- Visitante e participante não acessam `/organizador` nem URL direta de gestão.
- Organizador autenticado também não obtém o evento pelo UUID inexistente testado; a rota responde 404.
- Como não há implementação integrada de criação/listagem/painel/check-in, a parte central do item segue bloqueada por dependências ausentes e **nunca pode ser aprovada neste estado**.

Veredito: **Pendente**.

### F01-T04 — Compra, lista de ingressos e compra via API por e-mail idêntico

O contrato marca dependência de F02/F03/F05 e o README declara explicitamente que vendas, gateway e API de parceiros ainda não estão implementados. Testei a barreira independente possível pela API.

Evidência HTTP real:

```text
$ python C:/src/catraca/.tmp-f01-http.py
[invalidApiPurchase] status=404 body=<!DOCTYPE html><html lang="pt-BR" ... 404 This page could not be found.
```

Leitura mínima do código relevante:
- Não existe rota `src/app/api/parceiros/pedidos/...`; o glob da aplicação contém apenas `api/auth/cadastro`, `api/auth/entrar` e `api/auth/sair`.
- `README.md:3`, `README.md:33` e `README.md:52` afirmam que vendas, gateway, check-in e API de parceiros ainda não existem nesta rodada.

Interpretação:
- Não há como executar compra na vitrine, confirmar ingressos por participante, nem validar desvinculação de compra por API com e-mail idêntico, porque as integrações necessárias não estão presentes.
- A tentativa de chamada real da API retorna 404, confirmando ausência do fluxo.

Veredito: **Pendente**.

## Limpeza dos dados temporários criados nesta avaliação

Antes da limpeza:

```text
$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT COUNT(*) AS temp_accounts FROM accounts WHERE email LIKE 'avaliacao.f01.%@catraca.local';"
 temp_accounts
---------------
             2
(1 row)

$ docker compose exec -T db psql -U catraca -d catraca -c "SELECT COUNT(*) AS temp_sessions FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE a.email LIKE 'avaliacao.f01.%@catraca.local';"
 temp_sessions
---------------
             0
(1 row)
```

Remoção apenas dos dados criados por esta avaliação:

```text
$ docker compose exec -T db psql -U catraca -d catraca -c "DELETE FROM accounts WHERE email IN ('avaliacao.f01.20261226.t01@catraca.local','avaliacao.f01.organizador@catraca.local'); SELECT COUNT(*) AS remaining_temp_accounts FROM accounts WHERE email LIKE 'avaliacao.f01.%@catraca.local';"
DELETE 2
 remaining_temp_accounts
-------------------------
                       0
(1 row)
```

## Encerramento do ambiente

A executar ao final com `npm run down`; evidência deve ser anexada após a parada.
