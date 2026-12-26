/**
 * Fichas dos pedidos × compras recebidas no período (#231).
 *
 * Leitura de compra, distinta do CMV (RF-908): quantidade da explosão das fichas,
 * valor pela ficha no momento do pedido, compra recebida e diferença.
 * Sem banco.
 */

import { arredondar, paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"

export const AVISO_COMPRA_E_PRODUCAO =
  "Compra de um mês pode abastecer a produção de outro. Um período curto distorce."

export const MOTIVO_COMPRA_SEM_ESTOQUE =
  "A compra recebida depende do módulo Estoque. O lado das fichas continua visível."

export interface CustoNoHistorico {
  registradoEm: Date
  custoPorUnidadeBaseCentavos: EntradaDecimal
}

export interface PedidoDeFicha {
  insumoId: string
  quantidade: EntradaDecimal
  /** Custo por unidade base no momento do pedido, em centavos. */
  custoPorUnidadeBaseCentavos: EntradaDecimal
}

export interface CompraRecebidaDeInsumo {
  insumoId: string
  quantidadeRecebida: EntradaDecimal
  precoRecebidoCentavos: number
}

export interface InsumoDaComparacao {
  insumoId: string
  nome: string
  unidadeBase: string
}

export interface LinhaComprasVsFichas {
  insumoId: string
  nome: string
  unidadeBase: string
  quantidadePedida: string | null
  quantidadeRecebida: string | null
  valorFichaCentavos: number | null
  valorRecebidoCentavos: number | null
  diferencaQuantidade: string | null
  diferencaCentavos: number | null
}

export interface ResultadoComprasVsFichasDominio {
  fichasPediamCentavos: number
  comprasReceberamCentavos: number | null
  diferencaCentavos: number | null
  itens: LinhaComprasVsFichas[]
}

function quantidadeTexto(valor: Decimal): string {
  return arredondar(valor, 3).toString()
}

/** Último custo com `registradoEm` ≤ momento; sem histórico anterior, o cadastro atual. */
export function custoVigenteEm(
  historico: readonly CustoNoHistorico[],
  momento: Date,
  custoAtual: EntradaDecimal,
): Decimal {
  let escolhido: Decimal | null = null
  for (const linha of historico) {
    if (linha.registradoEm.getTime() <= momento.getTime()) {
      escolhido = paraDecimal(linha.custoPorUnidadeBaseCentavos, "custo")
    }
  }
  return escolhido ?? paraDecimal(custoAtual, "custoAtual")
}

function acumularPedidos(pedidos: readonly PedidoDeFicha[]) {
  const porInsumo = new Map<string, { quantidade: Decimal; valor: Decimal }>()
  for (const pedido of pedidos) {
    const quantidade = paraDecimal(pedido.quantidade, "quantidadePedida")
    if (quantidade.lte(0)) continue
    const atual = porInsumo.get(pedido.insumoId) ?? { quantidade: zero(), valor: zero() }
    atual.quantidade = atual.quantidade.plus(quantidade)
    atual.valor = atual.valor.plus(
      quantidade.mul(paraDecimal(pedido.custoPorUnidadeBaseCentavos, "custoPedido")),
    )
    porInsumo.set(pedido.insumoId, atual)
  }
  return porInsumo
}

function acumularCompras(compras: readonly CompraRecebidaDeInsumo[]) {
  const porInsumo = new Map<string, { quantidade: Decimal; centavos: number }>()
  for (const compra of compras) {
    const quantidade = paraDecimal(compra.quantidadeRecebida, "quantidadeRecebida")
    const atual = porInsumo.get(compra.insumoId) ?? { quantidade: zero(), centavos: 0 }
    atual.quantidade = atual.quantidade.plus(quantidade)
    atual.centavos += compra.precoRecebidoCentavos
    porInsumo.set(compra.insumoId, atual)
  }
  return porInsumo
}

function chaveDeOrdem(linha: LinhaComprasVsFichas): number {
  if (linha.diferencaCentavos === null) return -1
  return Math.abs(linha.diferencaCentavos)
}

export function compararComprasComFichas(entrada: {
  insumos: readonly InsumoDaComparacao[]
  pedidos: readonly PedidoDeFicha[]
  compras: readonly CompraRecebidaDeInsumo[] | null
}): ResultadoComprasVsFichasDominio {
  const pedidos = acumularPedidos(entrada.pedidos)
  const compras = entrada.compras === null ? null : acumularCompras(entrada.compras)
  const ids = new Set<string>([
    ...pedidos.keys(),
    ...(compras ? compras.keys() : []),
  ])
  const cadastro = new Map(entrada.insumos.map((i) => [i.insumoId, i]))

  const itens: LinhaComprasVsFichas[] = []
  let fichasPediamCentavos = 0
  let comprasReceberamCentavos = 0

  for (const insumoId of ids) {
    const info = cadastro.get(insumoId)
    const pedido = pedidos.get(insumoId)
    const compra = compras?.get(insumoId)
    const valorFichaCentavos = pedido ? arredondar(pedido.valor, 0).toNumber() : null
    const valorRecebidoCentavos = compra ? compra.centavos : null
    if (valorFichaCentavos !== null) fichasPediamCentavos += valorFichaCentavos
    if (valorRecebidoCentavos !== null) comprasReceberamCentavos += valorRecebidoCentavos

    const ambos = pedido !== undefined && compra !== undefined
    itens.push({
      insumoId,
      nome: info?.nome ?? insumoId,
      unidadeBase: info?.unidadeBase ?? "UN",
      quantidadePedida: pedido ? quantidadeTexto(pedido.quantidade) : null,
      quantidadeRecebida: compra ? quantidadeTexto(compra.quantidade) : null,
      valorFichaCentavos,
      valorRecebidoCentavos,
      diferencaQuantidade: ambos ? quantidadeTexto(compra.quantidade.minus(pedido.quantidade)) : null,
      diferencaCentavos:
        ambos && valorFichaCentavos !== null && valorRecebidoCentavos !== null
          ? valorRecebidoCentavos - valorFichaCentavos
          : null,
    })
  }

  itens.sort((a, b) => {
    const ordem = chaveDeOrdem(b) - chaveDeOrdem(a)
    if (ordem !== 0) return ordem
    return a.nome.localeCompare(b.nome, "pt-BR")
  })

  const comprasOk = compras !== null
  return {
    fichasPediamCentavos,
    comprasReceberamCentavos: comprasOk ? comprasReceberamCentavos : null,
    diferencaCentavos: comprasOk ? comprasReceberamCentavos - fichasPediamCentavos : null,
    itens,
  }
}

const UNIDADE_MAIOR: Record<string, { unidade: string; fator: number }> = {
  G: { unidade: "kg", fator: 1000 },
  ML: { unidade: "L", fator: 1000 },
}

/** Quantidade na unidade de leitura do dono (g→kg, ml→L a partir de 1000). */
export function quantidadeParaLeitura(
  quantidade: string | null,
  unidadeBase: string,
): { quantidade: string; unidade: string } | null {
  if (quantidade === null) return null
  const valor = paraDecimal(quantidade, "quantidade")
  const maior = UNIDADE_MAIOR[unidadeBase]
  if (maior && valor.abs().gte(maior.fator)) {
    return { quantidade: valor.div(maior.fator).toString(), unidade: maior.unidade }
  }
  return { quantidade: valor.toString(), unidade: unidadeBase.toLowerCase() }
}
