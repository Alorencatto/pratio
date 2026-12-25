import type { McpServer } from "@modelcontextprotocol/server"

import {
  comoContextoAssistenteMcp,
  contextoMcpAtual,
  exigirEscopoEscrita,
} from "@/lib/auth/mcp"
import {
  esquemaMcpCompraLerItens,
  esquemaMcpCompraPreparar,
  esquemaMcpListaGerar,
  esquemaMcpSaida,
} from "@/lib/schemas/mcp"
import { prepararAcao } from "@/lib/services/assistente/acoes"
import { lerCompraPorItens } from "@/lib/services/assistente/compras-leitura"

import {
  ANOTACAO_ESCRITA,
  chavePreparo,
  executarTool,
  textoDaPrevia,
} from "./tools-comum"

/** Tools de escrita de compras e geração de lista (RF-1305, #233). */
export function registrarToolsEscritaComprasMcp(server: McpServer): void {
  server.registerTool(
    "pratio_compra_ler_itens",
    {
      title: "Ler itens de compra (JSON)",
      description:
        "Cria rascunho de compra a partir de itens JSON (sem foto). Parâmetros: itens[{descricao,quantidade,unidade,precoTotal|precoTotalCentavos,…}], estabelecimento?, data?. Retorna rascunhoId e texto; depois use pratio_compra_preparar.",
      inputSchema: esquemaMcpCompraLerItens,
      outputSchema: esquemaMcpSaida,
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
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_compra_preparar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpCompraPreparar.parse(args)
        const payload = {
          tipo: "COMPRA_REGISTRAR" as const,
          parametros: {
            rascunhoId: entrada.rascunhoId,
            itens: entrada.itens,
            fornecedorId: entrada.fornecedorId,
            data: entrada.data,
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
    "pratio_lista_gerar",
    {
      title: "Preparar geração de lista de compras",
      description:
        "Prepara geração ou abertura da lista de compras do período (não cria versão ainda). Parâmetros opcionais: de (AAAA-MM-DD), ate (AAAA-MM-DD), dias (1–31), incluirPendentes, novaVersao, idempotencyKey. Confirme com pratio_acao_confirmar.",
      inputSchema: esquemaMcpListaGerar,
      outputSchema: esquemaMcpSaida,
      annotations: ANOTACAO_ESCRITA,
    },
    async (args) =>
      executarTool("pratio_lista_gerar", async () => {
        const mcp = contextoMcpAtual()
        exigirEscopoEscrita(mcp)
        const entrada = esquemaMcpListaGerar.parse(args ?? {})
        const payload = {
          tipo: "LISTA_GERAR" as const,
          parametros: {
            de: entrada.de,
            ate: entrada.ate,
            dias: entrada.dias,
            incluirPendentes: entrada.incluirPendentes ?? false,
            novaVersao: entrada.novaVersao ?? false,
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
}
