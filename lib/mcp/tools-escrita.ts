import type { McpServer } from "@modelcontextprotocol/server"

import {
  comoContextoAssistenteMcp,
  contextoMcpAtual,
  exigirEscopoEscrita,
} from "@/lib/auth/mcp"
import {
  esquemaMcpAcaoId,
  esquemaMcpListaMarcarComprado,
  esquemaMcpPedidoCancelar,
  esquemaMcpPedidoMudarStatus,
  esquemaMcpPedidoPreparar,
  esquemaMcpPedidoRegistrarPagamento,
  esquemaMcpSaida,
} from "@/lib/schemas/mcp"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"

import {
  ANOTACAO_DESTRUTIVA,
  ANOTACAO_ESCRITA,
  ANOTACAO_ESCRITA_IDEMPOTENTE,
  chavePreparo,
  executarTool,
  textoDaPrevia,
} from "./tools-comum"
import { registrarToolsEscritaComprasMcp } from "./tools-escrita-compras"

/** Tools de escrita M2 + compra JSON (RF-1303, RF-1305). */
export function registrarToolsEscritaMcp(server: McpServer): void {
  server.registerTool(
    "pratio_pedido_preparar",
    {
      title: "Preparar criação de pedido",
      description:
        "Prepara criação de pedido (não grava ainda). Use pratio_clientes e pratio_produtos para obter IDs. Parâmetros: clienteId, itens[{produtoId,quantidade,observacao?}], tipoEntrega (RETIRADA|ENTREGA), dataEntrega (AAAA-MM-DD), taxaEntregaCentavos, enderecoEntrega? (obrigatório se ENTREGA), desconto?, descontoMotivo?, confirmarAoCriar?, idempotencyKey?. confirmarAoCriar: Este campo não grava o pedido e não substitui pratio_acao_confirmar. true significa que, após a confirmação, o pedido nasce confirmado. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpPedidoPreparar,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_pedido_preparar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoPreparar.parse(args)
        const { idempotencyKey: chave, ...parametros } = entrada
        const payload = {
          tipo: "PEDIDO_CRIAR" as const,
          parametros: {
            ...parametros,
            confirmarAoCriar: parametros.confirmarAoCriar ?? false,
          },
        }
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          payload,
          chavePreparo(mcp.tokenId, chave, payload),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_pedido_mudar_status",
    {
      title: "Preparar mudança de status do pedido",
      description:
        "Prepara mudança de status (não aplica ainda). Não cancela pedido: use pratio_pedido_cancelar. Parâmetros: numero, status (PENDENTE…ENTREGUE), idempotencyKey opcional. Depois use pratio_acao_confirmar com o acaoId retornado.",
      inputSchema: esquemaMcpPedidoMudarStatus,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_pedido_mudar_status", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoMudarStatus.parse(args)
        const payload = {
          tipo: "PEDIDO_MUDAR_STATUS" as const,
          parametros: { numero: entrada.numero, status: entrada.status },
        }
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          payload,
          chavePreparo(mcp.tokenId, entrada.idempotencyKey, payload),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_pedido_cancelar",
    {
      title: "Preparar cancelamento de pedido",
      description:
        "Prepara o cancelamento de um pedido (não aplica ainda). Parâmetros: numero, motivo (mínimo 3 caracteres), idempotencyKey opcional. Confirme com pratio_acao_confirmar. Respeita papéis Dono/Gerente/Atendente, motivo, estorno de estoque/pacotes e bloqueio de pedido iFood. pratio_acao_cancelar só descarta uma prévia, não cancela o pedido.",
      inputSchema: esquemaMcpPedidoCancelar,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_DESTRUTIVA,
    },
    async (args) =>
      executarTool("pratio_pedido_cancelar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoCancelar.parse(args)
        const payload = {
          tipo: "PEDIDO_CANCELAR" as const,
          parametros: { numero: entrada.numero, motivo: entrada.motivo },
        }
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          payload,
          chavePreparo(mcp.tokenId, entrada.idempotencyKey, payload),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_pedido_registrar_pagamento",
    {
      title: "Preparar registro de pagamento",
      description:
        "Prepara registro de pagamento (não aplica ainda). Parâmetros: numero, metodo (PIX|DINHEIRO|CARTAO|TRANSFERENCIA|OUTRO), valorCentavos (inteiro) ou valorReais, idempotencyKey opcional. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpPedidoRegistrarPagamento,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_pedido_registrar_pagamento", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpPedidoRegistrarPagamento.parse(args)
        const payload = {
          tipo: "PEDIDO_REGISTRAR_PAGAMENTO" as const,
          parametros: {
            numero: entrada.numero,
            metodo: entrada.metodo,
            valorCentavos: entrada.valorCentavos,
          },
        }
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          payload,
          chavePreparo(mcp.tokenId, entrada.idempotencyKey, payload),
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
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_lista_marcar_comprado", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpListaMarcarComprado.parse(args)
        const payload = {
          tipo: "LISTA_MARCAR_COMPRADO" as const,
          parametros: { listaId: entrada.listaId, itens: entrada.itens },
        }
        const resultado = await prepararAcao(
          comoContextoAssistenteMcp(mcp),
          payload,
          chavePreparo(mcp.tokenId, entrada.idempotencyKey, payload),
        )
        return { dados: resultado, texto: textoDaPrevia(resultado) }
      }),
  )

  server.registerTool(
    "pratio_acao_confirmar",
    {
      title: "Confirmar ação pendente",
      description:
        "Confirma uma ação preparada (criação ou cancelamento de pedido, status, pagamento, lista ou compra). Parâmetro: acaoId (preferível) ou \"ultima\" quando houver só uma prévia pendente.",
      inputSchema: esquemaMcpAcaoId,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA_IDEMPOTENTE,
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
      title: "Descartar prévia pendente",
      description:
        "Descarta uma ação ainda pendente (prévia). Não cancela um pedido. Para cancelar pedido use pratio_pedido_cancelar. Parâmetro: acaoId (preferível) ou \"ultima\" quando houver só uma prévia pendente.",
      inputSchema: esquemaMcpAcaoId,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA_IDEMPOTENTE,
    },
    async (args) =>
      executarTool("pratio_acao_cancelar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpAcaoId.parse(args)
        const resultado = await resolverAcao(comoContextoAssistenteMcp(mcp), entrada.acaoId, "cancelar")
        return { dados: resultado, texto: "Prévia cancelada. O pedido em si não foi alterado." }
      }),
  )

  server.registerTool(
    "pratio_acao_desfazer",
    {
      title: "Desfazer ação executada",
      description:
        "Desfaz uma ação executada dentro do prazo (5 minutos), com as mesmas regras do assistente por chat. Não vale para criação nem cancelamento de pedido. Parâmetro: acaoId.",
      inputSchema: esquemaMcpAcaoId,
      outputSchema: esquemaMcpSaida,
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

  registrarToolsEscritaComprasMcp(server)
}
