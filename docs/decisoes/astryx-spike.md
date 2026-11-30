# Spike técnico do design system Astryx (seção 21.10)

- Status: concluído com ressalvas (ver "Pendências e decisões para o dono do produto")
- Data: 2026-11-30
- Versões: Next.js 16.4.6, React 19.3.0, Tailwind 4.3.3, Astryx 0.7.17 (core, theme-neutral, cli), Recharts, React Hook Form + Zod, Playwright (Chromium 159)
- Como foi medido: `pnpm build && next start` (Turbopack) + specs do Playwright em três perfis: desktop `America/Sao_Paulo`, desktop `UTC` e Pixel 7 (toque, `America/Sao_Paulo`). 37 verificações passaram, 2 foram puladas de propósito (medição de peso só no desktop). O código do spike (`app/spike`, `tests/spike`, `playwright.spike.config.ts`) foi removido ao final; só o `CampoMoeda` foi promovido a `components/comuns/campo-moeda.tsx`.

## Resultado por item do checklist

| # | Item | Resultado | Evidência |
| --- | --- | --- | --- |
| 1 | Camadas CSS e `className` vencendo | **Aprovado** | `px-16` (Tailwind) = 64 px no botão; botão sem utilitário = 12 px. Ordem de camadas em `app/globals.css` |
| 2 | Tema sem flash (SSR) | **Aprovado após correção** | Ver divergência D-A. Com JS desligado e com JS ligado, fundo, texto, botão e fonte são idênticos em claro e escuro (fundo `#f1f1f1` e `#1b1b1b`) |
| 3 | Locale `pt-BR` | **Aprovado** | `DateInput` ("Abrir calendário", "Selecione uma data"), `Table` ("Sem dados", "Selecionar todas as linhas"), `Pagination` ("Ir para a próxima página"), `Dialog` e `AppShell` ("Pular para o conteúdo") em português |
| 4 | `LinkProvider` com `next/link` | **Aprovado** | Navegação sem recarregar (variável global `window` sobrevive à navegação) |
| 5 | RHF + Zod com os campos da 21.8 | **Aprovado** | `TextInput`, `NumberInput`, `Selector`, `DateInput`, `Switch`; mensagens de erro via `status`; 5 erros do Zod exibidos nos campos |
| 6 | `DateInput` ↔ `@db.Date` | **Aprovado** | Valor `ISODateString` `2026-03-15` volta igual do servidor em `America/Sao_Paulo`, `UTC` e no mobile. Ver divergência D-B |
| 7 | `CampoMoeda` grava centavos | **Aprovado** | Digitar `1234` mostra `R$ 12,34` e grava `1234` |
| 8 | Override de cor por tenant em wrapper SSR | **Aprovado** | `--color-accent`, `--color-on-accent`, `--color-text-accent`, `--color-icon-accent` no `style` do wrapper. Verde `#16a34a` e amarelo `#ffeb3b` aplicados também com JS desligado. O texto sobre o destaque é escolhido por maior contraste WCAG (preto sobre o verde: 6,4:1, contra 3,3:1 do branco; preto sobre o amarelo: 17,2:1) |
| 9 | `AppShell`, `SideNav`, nav mobile e `BottomSheet` | **Aprovado** | Desktop: `SideNav` visível. Pixel 7: botão de navegação abre o menu com os mesmos itens. `BottomSheet` abre com o detalhe |
| 10 | `Table` com 500+ linhas | **Aprovado** | 600 linhas, ordenação (65 ms desktop, 305 ms emulando mobile), seleção da página (50), paginação, `emptyState` com busca sem resultado |
| 11 | `useToast` | **Aprovado** | Toast "Salvo no servidor" na região "Notificações" depois do retorno da Server Action |
| 12 | Vitrine em Android de entrada e Safari 17 | **Não verificável aqui** | Só há Chromium de desktop e emulação de Pixel 7. Falta aparelho de baixo custo e Safari 17 real. Continua pendente (ver abaixo) |
| 13 | Build com e sem Turbopack; `optimizePackageImports` | **Parcial** | Ver divergências D-C e D-D |
| 14 | Bundle da vitrine ≤ 200 KB JS gzip | **Reprovado como hipótese** | Ver divergência D-E |
| 15 | Recharts com tokens | **Aprovado** | Barra com `fill="var(--color-accent)"` resolve para o accent do tema (`rgb(27,27,27)` no claro); eixos com `var(--color-text-secondary)`; grade com `var(--color-border)` |

## Divergências do documento e como foram tratadas

- **D-A. O `Theme` só grava `data-astryx-theme` no `<html>` depois de hidratar** (efeito de layout em `Theme.js`). Sem JS, o `body` nascia com fonte do sistema e sem fundo, e trocava para Figtree e para o fundo do tema ao hidratar (flash de fonte e de fundo). Correção: `app/layout.tsx` marca `data-astryx-theme={defaultThemeSlug}` no `<html>` já no SSR, e `app/globals.css` aplica `background-color`, `color` e `font-family` do `body` pelos tokens do tema (camada `base`). Nada disso aparece no guia do documento.
- **D-B. Em toque, o `DateInput` vira `<input type="date">` nativo** (calendário do sistema). O valor continua ISO, então não há deslocamento de dia, mas testes E2E no mobile devem usar `fill("AAAA-MM-DD")` e não digitar `dd/mm/aaaa`. Digitar `15/03/2026` no campo nativo emulado resultou em `2026-12-03` (artefato da digitação por segmentos, não do componente).
- **D-C. `optimizePackageImports: ["@astryxdesign/core"]` não reduz nada com Turbopack.** O total de JS gzip da build é 837 KB com e sem a opção. O documento supõe redução. A opção foi mantida (custo zero, útil se o build voltar para webpack), mas **o item "confirmar que reduz o bundle" não se confirmou**.
- **D-D. Build com webpack (`next build --webpack`) compila e gera as rotas**, mas pesa mais (973 KB gzip no total contra 837 KB) e a ponte do Tailwind está configurada só para Turbopack (`turbopack.rules` com `@tailwindcss/turbopack`). O CSS gerado inclui os utilitários, mas as telas **não foram verificadas em navegador sob webpack**. Decisão: o produto é Turbopack-first; webpack fica como alternativa não suportada.
- **D-E. Peso de JS acima da meta de 200 KB gzip.** Medido em JS gzip da primeira carga (Chromium, `next start`):

  | Rota | JS gzip | LCP |
  | --- | --- | --- |
  | `/` (só providers, sem componente de tela) | 331 KB | ~65 ms |
  | `/spike/form` | 554 KB | ~30 ms |
  | `/spike` | 591 KB | ~45 ms |
  | `/spike/marca` (com Recharts) | 441 KB | ~25 ms |
  | `/spike/shell` | 639 KB | ~45 ms |

  O LCP local é irrelevante (rede local, máquina rápida); o número que importa é o peso. A **linha de base já passa de 200 KB**: React DOM (~63 KB), Sentry no cliente (~56 KB) e a infraestrutura do Astryx montada em `providers.tsx` (vários chunks de 20 a 60 KB). A meta da vitrine é uma hipótese do documento, mas como está **não é atingível sem mudanças de arquitetura**. Opções para decidir (não foram aplicadas): (1) carregar o Sentry do cliente de forma preguiçosa na vitrine; (2) uma vitrine com layout e providers mínimos (sem `Theme` completo, só tokens + componentes necessários); (3) subir a meta para algo como 350 KB gzip na primeira carga e medir em 4G real; (4) manter e medir só o LCP em aparelho de entrada. Isso precisa de decisão do dono do produto antes da fatia da vitrine (S6 em diante), não antes da Sprint 0.

## Observações úteis para as próximas telas

- Para medidas fixas em gráficos (altura), usar `VStack` com `height`/`width` (props do componente) em vez de `div` com `style`: o lint do projeto bloqueia `div` cru e `style` em nós do DOM.
- Nos testes E2E, preferir papéis e rótulos acessíveis (`getByRole`, `getByLabel`); `data-testid` funcionou em `VStack`, `Text` e `Button`, mas não vale depender disso em todo componente.
- A região de toast e a região `aria-live` repetem o texto: nos testes, consultar `getByRole("region", { name: "Notificações" })`.
- `Selector` com `presentation="adaptive"` aparece como `combobox` e também como `listbox` oculto com o mesmo rótulo: usar `getByRole("combobox", { name })`.
- Cache do Turbopack em `.next` serviu CSS antigo depois de editar `globals.css` com `next build` repetido; ao mexer em camadas, apagar `.next` antes de medir.

## Pendências e decisões para o dono do produto

1. Meta de peso da vitrine (D-E): qual opção seguir.
2. Aparelho Android de entrada e Safari 17 (item 12): testar manualmente (ou em serviço de dispositivos) o checkout da vitrine quando existir; incluir a telemetria de navegador citada no documento.
3. Webpack (D-D): confirmar que o projeto é Turbopack-only.
