import { createHash } from "node:crypto"

import type { ChaveDeNutriente } from "../../lib/domain/catalogo-nutrientes"
import type { ISODateString } from "../../lib/domain/datas"
import type { DadosProduto } from "../../lib/schemas/produto"
import type { DadosReceita } from "../../lib/schemas/receita"
import { prisma } from "../../lib/prisma"
import { registrarCompra } from "../../lib/services/compras-registradas"
import { atualizarProduto, criarProduto } from "../../lib/services/produtos"
import { atualizarReceita, criarReceita } from "../../lib/services/receitas"

export const SENHA_DE_DESENVOLVIMENTO = "pratio-dev-123"

export type PerfilNutricional = Partial<Record<ChaveDeNutriente, number>>
export type TipoMovimentacaoInsumo = "INGREDIENTE" | "EMBALAGEM" | "OUTRO"
export type UnidadeBaseInsumo = "G" | "ML" | "UN"

export type InsumoDemo = {
  chave: string
  nome: string
  tipo: TipoMovimentacaoInsumo
  categoria: string
  unidadeBase: UnidadeBaseInsumo
  embalagemQtde: number
  embalagemPrecoCentavos: number
  fatorCorrecao: number
  fatorCoccao: number
  estoqueMinimo: number
  alergenicos: string[]
  nutricao: PerfilNutricional
}

export type NutrienteDoCatalogo = { id: string; chave: string; unidade: "KCAL" | "G" | "MG" | "UG" }

export const OBSERVACAO_NUTRICIONAL =
  "Seed de demonstração: valores por 100 g da base crua. Referência USDA FoodData Central (SR Legacy), domínio público."

export async function ativarModulos(tenantId: string, modulos: readonly ("NUTRICAO" | "ENTREGAS" | "ASSINATURAS" | "ESTOQUE" | "FINANCEIRO")[]) {
  for (const modulo of modulos) {
    await prisma.tenantModulo.upsert({
      where: { tenantId_modulo: { tenantId, modulo } },
      create: { tenantId, modulo, ativo: true },
      update: { ativo: true },
    })
  }
}

export async function obterCategoria(tenantId: string, tipo: "INSUMO" | "PRODUTO", nome: string, ordem: number) {
  return prisma.categoria.upsert({
    where: { tenantId_tipo_nome: { tenantId, tipo, nome } },
    create: { tenantId, tipo, nome, ordem },
    update: { ordem },
    select: { id: true },
  })
}

export async function obterFornecedor(tenantId: string, nome: string, observacoes: string) {
  return prisma.fornecedor.upsert({
    where: { tenantId_nome: { tenantId, nome } },
    create: { tenantId, nome, observacoes },
    update: { ativo: true },
    select: { id: true },
  })
}

export async function gravarNutricao(tenantId: string, insumoId: string, perfil: PerfilNutricional, nutrientes: NutrienteDoCatalogo[]) {
  await prisma.insumoNutriente.deleteMany({ where: { tenantId, insumoId } })
  await prisma.insumoNutriente.createMany({
    data: nutrientes.map((nutriente) => {
      const valor = perfil[nutriente.chave as ChaveDeNutriente]
      return {
        tenantId,
        insumoId,
        nutrienteId: nutriente.id,
        valor: valor === undefined ? null : valor.toFixed(6),
        estado: valor === undefined ? "TRACO" as const : "CONHECIDO" as const,
        unidade: nutriente.unidade,
        origem: "OVERRIDE" as const,
        observacao: OBSERVACAO_NUTRICIONAL,
      }
    }),
  })
}

export async function gravarAlergenicos(tenantId: string, insumoId: string, chaves: string[]) {
  await prisma.insumoAlergenico.deleteMany({ where: { tenantId, insumoId } })
  if (!chaves.length) return
  await prisma.insumoAlergenico.createMany({
    data: chaves.map((chave) => ({
      tenantId,
      insumoId,
      chave,
      estado: "CONTEM" as const,
      origem: "DECLARACAO" as const,
      observacao: "Declarado no seed de demonstração.",
    })),
  })
}

export async function gravarInsumoDemo(
  tenantId: string,
  fornecedorId: string,
  categoriaId: string,
  item: InsumoDemo,
  nutrientes: NutrienteDoCatalogo[],
) {
  const custo = item.embalagemPrecoCentavos / item.embalagemQtde
  const macro = (chave: ChaveDeNutriente) => item.nutricao[chave]?.toFixed(3) ?? null
  const dados = {
    tipo: item.tipo,
    categoriaId,
    fornecedorPadraoId: fornecedorId,
    unidadeBase: item.unidadeBase,
    embalagemQtde: item.embalagemQtde.toFixed(3),
    embalagemPrecoCentavos: item.embalagemPrecoCentavos,
    custoPorUnidadeBaseCentavos: custo.toFixed(6),
    fatorCorrecao: item.fatorCorrecao.toFixed(3),
    fatorCoccao: item.fatorCoccao.toFixed(3),
    baseNutricional: "CRU" as const,
    calorias: macro("calorias"),
    proteinas: macro("proteinas"),
    carboidratos: macro("carboidratos"),
    gorduras: macro("gorduras"),
    fibras: macro("fibras"),
    sodioMg: macro("sodio"),
    alergenicos: item.alergenicos,
    estoqueMinimo: item.estoqueMinimo.toFixed(3),
    ativo: true,
  }
  const salvo = await prisma.insumo.upsert({
    where: { tenantId_nome: { tenantId, nome: item.nome } },
    create: { tenantId, nome: item.nome, ...dados },
    update: dados,
    select: { id: true },
  })
  if (Object.keys(item.nutricao).length) {
    await gravarNutricao(tenantId, salvo.id, item.nutricao, nutrientes)
  } else {
    await prisma.insumoNutriente.deleteMany({ where: { tenantId, insumoId: salvo.id } })
  }
  await gravarAlergenicos(tenantId, salvo.id, item.alergenicos)
  return salvo.id
}

/** UUID determinístico para a compra complementar, quando o seed cresce depois da primeira execução. */
function idDaCompraComplementar(compraBase: string, nomes: string[]) {
  const hex = createHash("sha1").update(`${compraBase}:${[...nomes].sort().join("|")}`).digest("hex")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

export async function semearEstoqueInicial(
  tenantId: string,
  userId: string,
  dados: {
    compraId: string
    data: ISODateString
    fornecedorNome: string
    fornecedorObservacoes: string
    observacoes: string
    itens: InsumoDemo[]
  },
) {
  const insumos = await prisma.insumo.findMany({
    where: { tenantId, nome: { in: dados.itens.map((item) => item.nome) } },
    select: { id: true, nome: true },
  })
  const porNome = new Map(insumos.map((insumo) => [insumo.nome, insumo.id]))
  const comprados = await prisma.compraItem.findMany({
    where: { tenantId, insumoId: { in: insumos.map((insumo) => insumo.id) } },
    select: { insumoId: true },
  })
  const jaComprados = new Set(comprados.map((item) => item.insumoId))
  const faltantes = dados.itens.filter((item) => !jaComprados.has(porNome.get(item.nome) as string))

  if (faltantes.length) {
    const fornecedor = await obterFornecedor(tenantId, dados.fornecedorNome, dados.fornecedorObservacoes)
    const compraExiste = await prisma.compra.findUnique({ where: { id: dados.compraId }, select: { id: true } })
    await registrarCompra(tenantId, userId, {
      id: compraExiste ? idDaCompraComplementar(dados.compraId, faltantes.map((item) => item.nome)) : dados.compraId,
      data: dados.data,
      fornecedorId: fornecedor.id,
      observacoes: dados.observacoes,
      itens: faltantes.map((item) => ({
        insumoId: porNome.get(item.nome) as string,
        unidadeBase: item.unidadeBase,
        quantidade: item.embalagemQtde.toFixed(3),
        precoTotalCentavos: item.embalagemPrecoCentavos,
        atualizaCusto: true,
      })),
    }, true)
  }

  for (const item of dados.itens) {
    const insumo = await prisma.insumo.findUniqueOrThrow({
      where: { tenantId_nome: { tenantId, nome: item.nome } },
      select: { id: true },
    })
    await prisma.estoqueInsumo.upsert({
      where: { insumoId: insumo.id },
      create: { tenantId, insumoId: insumo.id, qtdeAtual: "0.000", qtdeMinima: item.estoqueMinimo.toFixed(3) },
      update: { qtdeMinima: item.estoqueMinimo.toFixed(3) },
    })
  }
}

export async function salvarReceita(tenantId: string, userId: string, dados: DadosReceita) {
  const existente = await prisma.receita.findFirst({ where: { tenantId, nome: dados.nome }, select: { id: true } })
  return existente ? atualizarReceita(tenantId, userId, existente.id, dados) : criarReceita(tenantId, userId, dados)
}

export async function salvarProduto(tenantId: string, userId: string, dados: DadosProduto) {
  const existente = await prisma.produto.findFirst({ where: { tenantId, nome: dados.nome }, select: { id: true } })
  return existente ? atualizarProduto(tenantId, userId, existente.id, dados) : criarProduto(tenantId, userId, dados)
}

/** Só libera escrita sem confirmação quando o banco é local. */
export function ehBancoLocal(url: string | undefined) {
  if (!url) return false
  try {
    const host = new URL(url).hostname
    return host === "localhost" || host === "127.0.0.1" || host === "::1"
  } catch {
    return false
  }
}
