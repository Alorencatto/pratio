import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { listarDatasDoPeriodo } from "@/lib/domain/producao-quadro"

/** Maior período (inclusive) para gerar ordens diárias de uma vez (RF-510). */
export const PERIODO_MAXIMO_ORDENS_EM_LOTE = 7

export type ResultadoDoDiaNoLote =
  | { data: ISODateString; status: "criada" | "ja_existia" | "sem_producao" }
  | { data: ISODateString; status: "falha"; mensagem: string }

export type ResumoDasOrdensDoPeriodo = {
  criadas: number
  jaExistiam: number
  semProducao: number
  falhas: { data: ISODateString; mensagem: string }[]
  texto: string
}

function diasDoPeriodo(de: string, ate: string): number {
  return listarDatasDoPeriodo(de as ISODateString, ate as ISODateString).length
}

/** Valida datas e o teto de 7 dias do lote (RF-510). */
export function validarPeriodoParaOrdensEmLote({ de, ate }: { de: string; ate: string }): void {
  if (!ehDataValida(de) || !ehDataValida(ate)) {
    throw new Error("Informe datas válidas no formato AAAA-MM-DD.")
  }
  if (de > ate) {
    throw new Error("A data inicial não pode ser posterior à data final.")
  }
  if (diasDoPeriodo(de, ate) > PERIODO_MAXIMO_ORDENS_EM_LOTE) {
    throw new Error(
      `O período para gerar ordens de uma vez não pode passar de ${PERIODO_MAXIMO_ORDENS_EM_LOTE} dias.`,
    )
  }
}

function parteContagem(quantidade: number, singular: string, plural: string): string | null {
  if (quantidade <= 0) return null
  return `${quantidade} ${quantidade === 1 ? singular : plural}`
}

/** Resume o resultado do lote em contagens e texto para a UI (RF-510). */
export function montarResumoDasOrdensDoPeriodo(dias: readonly ResultadoDoDiaNoLote[]): ResumoDasOrdensDoPeriodo {
  let criadas = 0
  let jaExistiam = 0
  let semProducao = 0
  const falhas: { data: ISODateString; mensagem: string }[] = []

  for (const dia of dias) {
    if (dia.status === "criada") criadas += 1
    else if (dia.status === "ja_existia") jaExistiam += 1
    else if (dia.status === "sem_producao") semProducao += 1
    else if (dia.status === "falha") falhas.push({ data: dia.data, mensagem: dia.mensagem })
  }

  const partes = [
    parteContagem(criadas, "ordem criada", "ordens criadas"),
    parteContagem(jaExistiam, "já existia", "já existiam"),
    parteContagem(semProducao, "dia sem produção", "dias sem produção"),
  ].filter((parte): parte is string => parte !== null)

  let texto = partes.length > 0 ? `${partes.join(", ")}.` : "Nenhuma ordem gerada."
  if (falhas.length > 0) {
    const detalhes = falhas.map((f) => `${f.data}: ${f.mensagem}`).join("; ")
    texto = partes.length > 0
      ? `${partes.join(", ")}. Falhou em ${detalhes}.`
      : `Falhou em ${detalhes}.`
  }

  return { criadas, jaExistiam, semProducao, falhas, texto }
}
