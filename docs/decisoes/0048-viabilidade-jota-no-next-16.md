# ADR 0048 — Viabilidade do Jota no Next.js 16 (RF-402)

- **Status:** proposta substituída pelo [ADR 0049](0049-shadcn-no-piloto-de-pedidos.md)
- **Data:** 2026-12-03
- **Contexto:** foi solicitado migrar a experiência completa de pedidos (lista, filtros, Kanban e shell visual) do Astryx para o Jota, como piloto do RF-402. A seção 21 do documento de produto atualmente exige Astryx.

## Evidências

- O pacote público `@jota-ds/lib-react@1.0.7` declara licença MIT, autoria Meiuca e repositório `Meiuca/jota-ds-react`.
- `peerDependencies` declara `next: ^11`; este projeto usa Next.js 16.4.6 e React 19.3.0.
- O entrypoint `@jota-ds/lib-react/next` documentado pelo pacote cria componentes com `ssr: false`, não oferecendo renderização no servidor.
- O README público documenta o uso do pacote e o Storybook, mas não declara suporte ao Next.js 16.

Fontes consultadas: [package no npm](https://www.npmjs.com/package/@jota-ds/lib-react), [repositório do Jota DS](https://github.com/Meiuca/jota-ds-react) e o artefato publicado 1.0.7 (metadados, `package.json` e `next.js`).

## Opções

1. Instalar o pacote publicado apesar do peer incompatível, encapsular sua API e aceitar componentes somente no cliente. Isso preserva o runtime do pacote, com risco de incompatibilidade não suportada e perda de SSR.
2. Adaptar localmente os componentes necessários a partir do código MIT, preservar os avisos/licença e validar o resultado no Next.js 16. Isso mantém a linguagem visual do Jota, mas cria uma manutenção local.
3. Manter Astryx no piloto e não migrar até a Meiuca publicar compatibilidade com Next.js 16.

## Recomendação técnica

Preferir a opção 2, sujeita à confirmação do dono do produto: o pacote em sua forma publicada não satisfaz a condição de compatibilidade do handoff; a licença MIT permite adaptação conforme seus termos. A escolha altera a seção 21, as instruções de agentes e o escopo do piloto. Nenhuma dependência foi adicionada e nenhum componente foi alterado enquanto a decisão está pendente.

## Consequências

Após a decisão, atualizar esta ADR, a seção 19 e a seção 21; registrar no SDD do piloto os componentes/fonte usados; então implementar e validar RF-402 sem alterar APIs, filtros, permissões ou comportamento de pedidos.
