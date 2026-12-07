import { unidadeBaseDe } from "@/lib/domain/conversao-unidades"
import { conflito, ErroDeNegocio } from "@/lib/http/erros"
import type { DadosCompra, DadosCompraPorNota } from "@/lib/schemas/compra"
import type { DadosInsumo } from "@/lib/schemas/insumo"
import { registrarCompra } from "@/lib/services/compras-registradas"
import { criarInsumoNaTransacao } from "@/lib/services/insumos"
import {
  fecharRascunhoAposPainel,
  registrarApelidosDasDescricoes,
} from "@/lib/services/rascunhos-compra"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

/**
 * RF-806: cria insumos novos da revisão e registra a compra no fluxo existente (ADR 0024).
 * A foto não é gravada. Confirmações alimentam ApelidoInsumo (#178).
 */
export async function registrarCompraPorNota(
  tenantId: string,
  userId: string,
  dados: DadosCompraPorNota,
) {
  const resultado = await registrarCompra(tenantId, userId, async (tx) => {
    const preparados = await prepararItensDaNota(tx, tenantId, userId, dados)
    const pares = dados.itens.flatMap((item, indice) => {
      const descricao = item.descricaoNota?.trim()
        || (item.modo === "novo" ? item.nome : "")
      const insumoId = preparados.itens[indice]?.insumoId
      if (!descricao || !insumoId) return []
      return [{ descricao, insumoId, fornecedorId: dados.fornecedorId }]
    })
    if (pares.length) await registrarApelidosDasDescricoes(tx, tenantId, pares)
    return preparados
  })

  if (dados.rascunhoId && !resultado.repetida) {
    const porInsumo = new Map(resultado.compra.itens.map((item) => [item.insumoId, item.insumoId]))
    const pares = dados.itens.flatMap((item) => {
      const descricao = item.descricaoNota?.trim() || (item.modo === "novo" ? item.nome : "")
      const insumoId = item.modo === "existente"
        ? item.insumoId
        : resultado.compra.itens.find((linha) => linha.insumo.nome === item.nome)?.insumoId
      if (!descricao || !insumoId || !porInsumo.has(insumoId)) return []
      return [{ descricao, insumoId }]
    })
    await fecharRascunhoAposPainel(
      tenantId,
      dados.rascunhoId,
      resultado.compra.id,
      pares,
      dados.fornecedorId,
    )
  }

  return resultado
}

async function prepararItensDaNota(tx: TransacaoDoTenant, tenantId: string, userId: string, dados: DadosCompraPorNota) {
  const itensCompra: DadosCompra["itens"] = []

  for (const item of dados.itens) {
    if (item.modo === "existente") {
      itensCompra.push({
        insumoId: item.insumoId,
        unidadeBase: item.unidadeBase,
        quantidade: item.quantidade,
        precoTotalCentavos: item.precoTotalCentavos,
        atualizaCusto: item.atualizaCusto,
        validade: item.validade,
        codigoLote: item.codigoLote,
      })
      continue
    }

    const baseEsperada = unidadeBaseDe(item.unidadeEntrada)
    const existente = await tx.insumo.findFirst({
      where: { nome: item.nome },
      select: { id: true, unidadeBase: true, ativo: true },
    })

    let insumoId: string
    let unidadeBase: "G" | "ML" | "UN"

    if (existente?.ativo) {
      unidadeBase = existente.unidadeBase as "G" | "ML" | "UN"
      if (unidadeBase !== baseEsperada) {
        throw new ErroDeNegocio(
          422,
          "UNIDADE_DESATUALIZADA",
          `${item.nome}: já existe com unidade ${unidadeBase.toLowerCase()}. Ajuste a linha ou use outro nome.`,
        )
      }
      insumoId = existente.id
    } else if (existente && !existente.ativo) {
      throw conflito("NOME_EM_USO", `Já existe um insumo inativo chamado ${item.nome}. Reative-o no cadastro.`)
    } else {
      const cadastro: DadosInsumo = {
        nome: item.nome,
        tipo: "INGREDIENTE",
        categoriaId: null,
        unidadeEntrada: item.unidadeEntrada,
        embalagemQuantidade: item.embalagemQuantidade,
        embalagemPrecoCentavos: item.embalagemPrecoCentavos,
        fatorCorrecao: 1,
        fatorCoccao: 1,
        ativo: true,
      }
      insumoId = await criarInsumoNaTransacao(tx, tenantId, userId, cadastro, { adiarPreco: true })
      unidadeBase = baseEsperada
    }

    itensCompra.push({
      insumoId,
      unidadeBase,
      quantidade: item.quantidade,
      precoTotalCentavos: item.precoTotalCentavos,
      atualizaCusto: item.atualizaCusto,
      validade: item.validade,
      codigoLote: item.codigoLote,
    })
  }

  const ids = itensCompra.map((item) => item.insumoId)
  if (new Set(ids).size !== ids.length) {
    throw new ErroDeNegocio(
      422,
      "INSUMO_DUPLICADO",
      "Junte quantidade e valor em uma única linha por insumo antes de confirmar.",
    )
  }

  return {
    id: dados.id,
    data: dados.data,
    fornecedorId: dados.fornecedorId,
    observacoes: dados.observacoes,
    itens: itensCompra,
  }
}
