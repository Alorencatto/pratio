import type { McpServer } from "@modelcontextprotocol/server"

import { comoContextoConsulta, contextoMcpAtual } from "@/lib/auth/mcp"
import { esquemaMcpSaida } from "@/lib/schemas/mcp"
import {
  esquemaMcpAlergenicos,
  esquemaMcpClientePedidos,
  esquemaMcpCompra,
  esquemaMcpCompras,
  esquemaMcpEstoqueProdutos,
  esquemaMcpFornecedores,
  esquemaMcpLotes,
  esquemaMcpMovimentacoesInsumo,
  esquemaMcpNutricao,
  esquemaMcpPacoteExtrato,
  esquemaMcpPacotesCliente,
  esquemaMcpPeriodoFinanceiro,
  esquemaMcpReceita,
  esquemaMcpReceitas,
} from "@/lib/schemas/mcp-catalogo"
import {
  consultaAlergenicos,
  consultaClientePedidos,
  consultaCmv,
  consultaCompra,
  consultaCompras,
  consultaEstoqueProdutos,
  consultaFechamento,
  consultaFornecedores,
  consultaLotes,
  consultaMovimentacoesInsumo,
  consultaNutricao,
  consultaPacoteExtrato,
  consultaPacotesCliente,
  consultaReceita,
  consultaReceitas,
} from "@/lib/services/assistente/consultas-leitura-catalogo"

import { ANOTACAO_LEITURA, executarTool } from "./tools-comum"
import { registrarToolsLeituraOperacaoMcp } from "./tools-leitura-operacao"

function ctx() {
  return comoContextoConsulta(contextoMcpAtual())
}

/** Tools de leitura do catálogo expandido (RF-1308 / #213). */
export function registrarToolsLeituraCatalogoMcp(server: McpServer): void {
  server.registerTool("pratio_fechamento", {
    title: "Fechamento financeiro",
    description: "Fechamento do período (RF-906). Parâmetros: de e ate (AAAA-MM-DD). Só Dono/Gerente com módulo Financeiro. Intervalo máximo de 366 dias.",
    inputSchema: esquemaMcpPeriodoFinanceiro,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_fechamento", async () => consultaFechamento(ctx(), esquemaMcpPeriodoFinanceiro.parse(args))))

  server.registerTool("pratio_cmv", {
    title: "CMV real × teórico",
    description: "CMV real × teórico do período (RF-908). Parâmetros: de e ate (AAAA-MM-DD). Só Dono/Gerente com módulo Financeiro.",
    inputSchema: esquemaMcpPeriodoFinanceiro,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_cmv", async () => consultaCmv(ctx(), esquemaMcpPeriodoFinanceiro.parse(args))))

  server.registerTool("pratio_cliente_pedidos", {
    title: "Pedidos do cliente",
    description: "Histórico de pedidos do cliente. Parâmetros: clienteId, cursor. Até 15 por página.",
    inputSchema: esquemaMcpClientePedidos,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_cliente_pedidos", async () => consultaClientePedidos(ctx(), esquemaMcpClientePedidos.parse(args))))

  server.registerTool("pratio_pacotes_cliente", {
    title: "Pacotes do cliente",
    description: "Pacotes pré-pagos do cliente (RF-415). Parâmetros: clienteId, status (ATIVO|ESGOTADO|VENCIDO|CANCELADO|todos), cursor.",
    inputSchema: esquemaMcpPacotesCliente,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_pacotes_cliente", async () => consultaPacotesCliente(ctx(), esquemaMcpPacotesCliente.parse(args))))

  server.registerTool("pratio_pacote_extrato", {
    title: "Extrato do pacote",
    description: "Extrato de um pacote. Parâmetros: pacoteId, clienteId opcional para conferir o dono.",
    inputSchema: esquemaMcpPacoteExtrato,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_pacote_extrato", async () => consultaPacoteExtrato(ctx(), esquemaMcpPacoteExtrato.parse(args))))

  server.registerTool("pratio_estoque_produtos", {
    title: "Estoque de produtos",
    description: "Estoque de produtos prontos (até 15). Parâmetros: busca, abaixoDoMinimo, cursor. Exige módulo Estoque.",
    inputSchema: esquemaMcpEstoqueProdutos,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_estoque_produtos", async () => consultaEstoqueProdutos(ctx(), esquemaMcpEstoqueProdutos.parse(args))))

  server.registerTool("pratio_lotes", {
    title: "Lotes e validade",
    description: "Lotes com saldo. Sem item: vencimento em até 7 dias. Com insumoId ou produtoId: lotes do item. Exige módulo Estoque.",
    inputSchema: esquemaMcpLotes,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_lotes", async () => consultaLotes(ctx(), esquemaMcpLotes.parse(args ?? {}))))

  server.registerTool("pratio_movimentacoes_insumo", {
    title: "Movimentações do insumo",
    description: "Histórico de movimentações de um insumo. Parâmetros: insumoId, cursor. Exige módulo Estoque.",
    inputSchema: esquemaMcpMovimentacoesInsumo,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_movimentacoes_insumo", async () => consultaMovimentacoesInsumo(ctx(), esquemaMcpMovimentacoesInsumo.parse(args))))

  server.registerTool("pratio_receitas", {
    title: "Receitas",
    description: "Lista até 15 receitas ativas. Parâmetros: busca, cursor. Custo só aparece para quem vê custo.",
    inputSchema: esquemaMcpReceitas,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_receitas", async () => consultaReceitas(ctx(), esquemaMcpReceitas.parse(args ?? {}))))

  server.registerTool("pratio_receita", {
    title: "Detalhe da receita",
    description: "Detalhe de uma receita pelo id. Custo só aparece para quem vê custo.",
    inputSchema: esquemaMcpReceita,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_receita", async () => {
    const entrada = esquemaMcpReceita.parse(args)
    return consultaReceita(ctx(), entrada.id)
  }))

  server.registerTool("pratio_alergenicos", {
    title: "Alérgênicos do produto",
    description: "Alérgênicos do produto. Parâmetro: produtoId. Exige módulo Nutrição. Somente leitura.",
    inputSchema: esquemaMcpAlergenicos,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_alergenicos", async () => {
    const entrada = esquemaMcpAlergenicos.parse(args)
    return consultaAlergenicos(ctx(), entrada.produtoId)
  }))

  server.registerTool("pratio_nutricao", {
    title: "Cálculo nutricional",
    description: "Lê o cache nutricional. Parâmetros: id, tipo (produto|receita, padrão produto). Não recalcula. Exige módulo Nutrição.",
    inputSchema: esquemaMcpNutricao,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_nutricao", async () => consultaNutricao(ctx(), esquemaMcpNutricao.parse(args))))

  server.registerTool("pratio_compras", {
    title: "Compras registradas",
    description: "Lista até 15 compras registradas. Parâmetro: cursor. Exige módulo Estoque e permissão de custo.",
    inputSchema: esquemaMcpCompras,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_compras", async () => consultaCompras(ctx(), esquemaMcpCompras.parse(args ?? {}))))

  server.registerTool("pratio_compra", {
    title: "Detalhe da compra",
    description: "Detalhe de uma compra registrada pelo id. Exige módulo Estoque e permissão de custo.",
    inputSchema: esquemaMcpCompra,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_compra", async () => {
    const entrada = esquemaMcpCompra.parse(args)
    return consultaCompra(ctx(), entrada.id)
  }))

  server.registerTool("pratio_fornecedores", {
    title: "Fornecedores",
    description: "Lista até 15 fornecedores ativos. Parâmetros: busca, cursor. Só Dono/Gerente.",
    inputSchema: esquemaMcpFornecedores,
    annotations: ANOTACAO_LEITURA,
    outputSchema: esquemaMcpSaida,
  }, async (args) => executarTool("pratio_fornecedores", async () => consultaFornecedores(ctx(), esquemaMcpFornecedores.parse(args ?? {}))))

  registrarToolsLeituraOperacaoMcp(server)
}
