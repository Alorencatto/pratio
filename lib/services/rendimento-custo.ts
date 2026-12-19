import type { Prisma } from "@/lib/generated/prisma/client"
import { hojeNoFuso } from "@/lib/domain/datas"
import { custoDaReceita, custoDoItemDeInsumo, custoDoItemDeSubReceita } from "@/lib/domain/receita"
import { custoDoProduto } from "@/lib/domain/produto"
import { precoSugeridoOuNulo } from "@/lib/domain/preco"
import { ratearCustoIndireto } from "@/lib/domain/insumos-avancados"
import { paraUnidadeBase, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { somarCustosIndiretosVigentes } from "@/lib/services/custos-indiretos"

const n = (valor: Prisma.Decimal | number | null | undefined): number =>
  valor === null || valor === undefined ? 0 : typeof valor === "number" ? valor : valor.toNumber()

/** Recalcula custo da receita, das que a usam e dos produtos, depois de mudar o rendimento (#204). */
export async function recalcularCustosAposRendimento(
  tx: Prisma.TransactionClient,
  tenantId: string,
  receitaId: string,
) {
  const receitas = await tx.receita.findMany({
    where: { ativo: true },
    include: { itens: { include: { insumo: true, subReceita: true } } },
  })
  const porReceita = new Map(receitas.map((r) => [r.id, r]))
  const afetadas = new Set<string>([receitaId])
  let mudou = true
  while (mudou) {
    mudou = false
    for (const receita of receitas) {
      if (!afetadas.has(receita.id) && receita.itens.some((i) => i.subReceitaId && afetadas.has(i.subReceitaId))) {
        afetadas.add(receita.id)
        mudou = true
      }
    }
  }
  const custos = new Map<string, { total: number; porRendimento: number }>()
  const calcular = (id: string, pilha = new Set<string>()): { total: number; porRendimento: number } => {
    const cache = custos.get(id)
    if (cache) return cache
    if (pilha.has(id)) throw new ErroDeNegocio(422, "CICLO_DE_RECEITA", "Ciclo de receitas não é permitido.")
    const receita = porReceita.get(id)
    if (!receita) return { total: 0, porRendimento: 0 }
    const prox = new Set(pilha)
    prox.add(id)
    const itens = receita.itens.map((item) => {
      if (item.insumo) {
        return custoDoItemDeInsumo(
          { quantidade: n(item.quantidade), unidade: item.unidade as UnidadeDeEntrada, quantidadeEhBruta: item.quantidadeEhBruta },
          { custoPorUnidadeBaseCentavos: n(item.insumo.custoPorUnidadeBaseCentavos), fatorCorrecao: n(item.insumo.fatorCorrecao), unidadeBase: item.insumo.unidadeBase as UnidadeBase },
        ).custoCentavos
      }
      if (item.subReceitaId) {
        const sub = calcular(item.subReceitaId, prox)
        return custoDoItemDeSubReceita(paraUnidadeBase(n(item.quantidade), item.unidade as UnidadeDeEntrada), sub.porRendimento)
      }
      return 0
    })
    const total = custoDaReceita(itens, n(receita.rendimentoQtde), n(receita.perdaPercent))
    const resultado = { total: total.custoTotalCentavos, porRendimento: total.custoPorRendimentoCentavos }
    custos.set(id, resultado)
    return resultado
  }
  for (const id of afetadas) {
    const valor = calcular(id)
    await tx.receita.update({
      where: { id },
      data: {
        custoTotalCentavos: valor.total.toFixed(6),
        custoPorRendimentoCentavos: valor.porRendimento.toFixed(6),
        calculadoEm: new Date(),
      },
    })
  }

  const config = await tx.configFinanceira.findUnique({ where: { tenantId } })
  if (!config) throw naoEncontrado("Configuração financeira")
  const tenant = await tx.tenant.findFirst({ where: { id: tenantId }, select: { timezone: true } })
  const despesasMensais = await somarCustosIndiretosVigentes(tx, hojeNoFuso(tenant?.timezone ?? "America/Sao_Paulo"))
  const produtos = await tx.produto.findMany({
    where: { ativo: true, itens: { some: { receitaId: { in: [...afetadas] } } } },
    include: { itens: { include: { insumo: true, receita: true } } },
  })
  for (const produto of produtos) {
    const custosInsumos = produto.itens.flatMap((item) => {
      if (!item.insumo) return []
      return [{ tipo: item.insumo.tipo, custoCentavos: paraUnidadeBase(n(item.quantidade), item.unidade as UnidadeDeEntrada) * n(item.insumo.custoPorUnidadeBaseCentavos) }]
    })
    const custosReceitas = produto.itens.flatMap((item) => item.receita
      ? [{ custoCentavos: paraUnidadeBase(n(item.quantidade), item.unidade as UnidadeDeEntrada) * (custos.get(item.receita.id)?.porRendimento ?? n(item.receita.custoPorRendimentoCentavos)) }]
      : [])
    const novo = custoDoProduto({
      itensDeInsumo: custosInsumos,
      itensDeReceita: custosReceitas,
      tempoPreparoMin: produto.tempoPreparoMin,
      custoHoraMaoDeObraCentavos: config.custoHoraMaoDeObraCentavos,
      custoIndiretoCentavos: ratearCustoIndireto(despesasMensais, config.volumeMensalEstimado),
    })
    const taxa = Math.max(n(config.taxaPixPercent), n(config.taxaCartaoPercent))
    const alvo = produto.margemAlvoPercent?.toNumber() ?? n(config.margemPadraoPercent)
    const sugerido = precoSugeridoOuNulo(novo.custoTotal, alvo, taxa, n(config.impostoPercent), config.arredondamentoPreco)
    await tx.produto.update({
      where: { id: produto.id },
      data: {
        custoIngredientesCentavos: novo.custoIngredientes.toFixed(6),
        custoEmbalagemCentavos: novo.custoEmbalagem.toFixed(6),
        custoMaoDeObraCentavos: novo.custoMaoDeObra.toFixed(6),
        custoDiretoCentavos: novo.custoDireto.toFixed(6),
        custoIndiretoCentavos: novo.custoIndireto.toFixed(6),
        custoTotalCentavos: novo.custoTotal.toFixed(6),
        precoSugeridoCentavos: sugerido ?? produto.precoSugeridoCentavos,
        custoCalculadoEm: new Date(),
      },
    })
  }
  return produtos.map((p) => p.id)
}
