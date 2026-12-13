# ADR 0091 · Migração do design system do Pratio

**Estado:** proposta para validação do Augusto.

A exclusividade do Astryx na seção 21 do documento de produto e na regra 6 de AGENTS.md dá lugar ao shadcn/ui com Base UI, Tailwind CSS 4 e React 19. O [ADR 0009](0009-tema-pratio.md) segue como histórico do tema. Os ADRs [0049](0049-shadcn-no-piloto-de-pedidos.md) e [0053](0053-pedidos-no-padrao-do-painel.md) registram o piloto e a volta de Pedidos ao padrão do painel. Pedidos permanece no Astryx até sua onda.

1. Os dois sistemas leem `styles/tokens-pratio.css`. A paleta do editor Astryx usa acento oliva, neutro quente e superfícies preenchidas.
2. Cada onda migra a rota inteira, incluindo página, loading, error e componentes, e reduz `LEGADO_ASTRYX` no ESLint. Astryx fica legado até a Onda 6.
3. Arquivos legados usam Astryx. Arquivos migrados usam o kit em `components/ui` e wrappers em `components/comuns-v2`. A moldura da Onda 1 pode envolver páginas legadas.
4. Base UI, Sonner, cmdk e react-day-picker ficam encapsulados em `components/ui`. O `components.json` usa `base-nova`, gerado pelo CLI shadcn 4.24.1. O botão inicial é usado pela amostra.

## Verificações para as ondas

- O inventário inclui 190 arquivos de teste e 34 arquivos com imports diretos de hooks do Astryx. Revise os seletores e helpers de Playwright em `tests/e2e/{ajudantes,pedidos,producao,estoque}` na onda de cada fluxo. Confira regiões aria-live, diálogos e menus no celular. Use a busca `rg 'useToast|useMediaQuery|useLayer|useTheme' app components` para revisar hooks por rota.
- `providers.tsx` ainda concentra tema, camadas, links e mensagens pt-BR do Astryx. A Onda 1 precisa validar preferência do sistema, modo salvo, hidratação e navegação entre rotas.
- A folha de estilo autenticada de marca do [ADR 0013](0013-marca-por-tenant.md), RF-005, aplica a cor no escopo do shell por `--primary` e `--primary-foreground`. O texto branco ou preto é escolhido por contraste. A validação ao salvar a configuração continua seguindo a regra existente.
- A amostra em `/amostra-design` usa dados fictícios de Hoje e Produção em documentos separados. Valide em 1280 e 390 px, nos modos claro e escuro. A aprovação da paleta, da Fraunces e da densidade precede a Fase 2.

O servidor de desenvolvimento usa Turbopack, assim como o build, para processar os utilitários Tailwind 4 com o loader que o projeto já configura.
