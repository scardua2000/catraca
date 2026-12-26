# Guia de agentes — Catraca

## Situação
Fundação Next.js/PostgreSQL, acesso F01, eventos F02 e compra/gateway F03 (worker em container) implementados; integrações entre features, PR paralelo e avaliação completa permanecem pendentes. Fonte autorizada: `enunciado-especificacao.md` (reescrita), PRD em `docs/prd.md`.

## Comandos
Executar na raiz em Windows, Linux ou macOS, com Docker/Compose, Git e Node.js LTS; WSL também é suportado.

```sh
npm run up
npm run down
npm run gates
```

`up` constrói, sobe o banco, aplica schema e seed e sobe a página inicial; `down` encerra os serviços/portas e preserva o volume; `gates` executa testes automatizados e TypeScript. `npm run seed` reexecuta a seed. O README documenta porta, credenciais locais e chave de parceiro. Compose contém aplicação e banco; o worker (`scripts/worker.mjs`) é o serviço `worker`, iniciado por `up`.

## Regras
- Seguir `docs/prd.md`, contratos e ordem das waves. Na wave 4, F04 e F05 em worktrees/branches separados e PRs próprios com commits comprovadamente sobrepostos; registrar links. Só criar commit ou publicar quando autorizado pelo usuário.
- Proteger capacidade: qualquer escrita de ocupação, capacidade, estado do evento ou resposta de gateway toma lock da linha do evento primeiro e conta ocupação depois do lock; usar transação atômica com ordem evento → ingresso/job. Preço é snapshot em centavos.
- Gateway simulado não bloqueia compra; job durável na mesma transação, sem cartão integral, resultado idempotente e condicional; cancelamento e worker usam mesmo lock e nunca alteram estados terminais. Respeitar tempos padrão do PRD.
- Não registrar segredos nem cartões integrais. Seed deve ser reexecutável; organizadores apenas via seed. Autorização e isolamento valem também em URLs diretas.
- Implementador não avalia seu próprio trabalho: agente com contexto separado executa contrato e registra relatório novo com data, commit avaliado, ferramenta/modelo, veredito e evidências por item. Um relatório comitado é imutável; correções exigem novo relatório. Revisar regressão final da main inteira.
- Manter `docs/estado.md` fiel ao estágio real e apontar relatório mais recente; ausência de avaliação não é aprovação. Não marcar integrações futuras aprovadas prematuramente.

## Mapa
- `enunciado-especificacao.md`: brief autorizado, reescrito.
- `docs/prd.md`: critérios, dependências, waves e decisões.
- `docs/features/F*-*/spec.md`, `plano.md`, `contrato.md`: decisão, etapas e aceites verificáveis por feature.
- `docs/estado.md`: status e último relatório por feature.
- Relatórios futuros: `docs/features/F*-*/avaliacoes/`, um arquivo novo por execução.
- `README.md`: execução, credenciais locais, chave e mapa; links dos PRs serão acrescentados quando existirem.
- `compose.yaml`, `Dockerfile`, `db/schema.sql`, `scripts/`, `tests/`: harness, esquema inicial, bootstrap e testes de fundação.
