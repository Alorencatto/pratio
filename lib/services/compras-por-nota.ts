import { unidadeBaseDe } from "@/lib/domain/conversao-unidades"
import { conflito, ErroDeNegocio } from "@/lib/http/erros"
import type { DadosCompra, DadosCompraPorNota } from "@/lib/schemas/compra"
import type { DadosInsumo } from "@/lib/schemas/insumo"
import { registrarCompra } from "@/lib/services/compras-registradas"
import { criarInsumoNaTransacao } from "@/lib/services/insumos"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

/**
 * RF-806: cria insumos novos da revisão e registra a compra no fluxo existente (ADR 0024).
 * A foto não é gravada.
 */
export async function registrarCompraPorNota(
  tenantId: string,
  userId: string,
  dados: DadosCompraPorNota,
) {
  return registrarCompra(tenantId, userId, (tx) => prepararItensDaNota(tx, tenantId, userId, dados))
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
