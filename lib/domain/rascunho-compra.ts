import type { ConfiancaCorrespondencia, OrigemCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"
import type { UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import type { ISODateString } from "@/lib/domain/datas"

export type StatusItemRascunho = "PENDENTE" | "REGISTRADO" | "IGNORADO"

export type SugestaoItemRascunho = {
  insumoId: string
  nome: string
  confianca: ConfiancaCorrespondencia
  origem: OrigemCorrespondencia
}

export type ItemRascunhoCompra = {
  chave: string
  descricao: string
  quantidade: number | null
  unidade: UnidadeDeEntrada | null
  precoTotalCentavos: number | null
  embalagemQuantidade: number | null
  embalagemUnidade: UnidadeDeEntrada | null
  status: StatusItemRascunho
  sugestao: SugestaoItemRascunho | null
}

export type ResumoRascunhoCompra = {
  id: string
  origem: "PAINEL" | "ASSISTENTE"
  status: "ABERTO" | "PARCIAL" | "CONCLUIDO" | "EXPIRADO"
  estabelecimento: string | null
  dataNota: ISODateString | null
  fornecedorId: string | null
  compraId: string | null
  expiraEm: string
  itens: ItemRascunhoCompra[]
  casados: ItemRascunhoCompra[]
  pendentes: ItemRascunhoCompra[]
  totalCentavos: number
}

export function separarItensDoRascunho(itens: ItemRascunhoCompra[]) {
  const abertos = itens.filter((item) => item.status === "PENDENTE")
  const casados = abertos.filter((item) => item.sugestao?.confianca === "ALTA")
  const pendentes = abertos.filter((item) => item.sugestao?.confianca !== "ALTA")
  const totalCentavos = abertos.reduce((soma, item) => soma + (item.precoTotalCentavos ?? 0), 0)
  return { casados, pendentes, totalCentavos, abertos }
}

export function statusAposRegistro(itens: ItemRascunhoCompra[]): "ABERTO" | "PARCIAL" | "CONCLUIDO" {
  const pendentes = itens.filter((item) => item.status === "PENDENTE")
  const registrados = itens.filter((item) => item.status === "REGISTRADO")
  if (pendentes.length === 0 && registrados.length > 0) return "CONCLUIDO"
  if (registrados.length > 0) return "PARCIAL"
  return "ABERTO"
}
