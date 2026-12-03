# Spec: Alternar modo de tema (claro/escuro)

**RFs:** Melhoria de UI/tema (seção 21 de `docs/produto-saas.md`)
**Data:** 2026-12-03
**Status:** pronta

## Problema e resultado

Atualmente o `<Theme>` em `providers.tsx` está fixo com `mode="system"`, sem opção para o usuário escolher entre modo claro e modo escuro. Com esta mudança, o usuário autenticado poderá alternar entre `light` e `dark` diretamente pelo menu do usuário, com a preferência persistida no navegador.

## Escopo

- **Inclui:**
  - Contexto/hook para ler e alternar o modo do tema (`"light"` | `"dark"`) em `providers.tsx`.
  - Persistência da escolha no `localStorage` do navegador.
  - Item no `DropdownMenu` do usuário em `components/shell/shell-do-app.tsx` para alternar entre modo claro e modo escuro.
- **Não inclui:**
  - Persistência no banco de dados (perfil do usuário).
  - Alteração da vitrine pública (`/[slug]`).
  - Seletor de cores da marca.

## Critérios de aceite

- Dado um usuário autenticado, quando abrir o menu do usuário e clicar na opção de alternar tema, então a interface muda imediatamente entre modo claro e modo escuro.
- Dado que o usuário escolheu um modo, quando recarregar a página, então o modo escolhido é mantido.

## Regras e riscos

- Permissões/tenant: preferência exclusivamente local no navegador (sem impacto em dados de tenant).
- Decisões ou dependências: usa a prop `mode` do `<Theme>` de `@astryxdesign/core/theme`.
