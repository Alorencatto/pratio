import type { McpServer } from "@modelcontextprotocol/server"

import { comoContextoConsulta, contextoMcpAtual } from "@/lib/auth/mcp"
import { esquemaMcpSaida } from "@/lib/schemas/mcp"
import {
  esquemaMcpCardapio,
  esquemaMcpComparativo,
  esquemaMcpMensagemPedido,
  esquemaMcpOrdemDoDia,
  esquemaMcpPeriodoProducao,
  esquemaMcpPixPedido,
} from "@/lib/schemas/mcp-catalogo"
import {
  consultaCardapio,
  consultaComparativo,
  consultaMarcacoesPeriodo,
  consultaMensagemPedido,
  consultaOrdemDoDia,
  consultaOrdensPeriodo,
  consultaPixPedido,
} from "@/lib/services/assistente/consultas-leitura-operacao"

import { ANOTACAO_LEITURA, executarTool } from "./tools-comum"

function ctx() {
  return comoContextoConsulta(contextoMcpAtual())
}

/** Produção, Pix e mensagem do catálogo expandido (RF-1308 / #213). */
export function registrarToolsLeituraOperacaoMcp(server: McpServer): void {
  server.registerTool("pratio_ordem_do_dia", {
    title: "Ordem de produção do dia",
    description: "Ordem de produção do dia. Parâmetro opcional data (AAAA-MM-DD); sem data usa hoje. Exige módulo Estoque. pratio_producao continua sendo a necessidade planejada.",
    inputSchema: esquemaMcpOrdemDoDia,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_ordem_do_dia", async () => {
    const entrada = esquemaMcpOrdemDoDia.parse(args ?? {})
    return consultaOrdemDoDia(ctx(), entrada.data)
  }))

  server.registerTool("pratio_ordens_periodo", {
    title: "Ordens do período",
    description: "Ordens de produção do período. Parâmetros: inicio (AAAA-MM-DD), fim opcional. Máximo 31 dias. Exige módulo Estoque.",
    inputSchema: esquemaMcpPeriodoProducao,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_ordens_periodo", async () => consultaOrdensPeriodo(ctx(), esquemaMcpPeriodoProducao.parse(args))))

  server.registerTool("pratio_marcacoes_periodo", {
    title: "Marcações do período",
    description: "Marcações leves de produção do período. Parâmetros: inicio (AAAA-MM-DD), fim opcional. Máximo 31 dias.",
    inputSchema: esquemaMcpPeriodoProducao,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_marcacoes_periodo", async () => consultaMarcacoesPeriodo(ctx(), esquemaMcpPeriodoProducao.parse(args))))

  server.registerTool("pratio_pix_pedido", {
    title: "Pix do pedido",
    description: "Gera o texto Pix do saldo a cobrar. Parâmetro: numero do pedido. Só leitura: não registra pagamento.",
    inputSchema: esquemaMcpPixPedido,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_pix_pedido", async () => {
    const entrada = esquemaMcpPixPedido.parse(args)
    return consultaPixPedido(ctx(), entrada.numero)
  }))

  server.registerTool("pratio_mensagem_pedido", {
    title: "Mensagem do pedido",
    description: "Monta o texto da mensagem do pedido. Parâmetros: numero, evento. Só gera o texto; não envia WhatsApp.",
    inputSchema: esquemaMcpMensagemPedido,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_mensagem_pedido", async () => consultaMensagemPedido(ctx(), esquemaMcpMensagemPedido.parse(args))))

  server.registerTool("pratio_cardapio", {
    title: "Cardápio publicado do dia",
    description: "Consulta o cardápio publicado para uma data (AAAA-MM-DD); sem data usa hoje no fuso do negócio. Só leitura: não publica nem edita cardápio.",
    inputSchema: esquemaMcpCardapio,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_cardapio", async () => {
    const entrada = esquemaMcpCardapio.parse(args ?? {})
    return consultaCardapio(ctx(), entrada.data)
  }))

  server.registerTool("pratio_comparativo", {
    title: "Comparativo de preços de mercado",
    description: "Consulta o comparativo de preços de mercado dos insumos (busca?, marca?, listaId?). Só leitura: não grava ligação, preço nem ficha. Cozinha não vê.",
    inputSchema: esquemaMcpComparativo,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_comparativo", async () => consultaComparativo(ctx(), esquemaMcpComparativo.parse(args ?? {}))))
}
