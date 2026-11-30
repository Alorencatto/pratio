# Pratio — UX mobile e funil de ativação (design)

- Data: 2026-11-30
- Status: em implementação (Ondas 0 e 1)
- Alinhamento com a árvore atual: o tema vigente do app é `pratio` (ADR 0009, `astryx-themes.ts`), preservado em vez de `neutral`; `components/pedidos/quadro-kanban.tsx` é mantido no desktop enquanto `KanbanEmAbas` atende o celular; nenhum `style` inline é usado (ESLint `react/forbid-dom-props`).
- Escopo: interface do produtor no celular, vitrine pública e checkout, telemetria do funil, endurecimento (PWA, fila, limites)
- Fontes: execução local do commit `5d895a1` em Pixel 7 (Playwright), leitura do código, `docs/produto-saas.md` (seções 3, 12, 17, 21, 22.5), ADR 0011, contexto do Superdesign em `.superdesign/init/`

## 1. Problema

O Pratio já cobre o fluxo de ponta a ponta (cadastro → onboarding → catálogo → cardápio → vitrine → pedido → acompanhamento), mas no celular, que é onde o produtor trabalha, ele ainda parece um painel de desktop encolhido. Medimos três tipos de problema:

1. **Bugs que quebram a primeira impressão.** O cadastro espera o envio do e-mail (30,5 s quando o SMTP falha). O onboarding pula o passo 2: um toque em "Continuar" grava a configuração em cerca de 70 ms e manda para /hoje. As chamadas `fetch` não renovam a sessão, que expira em 15 min. "Avançar para cancelado" aparece como botão primário, sem confirmação.
2. **Ergonomia.** 22 de 23 alvos de toque no detalhe do pedido têm menos de 44 px (Button md tem 32 px, NumberInput 24 px). O corpo do texto tem 14 px. Produto e receita usam duas colunas, e o formulário fica com cerca de 110 px de largura. Cardápios aparecem numa tabela de 6 colunas. Não há navegação inferior, skeletons, `loading.tsx` nem `error.tsx`. Status e datas aparecem crus ("PENDENTE", "2026-12-02").
3. **Funil sem medição e vitrine sem marca.** Nenhum evento da seção 17 está instrumentado. A vitrine não usa `logoUrl` nem `corPrimaria` (o service busca os dois, mas eles não chegam ao componente). O checkout não mostra os itens nem o total. O Pix é só a chave em texto, o WhatsApp não é link e não há OG image.

## 2. Objetivo e métricas (seção 17)

- Ativação: pelo menos 60% dos negócios com o 1º pedido em até 7 dias.
- Tempo até o 1º cardápio publicado: no máximo 30 min.
- Retenção W4: pelo menos 40%.
- Metas novas deste trabalho:
  - Cadastro responde em menos de 1 s (p95) mesmo com o e-mail fora do ar.
  - 100% dos alvos com pelo menos 44 px nas telas Hoje, Pedidos, Detalhe, Vitrine e Checkout (teste E2E no projeto `mobile`).
  - Checkout da vitrine com no máximo 3 toques depois de escolher os itens.

## 3. Abordagens consideradas

| Abordagem | Prós | Contras | Decisão |
| --- | --- | --- | --- |
| A. Redesign completo antes da S6 | Visual coeso | Atrasa S6/S7; muito retrabalho se os fluxos mudarem | Não |
| **B. Ondas incrementais: correções → base mobile → vitrine com S7 → telemetria → S9** | Cada onda entrega valor e é testável; respeita a ordem das fatias da seção 22.5 | Exige disciplina para não misturar ondas | **Escolhida** |
| C. Só corrigir os bugs | Barato | Não ataca a ergonomia nem o funil | Não |

## 4. Design

### Onda 0: correções antes da S6 (5 tarefas)

- RF-001: o e-mail de verificação sai depois da resposta (`after()` do Next) e o envio ganha timeout de 5 s.
- RF-003: o onboarding respeita os 2 passos (os botões têm `key` diferente; Concluir chama `handleSubmit` por `onClick`, sem `type="submit"`). O checklist mostra o progresso real e deixa de usar o texto "conforme os módulos forem chegando".
- RF-002: `enviarJson` tenta `/api/auth/refresh` uma vez no 401 (renovação única compartilhada) e repete a chamada. Se a renovação falhar, vai para `/login?destino=`.
- RF-402/RF-307: `lib/domain/rotulos.ts` reúne os rótulos de status, pagamento e método e as datas pt-BR ("Hoje", "Amanhã", "qua., 2 de dez."), usados no detalhe, no kanban e no acompanhamento público.
- RF-408: "Cancelado" sai da lista de avanços. O cancelamento abre um `AlertDialog` destrutivo que pede o motivo. Os avanços passam a usar verbos ("Confirmar pedido", "Iniciar produção").

### Onda 1: base mobile (7 tarefas)

- Alvos de toque com pelo menos 44 px no celular (`@media (pointer: coarse), (max-width: 768px)`), e corpo de 16 px nas telas operacionais.
- Navegação inferior (Hoje, Pedidos, Cardápios, Mais) e botão flutuante "+ Pedido" no celular. "Configuração inicial" sai do menu depois de concluída, e "Clientes" fica oculto até a S7.
- `loading.tsx` com `Skeleton`, mais `error.tsx` e `not-found.tsx` nas rotas do produtor e da vitrine (seção 12).
- Produto e receita em uma coluna no celular, com o resumo de custo e preço fixo no rodapé.
- Cardápios como cards no celular, com o botão "Compartilhar" (`navigator.share`, que copia o link quando não há suporte).
- Kanban em abas por status no celular (`TabList`), com a contagem em cada aba.
- Detalhe do pedido dividido em componentes de até 300 linhas: a ação principal fica fixa no rodapé e as ações secundárias em seções recolhíveis.

### Onda 2: vitrine e checkout, junto com a S7 (esqueleto)

Marca (logo e cor) no cabeçalho, `generateMetadata` com OG image, cards de produto com stepper de 44 px, carrinho fixo, checkout com resumo e "Voltar", `RadioList` em Recebimento, Pix BR Code (`lib/domain/pix.ts`, QR e copia-e-cola), WhatsApp clicável, aviso de pedido novo ao produtor (e-mail agora, push na Onda 4), e um único `<main>` por página.

### Onda 3: telemetria (esqueleto)

Tabela `EventoProduto` por tenant (sem dados pessoais). Eventos da seção 17: `cadastro`, `onboarding_passo`, `produto_criado`, `cardapio_publicado`, `pedido_criado`, `pedido_pago`, `lista_compras_gerada`. Web Vitals via `useReportWebVitals` para o Sentry. Painel de funil no backoffice.

### Onda 4: S9 e PWA (esqueleto)

Manifest, ícones e service worker de shell (D11). Fila pg-boss para e-mail e avisos. Rate limit em Postgres por slug e telefone. Cache da vitrine com `cacheTag` por tenant. Prettier com `printWidth` 120 para acabar com linhas de mais de 1.000 caracteres. E2E da jornada completa no celular.

## 5. Componentes e limites

- Novos: `lib/domain/rotulos.ts`, `components/shell/navegacao-inferior.tsx`, `components/pedidos/{dialogo-cancelamento,acoes-de-status,painel-pagamento}.tsx`, `components/cardapios/cartao-cardapio.tsx`, `components/comuns/compartilhar.tsx`, `app/(app)/**/loading.tsx`, `app/(app)/error.tsx`, `app/not-found.tsx`.
- Regras do AGENTS.md:
  - Astryx só com import por caminho, sem `<div>`, `<button>` ou `<a>` crus (o `<nav>` é permitido).
  - Componentes com no máximo 300 linhas.
  - Dinheiro em centavos.
  - `ISODateString`, sem `new Date("YYYY-MM-DD")`.
  - `prismaDoTenant` nas consultas de tenant.
  - `<Suspense>` com Cache Components.

## 6. Erros e testes

- Unitário (`pnpm test:unit`): rótulos e datas, refresh do cliente, `pix.ts` (CRC16) na Onda 2.
- Integração (`pnpm test:isolamento`): cadastro sem esperar o e-mail, eventos por tenant (Onda 3), rate limit no Postgres (Onda 4).
- E2E (`pnpm test:e2e`, projetos `desktop` e `mobile`): onboarding em 2 passos, cancelamento com diálogo, alvos de 44 px, navegação inferior, kanban em abas, checkout com resumo.

## 7. Premissas (registradas no lugar das perguntas do brainstorming)

1. O alvo principal é o celular (Pixel 7, 412 px), e o desktop não pode regredir.
2. O tema continua Astryx `neutral`; a marca do negócio só colore a vitrine.
3. Pix continua manual (ADR 0011): o BR Code estático é gerado a partir da chave, sem PSP.
4. Upload de imagem fica fora até existir storage. A Onda 2 aceita a `logoUrl` por URL.
5. A Onda 0 entra antes da S6. A Onda 2 acompanha a S7, porque mexe no checkout e nos clientes.
6. Não há orçamento para ferramentas pagas além dos drafts do Superdesign. Foram gerados 5 drafts mobile (412×915) no projeto "Pratio — redesign mobile", sem imagens nem vídeos pagos. Eles são direção visual; o código segue o Astryx.

## 8. Drafts de referência (Superdesign)

- Projeto: https://superdesign.dev/teams/b125dee8-8adf-4837-a280-19d15836a545/projects/61d7e30b-5c1b-46fa-a138-5b02a04e6778
- Hoje (S6): https://p.superdesign.dev/draft/9a3c378c-ef09-4633-81c4-e38ae41e82c9
- Detalhe do pedido: https://p.superdesign.dev/draft/9da9e611-67b9-44c5-abf4-304c3d15084f
- Vitrine: https://p.superdesign.dev/draft/3fef99cd-2b7d-49db-9252-feb59578c503
- Checkout e Pix: https://p.superdesign.dev/draft/c294ebe4-5926-4d0b-bcfc-0bd7d55831d2
- Onboarding (passo 2): https://p.superdesign.dev/draft/97527797-91d7-470b-9c44-4da11fc1243b

## 9. Fora de escopo

Redesign do backoffice, i18n além de pt-BR, app nativo, pagamento integrado (PSP), impersonação.

## 10. Autorrevisão

- Placeholders: nenhum "TBD"; as ondas 2–4 são esqueletos intencionais, com planos próprios.
- Consistência: cada onda cita RF e arquivos reais do commit `5d895a1`.
- Escopo: grande demais para um plano só. Por isso há um plano detalhado (ondas 0–1) e três esqueletos.
- Ambiguidade: o comportamento do 401 está definido (uma tentativa e depois o login); as datas usam o fuso do tenant.
