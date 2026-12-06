import { ratearCustoIndireto } from "@/lib/domain/insumos-avancados"
import { hojeNoFuso } from "@/lib/domain/datas"
import type { Prisma } from "@/lib/generated/prisma/client"
import { custoDaReceita, custoDoItemDeInsumo, custoDoItemDeSubReceita } from "@/lib/domain/receita"
import { custoDoProduto } from "@/lib/domain/produto"
import { margemReal, precoSugeridoOuNulo } from "@/lib/domain/preco"
import { paraUnidadeBase, unidadeBaseDe, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { avaliarAltaDeCusto, compararMargemDoProduto } from "@/lib/domain/alerta-inflacao"
import { somarCustosIndiretosVigentes } from "@/lib/services/custos-indiretos"

const numero = (v: Prisma.Decimal | number | null | undefined): number => v === null || v === undefined ? 0 : typeof v === "number" ? v : v.toNumber()

/** Recalcula caches de receita e produto afetados dentro da mesma transação da mudança de insumo (RF-214). */
export async function recalcularCascata(tx: Prisma.TransactionClient, tenantId: string, insumoIds: string[], recalcularTodosProdutos = false) {
  const [receitas, config, tenant] = await Promise.all([
    tx.receita.findMany({ where: { ativo: true }, include: { itens: { include: { insumo: true, subReceita: true } } } }),
    tx.configFinanceira.findUnique({ where: { tenantId } }),
    tx.tenant.findFirst({ where: { id: tenantId }, select: { timezone: true } }),
  ])
  if (!config) throw naoEncontrado("Configuração financeira")
  const despesasMensais = await somarCustosIndiretosVigentes(tx, hojeNoFuso(tenant?.timezone ?? "America/Sao_Paulo"))
  const porReceita = new Map(receitas.map((r) => [r.id, r]))
  const afetadas = new Set<string>()
  for (const receita of receitas) if (receita.itens.some((i) => i.insumoId && insumoIds.includes(i.insumoId))) afetadas.add(receita.id)
  let alteracao = true
  while (alteracao) {
    alteracao = false
    for (const receita of receitas) if (!afetadas.has(receita.id) && receita.itens.some((i) => i.subReceitaId && afetadas.has(i.subReceitaId))) { afetadas.add(receita.id); alteracao = true }
  }
  const custos = new Map<string, { total: number; porRendimento: number }>()
  const calcular = (id: string, pilha = new Set<string>()): { total: number; porRendimento: number } => {
    const cache = custos.get(id); if (cache) return cache
    if (pilha.has(id)) throw new ErroDeNegocio(422, "CICLO_DE_RECEITA", "Ciclo de receitas não é permitido.")
    const receita = porReceita.get(id)
    if (!receita) return { total: 0, porRendimento: 0 }
    const prox = new Set(pilha); prox.add(id)
    const itens = receita.itens.map((item) => {
      if (item.insumo) {
        const base = item.insumo.unidadeBase as UnidadeBase
        const un = item.unidade as UnidadeDeEntrada
        if ((un === "G" || un === "KG") !== (base === "G") || (un === "ML" || un === "L") !== (base === "ML") || (un === "UN") !== (base === "UN")) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade de um item da receita não corresponde ao insumo.")
        return custoDoItemDeInsumo({ quantidade: numero(item.quantidade), unidade: un, quantidadeEhBruta: item.quantidadeEhBruta }, { custoPorUnidadeBaseCentavos: numero(item.insumo.custoPorUnidadeBaseCentavos), fatorCorrecao: numero(item.insumo.fatorCorrecao), unidadeBase: base }).custoCentavos
      }
      if (item.subReceitaId && item.subReceita) {
        const sub = calcular(item.subReceitaId, prox)
        if (unidadeBaseDe(item.unidade as UnidadeDeEntrada) !== item.subReceita.rendimentoUnidade) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade da sub-receita não corresponde ao rendimento.")
        return custoDoItemDeSubReceita(paraUnidadeBase(numero(item.quantidade), item.unidade as UnidadeDeEntrada), sub.porRendimento)
      }
      return 0
    })
    const total = custoDaReceita(itens, numero(receita.rendimentoQtde), numero(receita.perdaPercent))
    const resultado = { total: total.custoTotalCentavos, porRendimento: total.custoPorRendimentoCentavos }
    custos.set(id, resultado)
    return resultado
  }
  for (const id of afetadas) {
    const valor = calcular(id)
    await tx.receita.update({ where: { id }, data: { custoTotalCentavos: valor.total.toFixed(6), custoPorRendimentoCentavos: valor.porRendimento.toFixed(6), calculadoEm: new Date() } })
  }

  const produtosRelacionados = await tx.produto.findMany({ where: { ativo: true, OR: recalcularTodosProdutos ? undefined : [{ itens: { some: { insumoId: { in: insumoIds } } } }, { itens: { some: { receitaId: { in: [...afetadas] } } } }] }, include: { itens: { include: { insumo: true, receita: true } } } })
  const produtosImpactados: {
    id: string
    nome: string
    custoAntesCentavos: number
    custoDepoisCentavos: number
    margemAntesPercent: number
    margemDepoisPercent: number
    precoAtualCentavos: number
    precoSugeridoCentavos: number
    precoManual: boolean
    avisoMargemIncompativel?: boolean
  }[] = []
  for (const produto of produtosRelacionados) {
    const custosInsumos = produto.itens.flatMap((item) => {
      if (!item.insumo) return []
      const un = item.unidade as UnidadeDeEntrada
      const base = item.insumo.unidadeBase as UnidadeBase
      if ((un === "G" || un === "KG") !== (base === "G") || (un === "ML" || un === "L") !== (base === "ML") || (un === "UN") !== (base === "UN")) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade de um item do produto não corresponde ao insumo.")
      return [{ tipo: item.insumo.tipo, custoCentavos: paraUnidadeBase(numero(item.quantidade), un) * numero(item.insumo.custoPorUnidadeBaseCentavos) }]
    })
    const custosReceitas = produto.itens.flatMap((item) => item.receita ? [{ custoCentavos: paraUnidadeBase(numero(item.quantidade), item.unidade as UnidadeDeEntrada) * (custos.get(item.receita.id)?.porRendimento ?? numero(item.receita.custoPorRendimentoCentavos)) }] : [])
    const novo = custoDoProduto({ itensDeInsumo: custosInsumos, itensDeReceita: custosReceitas, tempoPreparoMin: produto.tempoPreparoMin, custoHoraMaoDeObraCentavos: config.custoHoraMaoDeObraCentavos, custoIndiretoCentavos: ratearCustoIndireto(despesasMensais, config.volumeMensalEstimado) })
    const custoAntes = numero(produto.custoTotalCentavos)
    const taxa = Math.max(numero(config.taxaPixPercent), numero(config.taxaCartaoPercent))
    const alvo = produto.margemAlvoPercent?.toNumber() ?? numero(config.margemPadraoPercent)
    const sugeridoCalculado = precoSugeridoOuNulo(novo.custoTotal, alvo, taxa, numero(config.impostoPercent), config.arredondamentoPreco)
    const avisoMargemIncompativel = sugeridoCalculado === null
    const novoSugerido = sugeridoCalculado ?? produto.precoSugeridoCentavos
    const margemAntes = margemReal(produto.precoVendaCentavos, custoAntes, taxa, numero(config.impostoPercent))
    const margemDepois = margemReal(produto.precoVendaCentavos, novo.custoTotal, taxa, numero(config.impostoPercent))
    await tx.produto.update({ where: { id: produto.id }, data: { custoIngredientesCentavos: novo.custoIngredientes.toFixed(6), custoEmbalagemCentavos: novo.custoEmbalagem.toFixed(6), custoMaoDeObraCentavos: novo.custoMaoDeObra.toFixed(6), custoDiretoCentavos: novo.custoDireto.toFixed(6), custoIndiretoCentavos: novo.custoIndireto.toFixed(6), custoTotalCentavos: novo.custoTotal.toFixed(6), precoSugeridoCentavos: novoSugerido, custoCalculadoEm: new Date() } })
    produtosImpactados.push({ id: produto.id, nome: produto.nome, custoAntesCentavos: custoAntes, custoDepoisCentavos: novo.custoTotal, margemAntesPercent: margemAntes, margemDepoisPercent: margemDepois, precoAtualCentavos: produto.precoVendaCentavos, precoSugeridoCentavos: novoSugerido, precoManual: produto.precoManual, ...(avisoMargemIncompativel ? { avisoMargemIncompativel: true } : {}) })
  }
  if (insumoIds.length) {
    const aumentos = []
    for (const id of insumoIds) {
      const historico = await tx.insumoPrecoHistorico.findMany({ where: { insumoId: id }, orderBy: [{ registradoEm: "desc" }, { id: "desc" }], take: 2, include: { insumo: { select: { nome: true, unidadeBase: true } } } })
      const atual = historico[0]
      const anterior = historico[1]
      if (!atual || !anterior || atual.unidadeBase !== anterior.unidadeBase) continue
      if (avaliarAltaDeCusto(anterior.custoPorUnidadeBaseCentavos.toString(), atual.custoPorUnidadeBaseCentavos.toString(), numero(config.limiteAlertaInflacaoPercent), atual.unidadeBase === anterior.unidadeBase)) {
        aumentos.push({ insumoId: id, nome: atual.insumo.nome, percentual: Number(atual.custoPorUnidadeBaseCentavos.minus(anterior.custoPorUnidadeBaseCentavos).div(anterior.custoPorUnidadeBaseCentavos).times(100).toFixed(2)), antes: anterior.custoPorUnidadeBaseCentavos.toString(), depois: atual.custoPorUnidadeBaseCentavos.toString(), unidadeBase: atual.unidadeBase })
      }
    }
    if (aumentos.length) {
      const taxaAlerta = Math.max(numero(config.taxaPixPercent), numero(config.taxaCartaoPercent))
      const produtos = produtosImpactados.map((produto) => ({ ...produto, ...compararMargemDoProduto(produto.precoAtualCentavos, produto.custoAntesCentavos, produto.custoDepoisCentavos, taxaAlerta, numero(config.impostoPercent)) }))
      await tx.alertaInflacaoInsumo.create({ data: { tenantId, dados: { limitePercent: numero(config.limiteAlertaInflacaoPercent), insumos: aumentos, produtos } } })
    }
  }
  return produtosImpactados
}
