import { prazoLimite } from "@/lib/domain/cardapio"
import { paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"

export type SituacaoDoDia = "LIVRE" | "QUASE_CHEIO" | "LOTADO" | "BLOQUEADO" | "FECHADO"

export const LIMITE_QUASE_CHEIO = 0.8

export interface ConfigAgenda {
  timezone: string
  horarioCorte: string | null
  antecedenciaMinimaHoras: number
  diasFuncionamento: number[]
  capacidadePedidosDia: number | null
  capacidadeUnidadesDia: number | null
}

export interface BloqueioDaAgenda {
  inicio: ISODateString
  fim: ISODateString
  motivo: string
}

export interface OcupacaoDoDia {
  pedidos: number
  unidades: number
  produtos: { produtoId: string; nome: string; quantidade: number; capacidadeDiaria: number | null }[]
}

export interface ItemConferido {
  produtoId: string
  nome: string
  quantidade: number
  capacidadeDiaria: number | null
}

export interface AvisoDaAgenda {
  code: string
  mensagem: string
}

export interface SituacaoCalculada {
  situacao: SituacaoDoDia
  motivoBloqueio: string | null
  pedidos: number
  unidades: number
}

/** 0 = domingo … 6 = sábado, no calendário civil (UTC da data `@db.Date`). */
export function diaDaSemana(data: ISODateString): number {
  return paraDataDoBanco(data).getUTCDay()
}

export function bloqueioNaData(data: ISODateString, bloqueios: BloqueioDaAgenda[]): BloqueioDaAgenda | null {
  return bloqueios.find((bloqueio) => bloqueio.inicio <= data && data <= bloqueio.fim) ?? null
}

export function intervalosSeSobrepoem(aInicio: string, aFim: string, bInicio: string, bFim: string): boolean {
  return aInicio <= bFim && bInicio <= aFim
}

function razao(usado: number, teto: number | null): number | null {
  if (teto === null || teto <= 0) return null
  return usado / teto
}

function lotadoPorCapacidade(ocupacao: OcupacaoDoDia, config: ConfigAgenda): boolean {
  if (config.capacidadePedidosDia !== null && ocupacao.pedidos >= config.capacidadePedidosDia) return true
  if (config.capacidadeUnidadesDia !== null && ocupacao.unidades >= config.capacidadeUnidadesDia) return true
  return ocupacao.produtos.some((produto) => produto.capacidadeDiaria !== null && produto.quantidade >= produto.capacidadeDiaria)
}

function quaseCheio(ocupacao: OcupacaoDoDia, config: ConfigAgenda): boolean {
  const razoes = [
    razao(ocupacao.pedidos, config.capacidadePedidosDia),
    razao(ocupacao.unidades, config.capacidadeUnidadesDia),
    ...ocupacao.produtos.map((produto) => razao(produto.quantidade, produto.capacidadeDiaria)),
  ]
  return razoes.some((valor) => valor !== null && valor >= LIMITE_QUASE_CHEIO)
}

export function situacaoDoDia(
  data: ISODateString,
  ocupacao: OcupacaoDoDia,
  config: ConfigAgenda,
  bloqueios: BloqueioDaAgenda[],
): SituacaoCalculada {
  const bloqueio = bloqueioNaData(data, bloqueios)
  const base = { pedidos: ocupacao.pedidos, unidades: ocupacao.unidades, motivoBloqueio: bloqueio?.motivo ?? null }
  if (bloqueio) return { ...base, situacao: "BLOQUEADO" }
  if (!config.diasFuncionamento.includes(diaDaSemana(data))) return { ...base, situacao: "FECHADO", motivoBloqueio: null }
  if (lotadoPorCapacidade(ocupacao, config)) return { ...base, situacao: "LOTADO", motivoBloqueio: null }
  if (quaseCheio(ocupacao, config)) return { ...base, situacao: "QUASE_CHEIO", motivoBloqueio: null }
  return { ...base, situacao: "LIVRE", motivoBloqueio: null }
}

export function conferirPedido(entrada: {
  data: ISODateString
  ocupacao: OcupacaoDoDia
  itens: ItemConferido[]
  config: ConfigAgenda
  bloqueios: BloqueioDaAgenda[]
  agora?: Date
}): AvisoDaAgenda[] {
  const avisos: AvisoDaAgenda[] = []
  const bloqueio = bloqueioNaData(entrada.data, entrada.bloqueios)
  if (bloqueio) avisos.push({ code: "DIA_BLOQUEADO", mensagem: `Dia bloqueado: ${bloqueio.motivo}` })
  else if (!entrada.config.diasFuncionamento.includes(diaDaSemana(entrada.data))) {
    avisos.push({ code: "DIA_FECHADO", mensagem: "Este dia está fora dos dias de funcionamento." })
  }

  const unidadesNovas = entrada.itens.reduce((soma, item) => soma + item.quantidade, 0)
  const pedidosDepois = entrada.ocupacao.pedidos + 1
  const unidadesDepois = entrada.ocupacao.unidades + unidadesNovas
  if (entrada.config.capacidadePedidosDia !== null && pedidosDepois > entrada.config.capacidadePedidosDia) {
    avisos.push({
      code: "DIA_LOTADO",
      mensagem: `Dia lotado: ${entrada.ocupacao.pedidos} de ${entrada.config.capacidadePedidosDia} pedidos.`,
    })
  }
  if (entrada.config.capacidadeUnidadesDia !== null && unidadesDepois > entrada.config.capacidadeUnidadesDia) {
    avisos.push({
      code: "UNIDADES_LOTADAS",
      mensagem: `Unidades do dia acima do teto: ${unidadesDepois} de ${entrada.config.capacidadeUnidadesDia}.`,
    })
  }

  const reservado = new Map(entrada.ocupacao.produtos.map((produto) => [produto.produtoId, produto.quantidade]))
  for (const item of entrada.itens) {
    if (item.capacidadeDiaria === null) continue
    const depois = (reservado.get(item.produtoId) ?? 0) + item.quantidade
    if (depois > item.capacidadeDiaria) {
      avisos.push({
        code: "CAPACIDADE_PRODUTO",
        mensagem: `${item.nome} passa da capacidade diária: ${depois} de ${item.capacidadeDiaria}.`,
      })
    }
  }

  const prazo = prazoLimite(entrada.data, entrada.config, { corteEm: null })
  if ((entrada.agora ?? new Date()) > prazo) {
    avisos.push({ code: "PRAZO", mensagem: "O prazo desta data já passou." })
  }
  return avisos
}

export function motivoParaNaoGerar(
  data: ISODateString,
  ocupacao: OcupacaoDoDia,
  unidadesDoPedido: number,
  config: ConfigAgenda,
  bloqueios: BloqueioDaAgenda[],
): string | null {
  const bloqueio = bloqueioNaData(data, bloqueios)
  if (bloqueio) return `Dia bloqueado: ${bloqueio.motivo}.`
  if (!config.diasFuncionamento.includes(diaDaSemana(data))) return "Dia fechado: fora dos dias de funcionamento."
  if (config.capacidadePedidosDia !== null && ocupacao.pedidos + 1 > config.capacidadePedidosDia) {
    return `Capacidade de pedidos do dia esgotada (${config.capacidadePedidosDia}).`
  }
  if (config.capacidadeUnidadesDia !== null && ocupacao.unidades + unidadesDoPedido > config.capacidadeUnidadesDia) {
    return `Capacidade de unidades do dia esgotada (${config.capacidadeUnidadesDia}).`
  }
  return null
}

export function rotuloDaSituacao(situacao: SituacaoDoDia, motivoBloqueio?: string | null): string {
  if (situacao === "BLOQUEADO") return motivoBloqueio ? `Bloqueado: ${motivoBloqueio}` : "Bloqueado"
  if (situacao === "FECHADO") return "Fechado"
  if (situacao === "LOTADO") return "Lotado"
  if (situacao === "QUASE_CHEIO") return "Quase cheio"
  return "Livre"
}
