# extractable-components.md

Projeto Pratio (Next.js 16 + Astryx). Componentes que aparecem em várias telas e podem virar DraftComponents.

## Layout Components

## AppShellProdutor
- Source: `components/shell/shell-do-app.tsx`
- Category: layout
- Description: AppShell do Astryx com banner de confirmação de e-mail, TopNav (Pratio + nome do negócio + menu do usuário) e SideNav em gaveta no celular
- Extractable props: activeItem (string, default: "/hoje"), nomeDoNegocio (string, default: "Doces da Ana"), showEmailBanner (boolean, default: false)
- Hardcoded: textos do menu, seções Operação/Catálogo/Negócio, rótulos dos itens

## NavegacaoProdutor
- Source: `components/shell/navegacao.ts`
- Category: layout
- Description: Lista de itens Hoje, Pedidos, Cardápios, Produtos, Receitas, Insumos, Clientes (em breve), Configuração inicial, Configurações
- Extractable props: activeItem (string, default: "/hoje")
- Hardcoded: rótulos e rotas

## CascaAuth
- Source: `components/auth/casca-auth.tsx`
- Category: layout
- Description: Cartão centralizado com marca Pratio para login, cadastro e recuperação de senha
- Extractable props: none
- Hardcoded: logotipo textual "Pratio"

## CabecalhoVitrine (a criar)
- Source: `components/cardapios/vitrine-cardapio.tsx` (bloco inicial em Card)
- Category: layout
- Description: Nome do negócio, descrição, título do cardápio e período; hoje sem logo e sem cor da marca
- Extractable props: nomeDoNegocio (string), corPrimaria (string, default: "#16A34A"), logoUrl (string | null)
- Hardcoded: textos "Pedidos para ..."

## Basic Components

## CartaoProdutoVitrine
- Source: `components/cardapios/vitrine-cardapio.tsx`
- Category: basic
- Description: Card com nome, descrição, preço por unidade e campo de quantidade
- Extractable props: quantidade (number, default: 0)
- Hardcoded: formato de moeda BRL

## CartaoPedidoKanban
- Source: `components/pedidos/lista-de-pedidos.tsx`
- Category: basic
- Description: Cartão "#numero · cliente" com data e total dentro de uma coluna de status
- Extractable props: status (string, default: "PENDENTE"), count (number)
- Hardcoded: formato da data e da moeda

## CampoMoeda
- Source: `components/comuns/campo-moeda.tsx`
- Category: basic
- Description: Campo em reais que grava centavos
- Extractable props: none
- Hardcoded: prefixo R$

## BannerOnboarding
- Source: `app/(app)/hoje/page.tsx`
- Category: basic
- Description: Banner informativo "Falta pouco para o seu negócio ficar pronto" com botão Continuar configuração
- Extractable props: showBanner (boolean, default: true)
- Hardcoded: textos
