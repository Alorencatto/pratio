# SDD simplificado

SDD é o fluxo padrão para mudanças novas no Pratio. Ele alinha escopo antes do código sem transformar cada tarefa em um processo pesado.

## Estrutura

Crie uma pasta `docs/sdd/<aaaa-mm-dd>-<slug>/` com:

- `spec.md`: o que o usuário precisa e como saberemos que funciona.
- `plan.md`: onde e como a mudança será feita.
- `tasks.md`: sequência curta de implementação.

Copie os modelos de `docs/sdd/templates/`. Não crie `research.md`, `data-model.md` ou `contracts/` a menos que a feature realmente precise deles.

## Fluxo

1. Identifique os `RF-xxx` e confirme escopo/fase em `docs/produto-saas.md`.
2. Escreva a spec em uma página: problema, resultado, critérios de aceite e fora de escopo.
3. Escreva o plano com arquivos prováveis, impacto em dados/API/UI e riscos.
4. Liste de 3 a 10 tarefas pequenas e ordenadas.
5. Implemente na branch da feature e marque as tarefas concluídas.
6. Valide o caminho padrão:

   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test:unit
   pnpm test:isolamento  # quando houver API, banco ou tenant
   pnpm build
   ```

7. Rode E2E apenas sob demanda ou quando a alteração tocar autenticação, vitrine, checkout ou uma jornada crítica. Não é gate padrão.
8. Atualize `docs/rastreabilidade.md`; registre decisões novas em `docs/decisoes/`.

## Regras de simplicidade

- Sem subagentes, worktrees ou rodadas formais de revisão, salvo pedido explícito.
- Sem TDD obrigatório: escreva testes quando a regra for pura, houver contrato de API, isolamento de tenant ou regressão relevante.
- Não aumente o escopo para vitrine, pagamento ou infraestrutura sem necessidade do RF.
- Se a fonte de verdade e o código divergirem, pare e registre a decisão antes de escolher um caminho.

## Definição de pronto

O comportamento pedido funciona, as permissões e o isolamento estão cobertos quando aplicável, a validação padrão passa, a rastreabilidade foi atualizada e a documentação não promete o que não foi entregue.
