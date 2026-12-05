import type { StatusEntrega, StatusPedido } from "@/lib/generated/prisma/enums"

import type { EnderecoFormatavel } from "./cliente"

export const ROTULO_SEM_JANELA = "Sem janela definida"
export const ROTULO_SEM_BAIRRO = "Bairro não informado"

/**
 * Status exibido na agenda: pedido terminal manda (ENTREGUE).
 * CANCELADO não entra na agenda (filtro na query). Demais status usam o
 * registro de Entrega quando existir; SAIU_PARA_ENTREGA vira EM_ROTA.
 */
export function statusEntregaDerivado(
  statusPedido: StatusPedido,
  statusRegistrado: StatusEntrega | null | undefined,
): StatusEntrega {
  if (statusPedido === "ENTREGUE") return "ENTREGUE"
  if (statusPedido === "SAIU_PARA_ENTREGA") {
    return statusRegistrado === "FALHOU" ? "FALHOU" : "EM_ROTA"
  }
  if (statusRegistrado) return statusRegistrado
  return "AGUARDANDO"
}

export interface ItemEntregaAgenda {
  pedidoId: string
  entregaId: string | null
  numero: number
  statusPedido: StatusPedido
  statusEntrega: StatusEntrega
  janelaInicio: string | null
  janelaFim: string | null
  cliente: { id: string; nome: string; telefone: string }
  endereco: EnderecoFormatavel | null
  enderecoResumo: string
  linkMapa: string | null
  taxaEntregaCentavos: number
  totalCentavos: number
  observacaoEntrega: string | null
  observacaoPedido: string | null
  itensResumo: string
}

export interface GrupoBairroEntregas {
  bairro: string
  itens: ItemEntregaAgenda[]
}

export interface GrupoJanelaEntregas {
  chave: string
  rotulo: string
  total: number
  bairros: GrupoBairroEntregas[]
}

export interface ResumoEntregasDoDia {
  total: number
  aguardando: number
  emRota: number
  entregues: number
  falhas: number
}

export function formatarJanelaEntrega(inicio: string | null, fim: string | null): string {
  if (inicio && fim) return `${inicio} às ${fim}`
  if (inicio) return `A partir de ${inicio}`
  if (fim) return `Até ${fim}`
  return ROTULO_SEM_JANELA
}

function chaveOrdenacaoJanela(inicio: string | null, fim: string | null): string {
  if (!inicio && !fim) return "99:99|99:99"
  return `${inicio ?? "98:99"}|${fim ?? "98:99"}`
}

function compararTextoPtBr(a: string, b: string): number {
  return a.localeCompare(b, "pt-BR", { sensitivity: "base" })
}

/**
 * Agrupa entregas do dia por janela de horário e depois por bairro (RF-603).
 * Dentro de cada bairro ordena por logradouro, número e número do pedido.
 */
export function agruparEntregasDoDia(itens: ItemEntregaAgenda[]): {
  grupos: GrupoJanelaEntregas[]
  resumo: ResumoEntregasDoDia
} {
  const resumo: ResumoEntregasDoDia = {
    total: itens.length,
    aguardando: 0,
    emRota: 0,
    entregues: 0,
    falhas: 0,
  }

  const porJanela = new Map<
    string,
    { ordem: string; rotulo: string; porBairro: Map<string, ItemEntregaAgenda[]> }
  >()

  for (const item of itens) {
    if (item.statusEntrega === "ENTREGUE") resumo.entregues += 1
    else if (item.statusEntrega === "EM_ROTA") resumo.emRota += 1
    else if (item.statusEntrega === "FALHOU") resumo.falhas += 1
    else resumo.aguardando += 1

    const rotuloJanela = formatarJanelaEntrega(item.janelaInicio, item.janelaFim)
    const ordemJanela = chaveOrdenacaoJanela(item.janelaInicio, item.janelaFim)
    const bairro = item.endereco?.bairro?.trim() || ROTULO_SEM_BAIRRO

    let grupoJanela = porJanela.get(rotuloJanela)
    if (!grupoJanela) {
      grupoJanela = { ordem: ordemJanela, rotulo: rotuloJanela, porBairro: new Map() }
      porJanela.set(rotuloJanela, grupoJanela)
    }
    const listaBairro = grupoJanela.porBairro.get(bairro) ?? []
    listaBairro.push(item)
    grupoJanela.porBairro.set(bairro, listaBairro)
  }

  const grupos: GrupoJanelaEntregas[] = [...porJanela.values()]
    .sort((a, b) => a.ordem.localeCompare(b.ordem) || compararTextoPtBr(a.rotulo, b.rotulo))
    .map((janela) => {
      const bairros: GrupoBairroEntregas[] = [...janela.porBairro.entries()]
        .sort(([a], [b]) => {
          if (a === ROTULO_SEM_BAIRRO) return 1
          if (b === ROTULO_SEM_BAIRRO) return -1
          return compararTextoPtBr(a, b)
        })
        .map(([bairro, lista]) => ({
          bairro,
          itens: [...lista].sort((a, b) => {
            const logA = a.endereco?.logradouro ?? ""
            const logB = b.endereco?.logradouro ?? ""
            const cmpLog = compararTextoPtBr(logA, logB)
            if (cmpLog !== 0) return cmpLog
            const numA = a.endereco?.numero ?? ""
            const numB = b.endereco?.numero ?? ""
            const cmpNum = compararTextoPtBr(numA, numB)
            if (cmpNum !== 0) return cmpNum
            return a.numero - b.numero
          }),
        }))
      const total = bairros.reduce((soma, b) => soma + b.itens.length, 0)
      return { chave: janela.ordem, rotulo: janela.rotulo, total, bairros }
    })

  return { grupos, resumo }
}
