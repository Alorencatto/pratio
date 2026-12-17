import { ehDataValida, somarDias, type ISODateString } from "@/lib/domain/datas"

/** RF-211 / #160: fabricação e validade em destaque no PDF. */

export function formatarDataBr(iso: string): string {
  if (!ehDataValida(iso)) return iso
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

export type PrazoDaEtiqueta = {
  fabricacao: string | null
  validade: string | null
  codigoLote: string | null
  /** Texto do bloco abaixo do nome, ex.: "Fab: 10/12/2026 · Val: 13/12/2026 · Lote: OP-1". */
  destaque: string
}

export function montarPrazoDaEtiqueta(entrada: {
  dataFabricacao?: string | null
  validadeDias?: number | null
  validadeDoLote?: string | null
  codigoLote?: string | null
}): PrazoDaEtiqueta {
  const codigoLote = entrada.codigoLote?.trim() || null
  let fabricacao: string | null = null
  let validade: string | null = null
  const dataFabricacao = entrada.dataFabricacao && ehDataValida(entrada.dataFabricacao)
    ? entrada.dataFabricacao
    : null

  if (entrada.validadeDoLote && ehDataValida(entrada.validadeDoLote)) {
    // Lote do estoque: a etiqueta repete a validade e o código do lote e mostra a fabricação da produção.
    validade = formatarDataBr(entrada.validadeDoLote)
    if (dataFabricacao) fabricacao = formatarDataBr(dataFabricacao)
  } else if (
    dataFabricacao
    && entrada.validadeDias !== null && entrada.validadeDias !== undefined
    && entrada.validadeDias >= 0
  ) {
    fabricacao = formatarDataBr(dataFabricacao)
    validade = formatarDataBr(somarDias(dataFabricacao as ISODateString, entrada.validadeDias))
  }
  if (!fabricacao && dataFabricacao && codigoLote) fabricacao = formatarDataBr(dataFabricacao)

  const partes: string[] = []
  if (fabricacao) partes.push(`Fab: ${fabricacao}`)
  if (validade) partes.push(`Val: ${validade}`)
  if (codigoLote) partes.push(`Lote: ${codigoLote}`)
  return { fabricacao, validade, codigoLote, destaque: partes.join(" · ") }
}

/** Limite: até 365 dias no passado e 7 no futuro (fuso do negócio, ISO calendário). */
export function validarDataFabricacao(
  iso: string | null | undefined,
  hoje: ISODateString,
): { ok: true; data: ISODateString } | { ok: false; mensagem: string } {
  if (!iso || !iso.trim()) {
    return { ok: false, mensagem: "Informe a data de fabricação." }
  }
  if (!ehDataValida(iso)) {
    return { ok: false, mensagem: "Use uma data válida no formato dia/mês/ano." }
  }
  const data = iso as ISODateString
  const min = somarDias(hoje, -365)
  const max = somarDias(hoje, 7)
  if (data < min) {
    return { ok: false, mensagem: "A fabricação não pode ser de mais de um ano atrás." }
  }
  if (data > max) {
    return { ok: false, mensagem: "A fabricação não pode ser de mais de 7 dias no futuro." }
  }
  return { ok: true, data }
}
