# theme.md

Tema ativo: Astryx `neutral` (`@astryxdesign/theme-neutral` 0.7.17), modo `system` (claro/escuro via `light-dark()`), definido em `astryx-themes.ts` e marcado no SSR com `data-astryx-theme="neutral"` em `app/layout.tsx`. A cor da marca do negócio (`Tenant.corPrimaria`) existe no banco e em Configurações, mas ainda não é aplicada em nenhuma tela.

## Parte 1 — Resumo de tokens

### Cores (light, dark)
- `--color-background-surface`: `light-dark(#ffffff, #262626)`
- `--color-background-body`: `light-dark(#f1f1f1, #1b1b1b)`
- `--color-background-card`: `light-dark(#ffffff, #1b1b1b)`
- `--color-background-popover`: `light-dark(#ffffff, #1b1b1b)`
- `--color-background-muted`: `light-dark(#f1f1f1, #1b1b1b)`
- `--color-accent`: `light-dark(#1b1b1b, #f1f1f1)`
- `--color-accent-muted`: `light-dark(#d4d4d4, #474747)`
- `--color-neutral`: `light-dark(#0000000F, #ffffff1A)`
- `--color-overlay`: `light-dark(#00000080, #000000CC)`
- `--color-overlay-hover`: `light-dark(#0000000D, #ffffff0D)`
- `--color-overlay-pressed`: `light-dark(#0000001A, #ffffff1A)`
- `--color-text-primary`: `light-dark(#000000, #ffffff)`
- `--color-text-secondary`: `light-dark(#474747, #9e9e9e)`
- `--color-text-disabled`: `light-dark(#919191, #525252)`
- `--color-text-accent`: `light-dark(#1b1b1b, #f1f1f1)`
- `--color-on-dark`: `#ffffff`
- `--color-on-light`: `#111111`
- `--color-on-accent`: `light-dark(#ffffff, #111111)`
- `--color-on-success`: `light-dark(#ffffff, #111111)`
- `--color-on-error`: `light-dark(#ffffff, #111111)`
- `--color-on-warning`: `#111111`
- `--color-info`: `light-dark(#0074e2, #6d9cfe)`
- `--color-info-muted`: `light-dark(#b9d7ff, #88bcff3D)`
- `--color-on-info`: `light-dark(#ffffff, #111111)`
- `--color-text-info`: `light-dark(#0067ce, #a1caff)`
- `--color-text-success`: `light-dark(#2f7d33, #90ca90)`
- `--color-text-warning`: `light-dark(#836700, #eec448)`
- `--color-text-error`: `light-dark(#c0262c, #ffaea7)`
- `--color-on-info-muted`: `light-dark(#003978, #a1caff)`
- `--color-on-success-muted`: `light-dark(#00490b, #90ca90)`
- `--color-on-warning-muted`: `light-dark(#4b3900, #eec448)`
- `--color-on-error-muted`: `light-dark(#76000c, #ffaea7)`
- `--color-icon-accent`: `light-dark(#1b1b1b, #f1f1f1)`
- `--color-icon-primary`: `light-dark(#000000, #ffffff)`
- `--color-icon-secondary`: `light-dark(#6a6a6a, #9e9e9e)`
- `--color-icon-disabled`: `light-dark(#919191, #525252)`
- `--color-success`: `light-dark(#198100, #64af4c)`
- `--color-warning`: `#ffce2f`
- `--color-error`: `light-dark(#c9303a, #ff705d)`
- `--color-success-muted`: `light-dark(#bce0bb, #90ca903D)`
- `--color-error-muted`: `light-dark(#ffc4be, #ff98903D)`
- `--color-warning-muted`: `light-dark(#fae19e, #e2b6233D)`
- `--color-border`: `light-dark(#00000014, #ffffff1A)`
- `--color-border-emphasized`: `light-dark(#d4d4d4, #525252)`
- `--color-skeleton`: `light-dark(#d4d4d4, #525252)`
- `--color-shadow`: `light-dark(#0000001A, #0000004D)`
- `--color-tint-hover`: `light-dark(#000000, #ffffff)`
- `--color-background-red`: `light-dark(#ffc4be, #5b2b28)`
- `--color-border-red`: `light-dark(#ffaea7, #fa6762)`
- `--color-icon-red`: `light-dark(#76000c, #ff9890)`
- `--color-text-red`: `light-dark(#76000c, #ffaea7)`
- `--color-background-orange`: `light-dark(#ffc7a1, #503424)`
- `--color-border-orange`: `light-dark(#ffc7a1, #df843f)`
- `--color-icon-orange`: `light-dark(#622700, #ff9e55)`
- `--color-text-orange`: `light-dark(#622700, #ffb37e)`
- `--color-background-yellow`: `light-dark(#fae19e, #453a1c)`
- `--color-border-yellow`: `light-dark(#e3c36c, #c29900)`
- `--color-icon-yellow`: `light-dark(#4b3900, #e2b623)`
- `--color-text-yellow`: `light-dark(#4b3900, #eec448)`
- `--color-background-green`: `light-dark(#bce0bb, #2b422b)`
- `--color-border-green`: `light-dark(#aad4a9, #6ab26b)`
- `--color-icon-green`: `light-dark(#00490b, #90ca90)`
- `--color-text-green`: `light-dark(#00490b, #90ca90)`
- `--color-background-teal`: `light-dark(#a9e2d6, #28413c)`
- `--color-border-teal`: `light-dark(#90d7c8, #4fb1a0)`
- `--color-icon-teal`: `light-dark(#00463d, #81c9bb)`
- `--color-text-teal`: `light-dark(#00463d, #90d7c8)`
- `--color-background-cyan`: `light-dark(#9ae2f4, #274046)`
- `--color-border-cyan`: `light-dark(#85d5e9, #49adc4)`
- `--color-icon-cyan`: `light-dark(#004351, #71c7dd)`

### Tipografia
- Fonte: Figtree (corpo e títulos), fallback system-ui; código: ui-monospace.
- Escala (rem, com Dynamic Type): base 0.875 (14 px), lg 1, xl 1.25, 2xl 1.5–1.625, 3xl 1.8125–1.875, 4xl 2.1875–2.25, 5xl 2.625; sm 0.8125, xs 0.75.
- Observação para mobile: o corpo padrão é 14 px; para uso na cozinha, preferir `Text` tamanho lg em listas operacionais.

### Espaçamento (core)
- `--spacing-0`: `0rem`
- `--spacing-0-5`: `0.125rem`
- `--spacing-1`: `0.25rem`
- `--spacing-1-5`: `0.375rem`
- `--spacing-2`: `0.5rem`
- `--spacing-3`: `0.75rem`
- `--spacing-4`: `1rem`
- `--spacing-5`: `1.25rem`
- `--spacing-6`: `1.5rem`
- `--spacing-7`: `1.75rem`
- `--spacing-8`: `2rem`
- `--spacing-9`: `2.25rem`
- `--spacing-10`: `2.5rem`
- `--spacing-11`: `2.75rem`
- `--spacing-12`: `3rem`

### Raios
- `--radius-none`: `0px`
- `--radius-inner`: `0.375rem`
- `--radius-element`: `0.625rem`
- `--radius-container`: `0.75rem`
- `--radius-page`: `1.75rem`
- `--radius-chat`: `28px`
- `--radius-full`: `9999px`

### Sombras
- `--shadow-low`: `0 2px 4px light-dark(oklch(0 0 0 / 5%), oklch(0 0 0 / 25%)), 0 4px 8px light-dark(oklch(0 0 0 / 10%), oklch(0 0 0 / 40%)), inset 0 0 0 1px light-dark(transparent, oklch(1 0 0 / 8%))`
- `--shadow-med`: `0 2px 4px light-dark(oklch(0 0 0 / 5%), oklch(0 0 0 / 35%)), 0 4px 12px light-dark(oklch(0 0 0 / 10%), oklch(0 0 0 / 50%)), inset 0 0 0 1px light-dark(transparent, oklch(1 0 0 / 12%))`
- `--shadow-high`: `0 4px 6px light-dark(oklch(0 0 0 / 10%), oklch(0 0 0 / 50%)), 0 12px 24px light-dark(oklch(0 0 0 / 15%), oklch(0 0 0 / 70%)), inset 0 0 0 1px light-dark(transparent, oklch(1 0 0 / 15%))`

### Breakpoints
O Astryx decide celular/desktop por media queries internas e `useMediaQuery`; o AppShell mostra a SideNav como gaveta no celular (botão `Abrir navegação`, 32×32 px).

### Medidas observadas no Pixel 7 (412×915 CSS px)
- Button md: 32 px de altura; Button sm (Banner): 28 px; NumberInput: 24 px; ícone do DateInput: 16 px.
- Alvo mínimo recomendado no plano: 44×44 px.

## Parte 2 — Fontes brutas

### `app/globals.css`

```css
/*
 * Ordem das camadas (seção 21.3): crítica. Sem ela, os estilos dos componentes
 * Astryx vencem os utilitários do Tailwind. Este arquivo deve ser o PRIMEIRO
 * import do layout raiz, antes de qualquer módulo que importe CSS do Astryx.
 * O CSS do tema (theme.css e fonts.css) é importado por `astryx-themes.ts`.
 */
@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;

@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "@astryxdesign/core/reset.css";
@import "@astryxdesign/core/astryx.css";
@import "@astryxdesign/core/tailwind-theme.css";
@import "tailwindcss/utilities.css" layer(utilities);

@layer base {
  body {
    background-color: var(--color-background-body);
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
  }
}

```

### `astryx-themes.ts`

```ts
/**
 * @generated by `astryx theme` — do not edit manually.
 * @astryx-theme-record {"themes":{"neutral":"@astryxdesign/theme-neutral"},"defaultThemeSlug":"neutral"}
 */

import {neutralTheme as _astryxTheme0} from "@astryxdesign/theme-neutral/built";
import "@astryxdesign/theme-neutral/theme.css";
import "@astryxdesign/theme-neutral/fonts.css";

export const themes = {
  "neutral": _astryxTheme0,
} as const;
export type ThemeSlug = keyof typeof themes;

export const defaultThemeSlug: keyof typeof themes = "neutral";

```

### `providers.tsx`

```tsx
"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { InternationalizationProvider } from "@astryxdesign/core/i18n"
import { LinkProvider } from "@astryxdesign/core/Link"
import ptBR from "@astryxdesign/core/locales/pt-BR.generated.js"
import { Theme } from "@astryxdesign/core/theme"
import { LayerProvider } from "@astryxdesign/core/Layer"

import { defaultThemeSlug, themes } from "./astryx-themes"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="system">
      <InternationalizationProvider locale="pt-BR" messages={{ "pt-BR": ptBR }}>
        <LinkProvider component={Link}>
          <LayerProvider>{children}</LayerProvider>
        </LinkProvider>
      </InternationalizationProvider>
    </Theme>
  )
}

```

### Variáveis do tema neutral (trecho `:root`, sem tokens de sintaxe)

```css
--color-background-surface: light-dark(#ffffff, #262626);
--color-background-body: light-dark(#f1f1f1, #1b1b1b);
--color-background-card: light-dark(#ffffff, #1b1b1b);
--color-background-popover: light-dark(#ffffff, #1b1b1b);
--color-background-muted: light-dark(#f1f1f1, #1b1b1b);
--color-accent: light-dark(#1b1b1b, #f1f1f1);
--color-accent-muted: light-dark(#d4d4d4, #474747);
--color-neutral: light-dark(#0000000F, #ffffff1A);
--color-overlay: light-dark(#00000080, #000000CC);
--color-overlay-hover: light-dark(#0000000D, #ffffff0D);
--color-overlay-pressed: light-dark(#0000001A, #ffffff1A);
--color-text-primary: light-dark(#000000, #ffffff);
--color-text-secondary: light-dark(#474747, #9e9e9e);
--color-text-disabled: light-dark(#919191, #525252);
--color-text-accent: light-dark(#1b1b1b, #f1f1f1);
--color-on-dark: #ffffff;
--color-on-light: #111111;
--color-on-accent: light-dark(#ffffff, #111111);
--color-on-success: light-dark(#ffffff, #111111);
--color-on-error: light-dark(#ffffff, #111111);
--color-on-warning: #111111;
--color-info: light-dark(#0074e2, #6d9cfe);
--color-info-muted: light-dark(#b9d7ff, #88bcff3D);
--color-on-info: light-dark(#ffffff, #111111);
--color-text-info: light-dark(#0067ce, #a1caff);
--color-text-success: light-dark(#2f7d33, #90ca90);
--color-text-warning: light-dark(#836700, #eec448);
--color-text-error: light-dark(#c0262c, #ffaea7);
--color-on-info-muted: light-dark(#003978, #a1caff);
--color-on-success-muted: light-dark(#00490b, #90ca90);
--color-on-warning-muted: light-dark(#4b3900, #eec448);
--color-on-error-muted: light-dark(#76000c, #ffaea7);
--color-icon-accent: light-dark(#1b1b1b, #f1f1f1);
--color-icon-primary: light-dark(#000000, #ffffff);
--color-icon-secondary: light-dark(#6a6a6a, #9e9e9e);
--color-icon-disabled: light-dark(#919191, #525252);
--color-success: light-dark(#198100, #64af4c);
--color-warning: #ffce2f;
--color-error: light-dark(#c9303a, #ff705d);
--color-success-muted: light-dark(#bce0bb, #90ca903D);
--color-error-muted: light-dark(#ffc4be, #ff98903D);
--color-warning-muted: light-dark(#fae19e, #e2b6233D);
--color-border: light-dark(#00000014, #ffffff1A);
--color-border-emphasized: light-dark(#d4d4d4, #525252);
--color-skeleton: light-dark(#d4d4d4, #525252);
--color-shadow: light-dark(#0000001A, #0000004D);
--color-tint-hover: light-dark(#000000, #ffffff);
--color-background-red: light-dark(#ffc4be, #5b2b28);
--color-border-red: light-dark(#ffaea7, #fa6762);
--color-icon-red: light-dark(#76000c, #ff9890);
--color-text-red: light-dark(#76000c, #ffaea7);
--color-background-orange: light-dark(#ffc7a1, #503424);
--color-border-orange: light-dark(#ffc7a1, #df843f);
--color-icon-orange: light-dark(#622700, #ff9e55);
--color-text-orange: light-dark(#622700, #ffb37e);
--color-background-yellow: light-dark(#fae19e, #453a1c);
--color-border-yellow: light-dark(#e3c36c, #c29900);
--color-icon-yellow: light-dark(#4b3900, #e2b623);
--color-text-yellow: light-dark(#4b3900, #eec448);
--color-background-green: light-dark(#bce0bb, #2b422b);
--color-border-green: light-dark(#aad4a9, #6ab26b);
--color-icon-green: light-dark(#00490b, #90ca90);
--color-text-green: light-dark(#00490b, #90ca90);
--color-background-teal: light-dark(#a9e2d6, #28413c);
--color-border-teal: light-dark(#90d7c8, #4fb1a0);
--color-icon-teal: light-dark(#00463d, #81c9bb);
--color-text-teal: light-dark(#00463d, #90d7c8);
--color-background-cyan: light-dark(#9ae2f4, #274046);
--color-border-cyan: light-dark(#85d5e9, #49adc4);
--color-icon-cyan: light-dark(#004351, #71c7dd);
--color-text-cyan: light-dark(#004351, #85d5e9);
--color-background-blue: light-dark(#b9d7ff, #253c5a);
--color-border-blue: light-dark(#a1caff, #5aa0f8);
--color-icon-blue: light-dark(#003978, #88bcff);
--color-text-blue: light-dark(#003978, #a1caff);
--color-background-purple: light-dark(#f7d5ff, #4a2f51);
--color-border-purple: light-dark(#f3bfff, #d885eb);
--color-icon-purple: light-dark(#5c0e6c, #e496f6);
--color-text-purple: light-dark(#5c0e6c, #eaacf8);
--color-background-pink: light-dark(#ffc0d7, #572b3d);
--color-border-pink: light-dark(#ffc0d7, #fc78b1);
--color-icon-pink: light-dark(#70003f, #fd92bd);
--color-text-pink: light-dark(#70003f, #ffa9ca);
--color-background-gray: light-dark(#e2e2e2, #303030);
--color-border-gray: light-dark(#d4d4d4, #262626);
--color-icon-gray: light-dark(#474747, #9e9e9e);
--color-text-gray: light-dark(#1b1b1b, #d4d4d4);
--color-icon-info: var(--color-text-info);
--color-icon-success: var(--color-text-success);
--color-icon-warning: var(--color-text-warning);
--color-icon-error: var(--color-text-error);
--color-border-info: var(--color-text-info);
--color-border-success: var(--color-text-success);
--color-border-warning: var(--color-text-warning);
--color-border-error: var(--color-text-error);
```
