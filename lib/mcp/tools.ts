import type { McpServer } from "@modelcontextprotocol/server"
import { ZodError } from "zod"

import { auditarChamadaMcp, comoContextoConsulta, contextoMcpAtual } from "@/lib/auth/mcp"
import { ErroDeNegocio } from "@/lib/http/erros"
import {
  esquemaMcpAlertas,
  esquemaMcpEntregas,
  esquemaMcpEstoque,
  esquemaMcpHoje,
  esquemaMcpListaCompras,
  esquemaMcpMargens,
  esquemaMcpPedidoDetalhe,
  esquemaMcpPedidos,
  esquemaMcpProducao,
} from "@/lib/schemas/mcp"
import {
  consultaAlertas,
  consultaEntregas,
  consultaEstoque,
  consultaHoje,
  consultaMargens,
  consultaPedidoDetalhe,
  consultaPedidos,
  consultaProducao,
} from "@/lib/services/assistente/consultas"
import { consultarLista } from "@/lib/services/assistente/listas-compras"

const ANOTACAO_LEITURA = { readOnlyHint: true as const }

type ResultadoConsulta = { dados: unknown; texto: string }

function mensagemZod(erro: ZodError): string {
  return erro.issues[0]?.message ?? "Parâmetros inválidos."
}

function respostaErro(texto: string) {
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: texto }],
  }
}

function respostaOk(resultado: ResultadoConsulta) {
  return {
    content: [{ type: "text" as const, text: resultado.texto }],
    structuredContent: resultado.dados as Record<string, unknown>,
  }
}

async function executarTool(
  nome: string,
  executar: () => Promise<ResultadoConsulta>,
): Promise<ReturnType<typeof respostaOk> | ReturnType<typeof respostaErro>> {
  const ctx = contextoMcpAtual()
  const inicio = Date.now()
  try {
    const resultado = await executar()
    await auditarChamadaMcp({
      ctx,
      tool: nome,
      duracaoMs: Date.now() - inicio,
      status: "sucesso",
    })
    return respostaOk(resultado)
  } catch (erro) {
    await auditarChamadaMcp({
      ctx,
      tool: nome,
      duracaoMs: Date.now() - inicio,
      status: "erro",
    })
    if (erro instanceof ZodError) return respostaErro(mensagemZod(erro))
    if (erro instanceof ErroDeNegocio) return respostaErro(erro.message)
    throw erro
  }
}

/** Registra as 9 tools de consulta read-only (RF-1301 + RF-1302). */
export function registrarToolsMcp(server: McpServer): void {
  server.registerTool(
    "pratio_resumo_hoje",
    {
      title: "Resumo de hoje",
      description:
        "Resumo operacional do dia no fuso do negócio (America/Sao_Paulo por padrão). Parâmetro opcional data no formato AAAA-MM-DD.",
      inputSchema: esquemaMcpHoje,
      annotations: ANOTACAO_LEITURA,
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
        "Lista até 15 pedidos. Parâmetros: data (AAAA-MM-DD), status (PENDENTE,CONFIRMADO,… separados por vírgula), cliente (nome ou número, até 80 caracteres).",
      inputSchema: esquemaMcpPedidos,
      annotations: ANOTACAO_LEITURA,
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
        "Produção do período. Parâmetros: inicio (AAAA-MM-DD, obrigatório), fim (opcional; padrão = inicio).",
      inputSchema: esquemaMcpProducao,
      annotations: ANOTACAO_LEITURA,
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
        "Lista de compras do período (padrão: 7 dias a partir de hoje). Parâmetros: dias (1–31) ou ate (AAAA-MM-DD), nunca os dois; incluirPendentes (boolean). Se ainda não houver lista para o período, uma versão pode ser gerada (mesmo comportamento do assistente por chat).",
      inputSchema: esquemaMcpListaCompras,
      annotations: ANOTACAO_LEITURA,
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
        "Estoque de insumos (até 15). Parâmetros: busca (até 80), abaixoDoMinimo (boolean).",
      inputSchema: esquemaMcpEstoque,
      annotations: ANOTACAO_LEITURA,
    },
    async (args) =>
      executarTool("pratio_estoque", async () => {
        const entrada = esquemaMcpEstoque.parse(args)
        return consultaEstoque(comoContextoConsulta(contextoMcpAtual()), {
          busca: entrada.busca,
          abaixoDoMinimo: entrada.abaixoDoMinimo,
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
        "Margens financeiras. Parâmetros: inicio (AAAA-MM-DD, obrigatório), fim (opcional), produto (nome parcial ou id, até 120).",
      inputSchema: esquemaMcpMargens,
      annotations: ANOTACAO_LEITURA,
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
}
