import { paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"

/**
 * Compra por embalagens inteiras (seção 10.11, passos 5 e 6; ADR 0014).
 */

export interface EmbalagemDeCompra {
  /** Quantidade da embalagem na unidade base do insumo (`embalagemQtde`). */
  quantidade: EntradaDecimal
  precoCentavos: number
}

export interface CompraDoInsumo {
  quantidadeAComprar: Decimal
  /** Embalagens inteiras a comprar (arredondadas para cima). */
  embalagens: number
  /** Quantidade total comprada na unidade base (`embalagens × quantidade da embalagem`). */
  quantidadeComprada: Decimal
  /** `embalagens × preço da embalagem`, em centavos inteiros. */
  custoEstimadoCentavos: number
}

/** Motivo da compra (#140): produção do período, reposição do mínimo, ou ambos. */
export type MotivoDaCompra = "producao" | "reposicao_minimo" | "producao_e_reposicao"

/** Resultado do cálculo do motivo e parcelas (#140). */
export interface MotivoDaCompraCalculado {
  motivo: MotivoDaCompra
  quantidadeDaProducao: string
  quantidadeDaReposicao: string
}

/**
 * Calcula o motivo da compra e as parcelas de quantidade (#140).
 * - `demanda`: quantidade necessária para a produção do período
 * - `saldo`: quantidade em estoque
 * - `minimo`: estoque mínimo
 * - `ehSoReposicao`: se o insumo entrou na lista só por causa do mínimo
 */
export function calcularMotivoDaCompra(
  demanda: EntradaDecimal,
  saldo: EntradaDecimal,
  minimo: EntradaDecimal,
  ehSoReposicao: boolean,
): MotivoDaCompraCalculado {
  const demandaDec = paraDecimal(demanda, "A quantidade necessária")
  const saldoDec = paraDecimal(saldo, "O saldo")
  const minimoDec = paraDecimal(minimo, "O mínimo")
  const temDemanda = demandaDec.gt(0)
  const precisaReposicao = minimoDec.gt(saldoDec)
  const motivo: MotivoDaCompra =
    ehSoReposicao || (!temDemanda && precisaReposicao)
      ? "reposicao_minimo"
      : temDemanda && precisaReposicao
        ? "producao_e_reposicao"
        : "producao"
  const quantidadeDaProducao = temDemanda
    ? demandaDec.minus(demandaDec.gt(saldoDec) ? saldoDec : demandaDec).toString()
    : "0"
  const quantidadeDaReposicao = precisaReposicao ? minimoDec.minus(saldoDec).toString() : "0"
  return { motivo, quantidadeDaProducao, quantidadeDaReposicao }
}

/**
 * Calcula o custo separado entre produção e reposição (#140).
 * Retorna { custoDaProducao, custoDaReposicao } em centavos.
 */
export function separarCustoDeProducaoEReposicao(
  compras: { motivo: MotivoDaCompra; quantidadeDaProducao: string; quantidadeDaReposicao: string; custoEstimadoCentavos: number }[],
): { custoDaProducao: number; custoDaReposicao: number } {
  const total = compras.reduce((soma, c) => soma + c.custoEstimadoCentavos, 0)
  const custoDaProducao = compras.reduce((soma, c) => {
    if (c.motivo === "producao") return soma + c.custoEstimadoCentavos
    if (c.motivo === "producao_e_reposicao") {
      const totalQty = Number(c.quantidadeDaProducao) + Number(c.quantidadeDaReposicao)
      if (totalQty > 0) {
        return soma + Math.round(c.custoEstimadoCentavos * (Number(c.quantidadeDaProducao) / totalQty))
      }
    }
    return soma
  }, 0)
  return { custoDaProducao, custoDaReposicao: total - custoDaProducao }
}

export function calcularCompraDoInsumo(necessidade: EntradaDecimal, embalagem: EmbalagemDeCompra, saldo: EntradaDecimal = 0, minimo: EntradaDecimal = 0): CompraDoInsumo {
  const necessaria = paraDecimal(necessidade, "A necessidade do insumo")
  const tamanho = paraDecimal(embalagem.quantidade, "A quantidade da embalagem")
  if (necessaria.lt(0)) throw new Error("A necessidade do insumo não pode ser negativa.")
  if (tamanho.lte(0)) throw new Error("A quantidade da embalagem precisa ser maior que zero.")
  if (!Number.isInteger(embalagem.precoCentavos) || embalagem.precoCentavos < 0) {
    throw new Error("O preço da embalagem precisa ser um valor inteiro em centavos, não negativo.")
  }
  const disponivel = paraDecimal(saldo, "O saldo do insumo")
  if (disponivel.lt(0)) throw new Error("O saldo do insumo não pode ser negativo.")
  const estoqueMinimo = paraDecimal(minimo, "O estoque mínimo do insumo")
  if (estoqueMinimo.lt(0)) throw new Error("O estoque mínimo do insumo não pode ser negativo.")
  const falta = necessaria.plus(estoqueMinimo).minus(disponivel)
  const quantidadeAComprar = falta.lt(0) ? zero() : falta
  const embalagens = quantidadeAComprar.div(tamanho).ceil().toNumber()
  return {
    quantidadeAComprar,
    embalagens,
    quantidadeComprada: tamanho.mul(embalagens),
    custoEstimadoCentavos: embalagens * embalagem.precoCentavos,
  }
}
