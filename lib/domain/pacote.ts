import type { ISODateString } from "@/lib/domain/datas"
import { somarDias } from "@/lib/domain/datas"

export type StatusPacoteCliente = "ATIVO" | "ESGOTADO" | "VENCIDO" | "CANCELADO"

/** Marcador de snapshot / UI para “todas” as opções elegíveis. */
export const ELEGIVEL_TODOS = "*" as const

export type ElegibilidadePacote = {
  produtoIds: readonly string[]
  categoriaIds: readonly string[]
  todosProdutos?: boolean
  todasCategorias?: boolean
}

export type ConsumoNaoEstornado = {
  unidades: number
  valorApropriadoCentavos: number
}

/** Unidades restantes do pacote (consumos estornados não entram). */
export function saldoUnidades(quantidadeUnidades: number, consumos: readonly { unidades: number }[]): number {
  const usado = consumos.reduce((soma, c) => soma + c.unidades, 0)
  return Math.max(0, quantidadeUnidades - usado)
}

/** Quociente inteiro do valor unitário; o resto fica para o último consumo. */
export function valorUnitarioBaseCentavos(precoCentavos: number, quantidadeUnidades: number): number {
  if (quantidadeUnidades <= 0) return 0
  return Math.floor(precoCentavos / quantidadeUnidades)
}

/**
 * Apropria o valor de `unidades` consumidas agora, considerando o que já foi consumido.
 * A soma de todos os valores apropriados até esgotar o pacote é exatamente `precoCentavos`.
 */
export function valorApropriadoDoConsumo(args: {
  precoCentavos: number
  quantidadeUnidades: number
  unidadesJaConsumidas: number
  unidadesAgora: number
}): number {
  const { precoCentavos, quantidadeUnidades, unidadesJaConsumidas, unidadesAgora } = args
  if (unidadesAgora <= 0 || quantidadeUnidades <= 0) return 0
  const base = valorUnitarioBaseCentavos(precoCentavos, quantidadeUnidades)
  const resto = precoCentavos - base * quantidadeUnidades
  const fim = unidadesJaConsumidas + unidadesAgora
  if (fim > quantidadeUnidades) {
    throw new Error("Consumo excede a quantidade do pacote.")
  }
  let valor = base * unidadesAgora
  // O restante de centavos vai para a(s) unidade(s) finais do pacote.
  if (fim === quantidadeUnidades) {
    valor += resto
  }
  return valor
}

export function produtoElegivelNoPacote(
  produto: { id: string; categoriaId: string | null },
  elegiveis: ElegibilidadePacote,
): boolean {
  if (elegiveis.todosProdutos || elegiveis.produtoIds.includes(ELEGIVEL_TODOS)) return true
  if (elegiveis.todasCategorias || elegiveis.categoriaIds.includes(ELEGIVEL_TODOS)) return true
  if (elegiveis.produtoIds.includes(produto.id)) return true
  if (produto.categoriaId && elegiveis.categoriaIds.includes(produto.categoriaId)) return true
  return false
}

export function pacoteVencido(venceEm: ISODateString | null, hoje: ISODateString): boolean {
  return venceEm !== null && venceEm < hoje
}

export function statusDerivadoDoPacote(args: {
  statusGravado: StatusPacoteCliente
  saldo: number
  venceEm: ISODateString | null
  hoje: ISODateString
}): StatusPacoteCliente {
  if (args.statusGravado === "CANCELADO") return "CANCELADO"
  if (pacoteVencido(args.venceEm, args.hoje)) return "VENCIDO"
  if (args.saldo <= 0) return "ESGOTADO"
  return "ATIVO"
}

export function podeAbaterPacote(status: StatusPacoteCliente, saldo: number): boolean {
  return status === "ATIVO" && saldo > 0
}

export function calcularVencimento(
  compradoEm: ISODateString,
  validadeDias: number | null | undefined,
): ISODateString | null {
  if (validadeDias === null || validadeDias === undefined || validadeDias <= 0) return null
  return somarDias(compradoEm, validadeDias)
}

export function alertaVencimentoEm(venceEm: ISODateString | null, hoje: ISODateString, dias = 7): boolean {
  if (!venceEm || pacoteVencido(venceEm, hoje)) return false
  const limite = somarDias(hoje, dias)
  return venceEm <= limite
}

export function alertaSaldoBaixo(saldo: number, limiar = 2): boolean {
  return saldo > 0 && saldo <= limiar
}

/** Quantas unidades abater de um item, limitado pelo saldo e pela quantidade pedida. */
export function unidadesAAbater(solicitadas: number, quantidadeItem: number, saldo: number): number {
  return Math.max(0, Math.min(solicitadas, quantidadeItem, saldo))
}

/**
 * Recalcula totais de um item após abater `unidadesAbatidas` pelo valor apropriado do pacote.
 * Unidades restantes mantêm o preço de catálogo.
 */
export function totalItemComAbatimento(args: {
  quantidade: number
  precoCatalogoCentavos: number
  unidadesAbatidas: number
  valorApropriadoCentavos: number
}): { totalCentavos: number; pagoComPacoteCentavos: number; aPagarCentavos: number } {
  const restantes = args.quantidade - args.unidadesAbatidas
  const aPagarCentavos = Math.max(0, restantes) * args.precoCatalogoCentavos
  const totalCentavos = args.valorApropriadoCentavos + aPagarCentavos
  return {
    totalCentavos,
    pagoComPacoteCentavos: args.valorApropriadoCentavos,
    aPagarCentavos,
  }
}

export function somaValoresApropriados(consumos: readonly ConsumoNaoEstornado[]): number {
  return consumos.reduce((s, c) => s + c.valorApropriadoCentavos, 0)
}
