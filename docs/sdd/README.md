# SDD simplificado (opcional)

> **Opcional e histórico.** O Pratio não exige mais ficha SDD para implementar. A issue ou o pedido do usuário já define o escopo; use este guia apenas se quiser registrar uma ficha por iniciativa própria ou consultar trabalhos anteriores.

1. Leia a issue e use os critérios de aceite como escopo. Consulte os RFs existentes quando aplicáveis. Se faltar RF, use o número da issue.
2. Se optar por registrar uma ficha, use a issue como base quando ela já tiver o resultado esperado e os critérios de aceite. Registre complementos duráveis em um único `spec.md` em `docs/sdd/`.
3. Na mesma execução, confira dependências no código, implemente na branch atual e avance até a validação. Resolva detalhes reversíveis pelos padrões do projeto. Se uma parte estiver bloqueada, prossiga nas partes independentes e informe o bloqueio específico.
4. Rode apenas os testes unitários dos arquivos afetados, conforme a seção 22.7. Cubra o comportamento principal e uma regressão diretamente ligada à mudança quando necessário. Para UI, teste a lógica que sustenta a interação, como validação, filtros ou estado do formulário.
5. Atualize `docs/rastreabilidade.md` para os RFs afetados. Registre decisões novas em `docs/decisoes/`.

Use o Spec Kit, subagentes, worktrees ou revisão intermediária quando houver pedido explícito. Fichas e planos anteriores continuam servindo de referência para o trabalho em andamento.

## Modelo de ficha

```markdown
# <Mudança>

- RFs — <RF-xxx ou número da issue>
- Resultado esperado — <o que muda para o usuário>
- Critérios de aceite — <comportamentos observáveis>
- Validação — <testes e verificações aplicáveis>

## Etapas (quando houver dependências)

- [ ] <primeira entrega>
- [ ] <entrega que depende da anterior>
```
