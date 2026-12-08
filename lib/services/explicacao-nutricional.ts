import Decimal from "decimal.js"

import { formatarNumero, formatarPeso } from "@/lib/domain/formatacao"
import { calcularNutricao, type ComponenteNutricional } from "@/lib/domain/nutricao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  carregarInsumo,
  componenteDoInsumo,
  expandirReceita,
  unidadeNutricional,
  type ItemNutricional,
} from "@/lib/services/nutricao"

function numeroPreparo(valor: { toString(): string }) {
  return formatarNumero(Number(valor.toString()), { max: 2 })
}

function textoDoPreparo(item: { quantidadeBruta: { toString(): string }; quantidadePreparada: { toString(): string }; fatorCorrecao: { toString(): string }; fatorCoccao: { toString(): string }; aplicouCoccao: boolean; unidade: "G" | "ML" }) {
  const coccao = item.aplicouCoccao ? ` × ${numeroPreparo(item.fatorCoccao)} de cocção` : " · cocção não reaplicada"
  return `${formatarPeso(item.quantidadeBruta.toString(), item.unidade)} crus ÷ ${numeroPreparo(item.fatorCorrecao)} de correção${coccao} = ${formatarPeso(item.quantidadePreparada.toString(), item.unidade)} preparados`
}

export async function explicarNutricao(tenantId: string, tipo: "receita" | "produto", id: string) {
  try {
    const db = prismaDoTenant(tenantId)
    const nutrientes = await db.nutriente.findMany({ orderBy: { ordem: "asc" }, select: { id: true, chave: true, unidade: true } })
    let componentes: ComponenteNutricional[] = []
    let porcoes: { toString(): string } | number = 1
    let quantidadeFinal: { toString(): string } | undefined
    let unidadeFinal: "G" | "ML" | undefined
    if (tipo === "receita") {
      const receita = await db.receita.findFirst({ where: { id }, select: { rendimentoQtde: true, rendimentoUnidade: true } })
      if (!receita || receita.rendimentoUnidade === "UN") return { preparo: [], faltantesPorInsumo: [] }
      const normalizada = unidadeNutricional(receita.rendimentoUnidade)
      if (normalizada.unidade === "UN") return { preparo: [], faltantesPorInsumo: [] }
      componentes = (await expandirReceita(db, id, nutrientes, receita.rendimentoQtde, new Set())).map((item) => item.componente)
      quantidadeFinal = new Decimal(receita.rendimentoQtde.toString()).mul(normalizada.fator)
      unidadeFinal = normalizada.unidade
    } else {
      const produto = await db.produto.findFirst({
        where: { id },
        include: { itens: { orderBy: { ordem: "asc" }, include: { insumo: { include: { alimentoReferencia: { include: { nutrientes: { include: { nutriente: true } } } }, nutrientes: { include: { nutriente: true } } } }, receita: true } } },
      })
      if (!produto) return { preparo: [], faltantesPorInsumo: [] }
      const itens: ComponenteNutricional[] = []
      for (const item of produto.itens as ItemNutricional[]) {
        if (item.insumo) itens.push(componenteDoInsumo(item.insumo, nutrientes, item.quantidade, item.unidade))
        else if (item.receita) itens.push(...(await expandirReceita(db, item.receita.id, nutrientes, item.quantidade, new Set())).map((linha) => linha.componente))
      }
      componentes = itens
      porcoes = produto.porcoesPorEmbalagem ?? 1
      quantidadeFinal = produto.pesoLiquidoG ?? undefined
      unidadeFinal = produto.pesoLiquidoG ? "G" : undefined
    }
    if (!componentes.length) return { preparo: [], faltantesPorInsumo: [] }
    const resultado = calcularNutricao({ componentes, porcoes, quantidadeFinal, unidadeFinal })
    const faltantes = new Map<string, { insumoId: string; nome: string; chaves: string[] }>()
    for (const item of resultado.preparo) {
      if (!item.faltantes.length) continue
      const atual = faltantes.get(item.id) ?? { insumoId: item.id, nome: item.nome, chaves: [] }
      for (const chave of item.faltantes) if (!atual.chaves.includes(chave)) atual.chaves.push(chave)
      faltantes.set(item.id, atual)
    }
    return {
      preparo: resultado.preparo.map((item) => ({ id: item.id, nome: item.nome, texto: textoDoPreparo(item), faltantes: item.faltantes })),
      faltantesPorInsumo: [...faltantes.values()],
    }
  } catch {
    return { preparo: [], faltantesPorInsumo: [] }
  }
}

export async function simularComposicao(
  tenantId: string,
  dados: {
    tipo: "receita" | "produto"
    itens: Array<{ insumoId?: string | null; receitaId?: string | null; subReceitaId?: string | null; quantidade: number; unidade: "G" | "KG" | "ML" | "L" | "UN" }>
    rendimentoQtde?: number
    rendimentoUnidade?: "G" | "KG" | "ML" | "L" | "UN"
    porcoes?: number
    pesoLiquidoG?: number | null
  },
) {
  const db = prismaDoTenant(tenantId)
  const catalogo = await db.nutriente.findMany({ orderBy: { ordem: "asc" }, select: { id: true, chave: true, unidade: true } })
  const componentes: ComponenteNutricional[] = []
  for (const item of dados.itens) {
    if (item.insumoId) {
      const insumo = await carregarInsumo(db, item.insumoId)
      if (!insumo) continue
      componentes.push(componenteDoInsumo(insumo, catalogo, item.quantidade, item.unidade))
    } else {
      const receitaId = item.receitaId ?? item.subReceitaId
      if (!receitaId) continue
      componentes.push(...(await expandirReceita(db, receitaId, catalogo, item.quantidade, new Set())).map((linha) => linha.componente))
    }
  }
  if (!componentes.length) return null
  let quantidadeFinal = dados.pesoLiquidoG ?? undefined
  let unidadeFinal: "G" | "ML" | undefined = dados.pesoLiquidoG ? "G" : undefined
  if (dados.tipo === "receita" && dados.rendimentoQtde && dados.rendimentoUnidade && dados.rendimentoUnidade !== "UN") {
    const normalizada = unidadeNutricional(dados.rendimentoUnidade)
    if (normalizada.unidade === "UN") return null
    quantidadeFinal = new Decimal(dados.rendimentoQtde).mul(normalizada.fator).toNumber()
    unidadeFinal = normalizada.unidade
  }
  return calcularNutricao({ componentes, porcoes: dados.porcoes ?? 1, quantidadeFinal, unidadeFinal })
}
