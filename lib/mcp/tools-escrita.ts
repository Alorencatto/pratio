import type { McpServer } from "@modelcontextprotocol/server"

import {
  comoContextoAssistenteMcp,
  contextoMcpAtual,
  exigirEscopoEscrita,
} from "@/lib/auth/mcp"
import {
  esquemaMcpAcaoId,
  esquemaMcpCompraLerItens,
  esquemaMcpCompraPreparar,
  esquemaMcpListaMarcarComprado,
  esquemaMcpPedidoMudarStatus,
  esquemaMcpPedidoPreparar,
  esquemaMcpPedidoRegistrarPagamento,
} from "@/lib/schemas/mcp"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { lerCompraPorItens } from "@/lib/services/assistente/compras-leitura"

import {
  ANOTACAO_DESTRUTIVA,
  ANOTACAO_ESCRITA,
  chavePreparo,
  executarTool,
  textoDaPrevia,
} from "./tools-comum"

/** Tools de escrita M2 + compra JSON (RF-1303, RF-1305). */
export function registrarToolsEscritaMcp(server: McpServer): void {
  server.registerTool(
    "pratio_pedido_preparar",
    {
      title: "Preparar criação de pedido",
      description:
        "Prepara criação de pedido (não grava ainda). Use pratio_clientes e pratio_produtos para obter IDs. Parâmetros: clienteId, itens[{produtoId,quantidade,observacao?}], tipoEntrega (RETIRADA|ENTREGA), dataEntrega (AAAA-MM-DD), taxaEntregaCentavos, enderecoEntrega? (obrigatório se ENTREGA), confirmarAoCriar?, idempotencyKey?. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpPedidoPreparar,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_pedido_preparar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoPreparar.parse(args)
        const { idempotencyKey: chave, ...parametros } = entrada
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          {
            tipo: "PEDIDO_CRIAR",
            parametros: {
              ...parametros,
              confirmarAoCriar: parametros.confirmarAoCriar ?? false,
            },
          },
          chavePreparo(mcp.tokenId, chave),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_pedido_mudar_status",
    {
      title: "Preparar mudança de status do pedido",
      description:
        "Prepara mudança de status (não aplica ainda). Parâmetros: numero, status (PENDENTE…ENTREGUE), idempotencyKey opcional. Depois use pratio_acao_confirmar com o acaoId retornado.",
      inputSchema: esquemaMcpPedidoMudarStatus,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_pedido_mudar_status", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoMudarStatus.parse(args)
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          { tipo: "PEDIDO_MUDAR_STATUS", parametros: { numero: entrada.numero, status: entrada.status } },
          chavePreparo(mcp.tokenId, entrada.idempotencyKey),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_pedido_registrar_pagamento",
    {
      title: "Preparar registro de pagamento",
      description:
        "Prepara registro de pagamento (não aplica ainda). Parâmetros: numero, metodo (PIX|DINHEIRO|CARTAO|TRANSFERENCIA|OUTRO), valorReais, idempotencyKey opcional. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpPedidoRegistrarPagamento,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_pedido_registrar_pagamento", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoRegistrarPagamento.parse(args)
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          {
            tipo: "PEDIDO_REGISTRAR_PAGAMENTO",
            parametros: {
              numero: entrada.numero,
              metodo: entrada.metodo,
              valorCentavos: Math.round(entrada.valorReais * 100),
            },
          },
          chavePreparo(mcp.tokenId, entrada.idempotencyKey),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_lista_marcar_comprado",
    {
      title: "Preparar marcação na lista de compras",
      description:
        "Prepara marcar/desmarcar itens comprados. Parâmetros: itens[{insumo,comprado}], listaId opcional, idempotencyKey opcional. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpListaMarcarComprado,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_lista_marcar_comprado", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpListaMarcarComprado.parse(args)
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          {
            tipo: "LISTA_MARCAR_COMPRADO",
            parametros: { listaId: entrada.listaId, itens: entrada.itens },
          },
          chavePreparo(mcp.tokenId, entrada.idempotencyKey),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_acao_confirmar",
    {
      title: "Confirmar ação pendente",
      description: "Confirma uma ação preparada (status, pagamento, lista ou compra). Parâmetro: acaoId (ou \"ultima\").",
      inputSchema: esquemaMcpAcaoId,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_acao_confirmar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpAcaoId.parse(args)
        const resultado = await resolverAcao(comoContextoAssistenteMcp(mcp), entrada.acaoId, "confirmar")
        const texto =
          resultado && typeof resultado === "object" && "texto" in resultado && typeof resultado.texto === "string"
            ? resultado.texto
            : "Ação confirmada."
        return { dados: resultado, texto }
      }),
  )

  server.registerTool(
    "pratio_acao_cancelar",
    {
      title: "Cancelar ação pendente",
      description: "Cancela uma ação ainda pendente. Parâmetro: acaoId (ou \"ultima\").",
      inputSchema: esquemaMcpAcaoId,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_acao_cancelar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpAcaoId.parse(args)
        const resultado = await resolverAcao(comoContextoAssistenteMcp(mcp), entrada.acaoId, "cancelar")
        return { dados: resultado, texto: "Ação cancelada." }
      }),
  )

  server.registerTool(
    "pratio_acao_desfazer",
    {
      title: "Desfazer ação executada",
      description:
        "Desfaz uma ação executada dentro do prazo (5 minutos), com as mesmas regras do assistente por chat. Parâmetro: acaoId.",
      inputSchema: esquemaMcpAcaoId,
      annotations: ANOTACAO_DESTRUTIVA,
    },
    async (args) =>
      executarTool("pratio_acao_desfazer", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpAcaoId.parse(args)
        const resultado = await resolverAcao(comoContextoAssistenteMcp(mcp), entrada.acaoId, "desfazer")
        const texto =
          resultado && typeof resultado === "object" && "texto" in resultado && typeof resultado.texto === "string"
            ? resultado.texto
            : "Ação desfeita."
        return { dados: resultado, texto }
      }),
  )

  server.registerTool(
    "pratio_compra_ler_itens",
    {
      title: "Ler itens de compra (JSON)",
      description:
        "Cria rascunho de compra a partir de itens JSON (sem foto). Parâmetros: itens[{descricao,quantidade,unidade,precoTotal|precoTotalCentavos,…}], estabelecimento?, data?. Retorna rascunhoId e texto; depois use pratio_compra_preparar.",
      inputSchema: esquemaMcpCompraLerItens,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_compra_ler_itens", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpCompraLerItens.parse(args)
        const resultado = await lerCompraPorItens(comoContextoAssistenteMcp(mcp), {
          estabelecimento: entrada.estabelecimento ?? null,
          data: entrada.data ?? null,
          itens: entrada.itens,
        })
        return {
          dados: resultado,
          texto: "texto" in resultado && typeof resultado.texto === "string"
            ? resultado.texto
            : "Rascunho de compra criado.",
        }
      }),
  )

  server.registerTool(
    "pratio_compra_preparar",
    {
      title: "Preparar registro de compra",
      description:
        "Prepara COMPRA_REGISTRAR a partir de um rascunho. Parâmetros: rascunhoId, itens?[{chave,insumoId}], fornecedorId?, data?, idempotencyKey?. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpCompraPreparar,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_compra_preparar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpCompraPreparar.parse(args)
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          {
            tipo: "COMPRA_REGISTRAR",
            parametros: {
              rascunhoId: entrada.rascunhoId,
              itens: entrada.itens,
              fornecedorId: entrada.fornecedorId,
              data: entrada.data,
            },
          },
          chavePreparo(mcp.tokenId, entrada.idempotencyKey),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )
}
