import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { canalParaOrigem } from "@/lib/auth/assistente"
import { podeAcessarEstoque, podeVerCusto } from "@/lib/domain/permissoes"
import { alertaDeMargem, margemReal } from "@/lib/domain/preco"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { textoDeAlertas } from "./textos"

export async function consultaAlertas(ctx: ContextoConsultaAssistente) {
  const db = prismaDoTenant(ctx.tenantId)
  const podeCusto = podeVerCusto(ctx.papel)
  const podeEstoque = podeAcessarEstoque(ctx.papel)

  const [inflacao, estoqueBaixo, produtos] = await Promise.all([
    podeCusto
      ? db.alertaInflacaoInsumo.findMany({
          where: { dispensadoEm: null },
          orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
          take: 15,
          select: { id: true, criadoEm: true, dados: true },
        })
      : Promise.resolve([]),
    podeEstoque
      ? listarEstoqueDeInsumos(ctx.tenantId, { situacao: "abaixo", limite: 20 })
      : Promise.resolve({ itens: [] as Awaited<ReturnType<typeof listarEstoqueDeInsumos>>["itens"] }),
    podeCusto
      ? db.produto.findMany({
          where: { ativo: true },
          orderBy: [{ nome: "asc" }, { id: "asc" }],
          select: {
            id: true,
            nome: true,
            precoVendaCentavos: true,
            custoTotalCentavos: true,
            margemAlvoPercent: true,
          },
        })
      : Promise.resolve([]),
  ])

  const config = podeCusto
    ? await db.configFinanceira.findUnique({
        where: { tenantId: ctx.tenantId },
        select: {
          margemPadraoPercent: true,
          taxaPixPercent: true,
          taxaCartaoPercent: true,
          impostoPercent: true,
        },
      })
    : null
  const margemPadrao = config?.margemPadraoPercent.toNumber() ?? 40
  const taxa = Math.max(config?.taxaPixPercent.toNumber() ?? 0, config?.taxaCartaoPercent.toNumber() ?? 0)
  const imposto = config?.impostoPercent.toNumber() ?? 0

  const margensBaixas = produtos
    .map((p) => {
      const preco = p.precoVendaCentavos
      const custo = p.custoTotalCentavos.toNumber()
      const margem = margemReal(preco, custo, taxa, imposto)
      const margemAlvo = p.margemAlvoPercent?.toNumber() ?? margemPadrao
      return {
        id: p.id,
        nome: p.nome,
        margemRealPercent: Math.round(margem * 100) / 100,
        alerta: alertaDeMargem(margem, margemAlvo),
      }
    })
    .filter((p) => p.alerta !== "OK")

  const dados = {
    inflacao: inflacao.map((a) => ({ id: a.id, criadoEm: a.criadoEm.toISOString(), dados: a.dados })),
    estoqueAbaixoDoMinimo: estoqueBaixo.itens,
    margens: margensBaixas,
  }
  if (ctx.canal !== "MCP") {
    const entidadeId = ctx.vinculoId ?? ctx.tokenId
    if (entidadeId) {
      await registrarAuditoria({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        entidade: "Assistente",
        entidadeId,
        acao: "CONSULTAR",
        depois: { ferramenta: "alertas", origem: canalParaOrigem(ctx.canal) },
      })
    }
  }
  return {
    dados,
    texto: textoDeAlertas(dados.inflacao.length, dados.estoqueAbaixoDoMinimo.length, dados.margens.length),
  }
}
