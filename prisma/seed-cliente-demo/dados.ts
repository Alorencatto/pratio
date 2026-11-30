import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "../../lib/domain/datas"

export const EMAIL_TITULAR = "lorencattoaugusto@gmail.com"
export const MARCA = "[DEMO PRATIO]"
export const FORNECEDOR = `${MARCA} Distribuidora`
export const CATEGORIA_INSUMO = `${MARCA} Ingredientes`
export const CATEGORIA_EMBALAGEM = `${MARCA} Embalagens`
export const CATEGORIA_PRODUTO = `${MARCA} Doces`
export const TITULO_CARDAPIO = `${MARCA} Cardápio de demonstração`

export const nomes = {
  farinha: `${MARCA} Farinha de trigo`,
  acucar: `${MARCA} Açúcar`,
  chocolate: `${MARCA} Chocolate em pó`,
  manteiga: `${MARCA} Manteiga`,
  ovo: `${MARCA} Ovos`,
  caixa: `${MARCA} Caixa para doces`,
  brownie: `${MARCA} Massa de brownie`,
  ganache: `${MARCA} Ganache`,
  brownieIndividual: `${MARCA} Brownie individual`,
  brownieFamilia: `${MARCA} Brownie para compartilhar`,
  caixaBrownies: `${MARCA} Caixa com 4 brownies`,
  cliente: `${MARCA} Cliente de demonstração`,
}

export type AtorDemo = { userId: string; papel: "DONO" }
export type UnidadeBaseDemo = "G" | "UN"
export type InsumoDemo = {
  nome: string
  unidadeBase: UnidadeBaseDemo
  embalagemQtde: number
  embalagemPrecoCentavos: number
  categoriaId: string
}

export function adicionarDias(data: string, dias: number): string {
  const resultado = paraDataDoBanco(data as ISODateString)
  resultado.setUTCDate(resultado.getUTCDate() + dias)
  return daDataDoBanco(resultado)
}
