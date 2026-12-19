import type { McpServer } from "@modelcontextprotocol/server"

import { comoContextoConsulta, contextoMcpAtual } from "@/lib/auth/mcp"
import {
  esquemaMcpAgenda,
  esquemaMcpAlertas,
  esquemaMcpClientes,
  esquemaMcpEntregas,
  esquemaMcpEstoque,
  esquemaMcpHoje,
  esquemaMcpListaCompras,
  esquemaMcpMargens,
  esquemaMcpPedidoDetalhe,
  esquemaMcpPedidos,
  esquemaMcpProducao,
  esquemaMcpProdutos,
  esquemaMcpSaida,
} from "@/lib/schemas/mcp"
import {
  consultaAgenda,
  consultaAlertas,
  consultaEntregas,
  consultaEstoque,
  consultaHoje,
  consultaMargens,
  consultaPedidoDetalhe,
  consultaPedidos,
  consultaProducao,
} from "@/lib/services/assistente/consultas"
import { consultaClientes, consultaProdutos } from "@/lib/services/assistente/consultas-catalogo"
import { consultarLista } from "@/lib/services/assistente/listas-compras"

import { ANOTACAO_LEITURA, executarTool } from "./tools-comum"

/** Tools de consulta read-only + agenda (RF-1301, RF-1302, RF-1304). */
export function registrarToolsLeituraMcp(server: McpServer): void {
  server.registerTool(
    "pratio_resumo_hoje",
    {
      title: "Resumo de hoje",
      description:
        "Resumo operacional do dia no fuso do negócio (America/Sao_Paulo por padrão). Parâmetro opcional data no formato AAAA-MM-DD.",
      inputSchema: esquemaMcpHoje,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_resumo_hoje", async () => {
        const entrada = esquemaMcpHoje.parse(args)
        return consultaHoje(comoContextoConsulta(contextoMcpAtual()), entrada.data)
      }),
  )

  server.registerTool(
    "pratio_pedidos",
    {
      title: "Pedidos",
      description:
        "Lista até 15 pedidos. Parâmetros: data, de/ate (AAAA-MM-DD), status, cliente, clienteId, pagamento (PENDENTE|PARCIAL|PAGO|ESTORNADO), cursor (proximoCursor da página anterior).",
      inputSchema: esquemaMcpPedidos,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_pedidos", async () => {
        const entrada = esquemaMcpPedidos.parse(args)
        return consultaPedidos(comoContextoConsulta(contextoMcpAtual()), entrada)
      }),
  )

  server.registerTool(
    "pratio_pedido_detalhe",
    {
      title: "Detalhe do pedido",
      description: "Detalhe de um pedido pelo número (inteiro positivo). Pedido inexistente no tenant retorna erro.",
      inputSchema: esquemaMcpPedidoDetalhe,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_pedido_detalhe", async () => {
        const entrada = esquemaMcpPedidoDetalhe.parse(args)
        return consultaPedidoDetalhe(comoContextoConsulta(contextoMcpAtual()), entrada.numero)
      }),
  )

  server.registerTool(
    "pratio_entregas",
    {
      title: "Entregas",
      description: "Entregas do dia. Parâmetro opcional data (AAAA-MM-DD); sem data usa hoje no fuso do negócio.",
      inputSchema: esquemaMcpEntregas,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_entregas", async () => {
        const entrada = esquemaMcpEntregas.parse(args)
        return consultaEntregas(comoContextoConsulta(contextoMcpAtual()), entrada.data)
      }),
  )

  server.registerTool(
    "pratio_producao",
    {
      title: "Produção",
      description:
        "Produção do período. Parâmetros: inicio (AAAA-MM-DD, obrigatório), fim (opcional; padrão = inicio). Intervalo máximo de 31 dias e fim >= inicio.",
      inputSchema: esquemaMcpProducao,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_producao", async () => {
        const entrada = esquemaMcpProducao.parse(args)
        return consultaProducao(comoContextoConsulta(contextoMcpAtual()), {
          inicio: entrada.inicio,
          fim: entrada.fim,
        })
      }),
  )

  server.registerTool(
    "pratio_lista_compras",
    {
      title: "Lista de compras",
      description:
        "Consulta a lista de compras já existente do período (padrão: 7 dias a partir de hoje). Parâmetros: dias (1–31) ou ate (AAAA-MM-DD), nunca os dois; incluirPendentes (boolean). Não cria lista: se ainda não houver versão, devolve vazio. Tokens somente leitura podem usar esta tool.",
      inputSchema: esquemaMcpListaCompras,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_lista_compras", async () => {
        const entrada = esquemaMcpListaCompras.parse(args)
        return consultarLista(comoContextoConsulta(contextoMcpAtual()), {
          dias: entrada.dias,
          ate: entrada.ate,
          incluirPendentes: entrada.incluirPendentes ?? false,
        })
      }),
  )

  server.registerTool(
    "pratio_estoque",
    {
      title: "Estoque",
      description:
        "Estoque de insumos (até 15). Parâmetros: busca (até 80), abaixoDoMinimo (boolean), cursor.",
      inputSchema: esquemaMcpEstoque,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_estoque", async () => {
        const entrada = esquemaMcpEstoque.parse(args)
        return consultaEstoque(comoContextoConsulta(contextoMcpAtual()), {
          busca: entrada.busca,
          abaixoDoMinimo: entrada.abaixoDoMinimo,
          cursor: entrada.cursor,
        })
      }),
  )

  server.registerTool(
    "pratio_alertas",
    {
      title: "Alertas",
      description: "Alertas do negócio (inflação de insumos, margens e estoque baixo, conforme o papel).",
      inputSchema: esquemaMcpAlertas,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_alertas", async () => {
        esquemaMcpAlertas.parse(args ?? {})
        return consultaAlertas(comoContextoConsulta(contextoMcpAtual()))
      }),
  )

  server.registerTool(
    "pratio_margens",
    {
      title: "Margens",
      description:
        "Margens financeiras. Parâmetros: inicio (AAAA-MM-DD, obrigatório), fim (opcional), produto (nome parcial ou id, até 120). Intervalo máximo de 366 dias e fim >= inicio.",
      inputSchema: esquemaMcpMargens,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_margens", async () => {
        const entrada = esquemaMcpMargens.parse(args)
        return consultaMargens(comoContextoConsulta(contextoMcpAtual()), {
          inicio: entrada.inicio,
          fim: entrada.fim,
          produto: entrada.produto,
        })
      }),
  )

  server.registerTool(
    "pratio_agenda",
    {
      title: "Agenda",
      description:
        "Detalhe da agenda do dia ou calendário do mês. Parâmetros: data (AAAA-MM-DD) ou mes (AAAA-MM), nunca os dois; sem ambos usa hoje. pratio_resumo_hoje já traz um resumo do dia; use esta tool para o calendário/detalhe.",
      inputSchema: esquemaMcpAgenda,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_agenda", async () => {
        const entrada = esquemaMcpAgenda.parse(args ?? {})
        return consultaAgenda(comoContextoConsulta(contextoMcpAtual()), entrada)
      }),
  )

  server.registerTool(
    "pratio_clientes",
    {
      title: "Buscar clientes",
      description:
        "Lista até 15 clientes ativos. Parâmetros: busca (nome ou telefone, até 80), cursor. Use o id retornado em pratio_pedido_preparar. A resposta inclui proximoCursor.",
      inputSchema: esquemaMcpClientes,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_clientes", async () => {
        const entrada = esquemaMcpClientes.parse(args ?? {})
        return consultaClientes(comoContextoConsulta(contextoMcpAtual()), entrada)
      }),
  )

  server.registerTool(
    "pratio_produtos",
    {
      title: "Buscar produtos",
      description:
        "Lista até 15 produtos ativos. Parâmetros: busca (nome, até 80), cursor. Use o id retornado em pratio_pedido_preparar. A resposta inclui proximoCursor.",
      inputSchema: esquemaMcpProdutos,
      annotations: ANOTACAO_LEITURA,
      outputSchema: esquemaMcpSaida,
    },
    async (args) =>
      executarTool("pratio_produtos", async () => {
        const entrada = esquemaMcpProdutos.parse(args ?? {})
        return consultaProdutos(comoContextoConsulta(contextoMcpAtual()), entrada)
      }),
  )
}
