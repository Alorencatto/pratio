# Plano: Alternar modo de tema (claro/escuro)

**Spec:** `docs/sdd/2026-12-03-alternar-tema/spec.md`

## Abordagem

Criar um contexto React simples em `providers.tsx` (`ModoTemaContext` + hook `useModoTema`) que gerencia o estado `"light" | "dark"`, inicializa a partir do `localStorage` (com fallback para `"light"` ou preferência do sistema) e repassa `mode` para `<Theme>` do Astryx.

Em `components/shell/shell-do-app.tsx`, consumir `useModoTema()` e adicionar um item no `DropdownMenu` do usuário para alternar entre modo claro e modo escuro.

## Arquivos e contratos

| Área | Arquivos prováveis | Mudança |
| --- | --- | --- |
| UI / Tema | `providers.tsx` | Contexto `ModoTemaContext`, `useModoTema` e `mode` dinâmico no `<Theme>` |
| UI / Shell | `components/shell/shell-do-app.tsx` | Item no `DropdownMenu` do usuário para alternar entre claro e escuro |
| Docs | `docs/rastreabilidade.md` | Registrar a alteração |

## Ordem e riscos

1. Implementar contexto e persistência em `providers.tsx`.
2. Adicionar controle no menu do usuário em `components/shell/shell-do-app.tsx`.
3. Validar com `pnpm lint`, `pnpm typecheck`, `pnpm build` e `git diff --check`.
4. Atualizar `docs/rastreabilidade.md` e `tasks.md`.

Riscos: evitar mismatch de hidratação no SSR mantendo o estado inicial consistente no primeiro render e sincronizando com `localStorage` via `useEffect`.
