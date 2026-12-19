import type { Prisma } from "@/lib/generated/prisma/client"
import { recalcularCascata } from "@/lib/services/cascata"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import type { DadosConfigFinanceira } from "@/lib/schemas/config-financeira"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function obterConfigFinanceira(tenantId: string) {
  const config = await prismaDoTenant(tenantId).configFinanceira.findUnique({ where: { tenantId }, select: { margemPadraoPercent: true, taxaPixPercent: true, taxaCartaoPercent: true, impostoPercent: true, custoHoraMaoDeObraCentavos: true, volumeMensalEstimado: true, arredondamentoPreco: true, limiteDescontoPercent: true, limiteAlertaInflacaoPercent: true, janelaRendimentoLotes: true, limiteAlertaRendimentoPercent: true } })
  if (!config) throw naoEncontrado("Configuração financeira")
  return { ...config, margemPadraoPercent: config.margemPadraoPercent.toNumber(), taxaPixPercent: config.taxaPixPercent.toNumber(), taxaCartaoPercent: config.taxaCartaoPercent.toNumber(), impostoPercent: config.impostoPercent.toNumber(), limiteDescontoPercent: config.limiteDescontoPercent.toNumber(), limiteAlertaInflacaoPercent: config.limiteAlertaInflacaoPercent.toNumber(), limiteAlertaRendimentoPercent: config.limiteAlertaRendimentoPercent.toNumber() }
}

export async function atualizarConfigFinanceira(tenantId: string, userId: string, dados: DadosConfigFinanceira) {
  const db = prismaDoTenant(tenantId)
  const { registro: atualizado, antes } = await db.$transaction(async (tx) => {
    const antes = await tx.configFinanceira.findUnique({ where: { tenantId }, select: { id: true, margemPadraoPercent: true, taxaPixPercent: true, taxaCartaoPercent: true, impostoPercent: true, custoHoraMaoDeObraCentavos: true, volumeMensalEstimado: true, arredondamentoPreco: true, limiteDescontoPercent: true, limiteAlertaInflacaoPercent: true, janelaRendimentoLotes: true, limiteAlertaRendimentoPercent: true } })
    if (!antes) throw naoEncontrado("Configuração financeira")
    const registro = await tx.configFinanceira.update({ where: { tenantId }, data: { ...dados, limiteDescontoPercent: dados.limiteDescontoPercent?.toFixed(2) ?? antes.limiteDescontoPercent.toFixed(2), limiteAlertaInflacaoPercent: dados.limiteAlertaInflacaoPercent?.toFixed(2) ?? antes.limiteAlertaInflacaoPercent.toFixed(2), janelaRendimentoLotes: dados.janelaRendimentoLotes ?? antes.janelaRendimentoLotes, limiteAlertaRendimentoPercent: dados.limiteAlertaRendimentoPercent?.toFixed(2) ?? antes.limiteAlertaRendimentoPercent.toFixed(2), margemPadraoPercent: dados.margemPadraoPercent.toFixed(2), taxaPixPercent: dados.taxaPixPercent.toFixed(2), taxaCartaoPercent: dados.taxaCartaoPercent.toFixed(2), impostoPercent: dados.impostoPercent.toFixed(2) }, select: { id: true } })
    if (antes.volumeMensalEstimado !== dados.volumeMensalEstimado &&
        await tx.custoIndireto.count({ where: { ativo: true } })) {
      await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, [], true)
    }
    return { registro, antes }
  }, { timeout: 30_000, isolationLevel: "Serializable" })
  const anterior = { ...antes, margemPadraoPercent: antes.margemPadraoPercent.toNumber(), taxaPixPercent: antes.taxaPixPercent.toNumber(), taxaCartaoPercent: antes.taxaCartaoPercent.toNumber(), impostoPercent: antes.impostoPercent.toNumber(), limiteDescontoPercent: antes.limiteDescontoPercent.toNumber(), limiteAlertaInflacaoPercent: antes.limiteAlertaInflacaoPercent.toNumber(), limiteAlertaRendimentoPercent: antes.limiteAlertaRendimentoPercent.toNumber() }
  if (JSON.stringify(anterior) !== JSON.stringify(dados)) await registrarAuditoria({ tenantId, userId, entidade: "ConfigFinanceira", entidadeId: atualizado.id, acao: "ATUALIZAR", antes: anterior, depois: dados })
  return obterConfigFinanceira(tenantId)
}

export async function validarCategoriaProduto(tenantId: string, categoriaId: string | null) {
  if (!categoriaId) return
  const categoria = await prismaDoTenant(tenantId).categoria.findFirst({ where: { id: categoriaId, tipo: "PRODUTO" }, select: { id: true } })
  if (!categoria) throw conflito("CATEGORIA_INVALIDA", "A categoria escolhida não existe para produtos.")
}
