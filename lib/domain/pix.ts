import { normalizarTelefoneBR } from "./telefone"

/**
 * Pix estático (RF-311, ADR 0018): BR Code "copia e cola" e QR a partir da chave do negócio.
 * Funções puras, sem banco. Fonte: Manual de Padrões para Iniciação do Pix (BCB), seção 2.6, e Manual do BR Code.
 * Gerar o código nunca confirma pagamento: a conciliação continua manual (RF-305).
 */

export type TipoChavePix = "CPF" | "CNPJ" | "EMAIL" | "TELEFONE" | "ALEATORIA"
export interface ChavePixNormalizada {
  tipo: TipoChavePix
  valor: string
}

const LIMITE_CHAVE = 77 // 99 do template 26 menos GUI e identificadores (seção 2.6.1)
const LIMITE_NOME = 25
const LIMITE_CIDADE = 15
const LIMITE_TXID = 25
const LIMITE_VALOR = 13 // tamanho máximo do campo 54 (EMV)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MASCARA_CPF = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/
const MASCARA_CNPJ = /^[0-9A-Za-z]{2}\.[0-9A-Za-z]{3}\.[0-9A-Za-z]{3}\/[0-9A-Za-z]{4}-\d{2}$/
const CNPJ_SEM_MASCARA = /^[0-9A-Z]{12}\d{2}$/
const EMAIL = /^[\x21-\x7E]+@[\x21-\x7E]+\.[\x21-\x7E]+$/
const TXID = /^[A-Za-z0-9]{1,25}$/

function todosIguais(texto: string) {
  return texto.split("").every((c) => c === texto[0])
}

function cpfValido(digitos: string): boolean {
  if (!/^\d{11}$/.test(digitos) || todosIguais(digitos)) return false
  const calcular = (tamanho: number) => {
    let soma = 0
    for (let i = 0; i < tamanho; i += 1) soma += Number(digitos[i]) * (tamanho + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return calcular(9) === Number(digitos[9]) && calcular(10) === Number(digitos[10])
}

/** CNPJ numérico ou alfanumérico (Receita, a partir de 07/2026): valor de cada caractere = código ASCII − 48. */
function cnpjValido(texto: string): boolean {
  if (!CNPJ_SEM_MASCARA.test(texto) || todosIguais(texto)) return false
  const valores = texto.split("").map((c) => c.charCodeAt(0) - 48)
  const digito = (tamanho: number, pesos: number[]) => {
    let soma = 0
    for (let i = 0; i < tamanho; i += 1) soma += valores[i]! * pesos[i]!
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }
  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  return digito(12, pesos1) === valores[12] && digito(13, pesos2) === valores[13]
}

/**
 * Reconhece o tipo da chave e devolve a forma que vai no BR Code: CPF/CNPJ só com caracteres, telefone em
 * E.164, e-mail e chave aleatória em minúsculas. Devolve `null` quando o texto não é uma chave Pix válida.
 */
export function normalizarChavePix(texto: string): ChavePixNormalizada | null {
  const t = texto.trim()
  if (!t) return null

  if (t.includes("@")) {
    return t.length <= LIMITE_CHAVE && EMAIL.test(t) ? { tipo: "EMAIL", valor: t.toLowerCase() } : null
  }
  if (UUID.test(t)) return { tipo: "ALEATORIA", valor: t.toLowerCase() }
  if (t.startsWith("+")) {
    const telefone = normalizarTelefoneBR(t)
    return telefone ? { tipo: "TELEFONE", valor: telefone } : null
  }

  // Com máscara de CPF/CNPJ o texto só pode ser um documento: um erro de digitação não vira telefone.
  if (MASCARA_CPF.test(t)) {
    const digitos = t.replace(/\D/g, "")
    return cpfValido(digitos) ? { tipo: "CPF", valor: digitos } : null
  }
  const semSeparadores = t.replace(/[.\-/\s]/g, "").toUpperCase()
  if (MASCARA_CNPJ.test(t) || CNPJ_SEM_MASCARA.test(semSeparadores)) {
    return cnpjValido(semSeparadores) ? { tipo: "CNPJ", valor: semSeparadores } : null
  }
  if (cpfValido(semSeparadores)) return { tipo: "CPF", valor: semSeparadores }

  const telefone = normalizarTelefoneBR(t)
  return telefone ? { tipo: "TELEFONE", valor: telefone } : null
}

/** CRC-16/CCITT-FALSE (polinômio 0x1021, inicial 0xFFFF), em 4 caracteres hexadecimais maiúsculos. */
export function crc16Pix(texto: string): string {
  let crc = 0xffff
  for (let i = 0; i < texto.length; i += 1) {
    crc ^= (texto.charCodeAt(i) & 0xff) << 8
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0")
}

/** Nome e cidade do recebedor: ASCII sem acentos nem símbolos, espaços colapsados e limite do padrão. */
export function sanitizarTextoPix(texto: string, limite: number): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limite)
    .trimEnd()
}

/** Identificador da transação (62-05) estável por pedido: número sequencial do negócio, sem o token público. */
export function txidDoPedido(numero: number): string {
  return `PED${String(numero).padStart(6, "0")}`
}

function campo(id: string, valor: string): string {
  if (valor.length > 99) throw new Error("Um dos campos do Pix excede o tamanho permitido.")
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`
}

function formatarValor(centavos: number): string {
  const reais = `${Math.floor(centavos / 100)}.${String(centavos % 100).padStart(2, "0")}`
  if (reais.length > LIMITE_VALOR) throw new Error("O valor do Pix é grande demais para o código.")
  return reais
}

export interface DadosPixEstatico {
  /** Chave Pix em qualquer formato aceito por `normalizarChavePix`. */
  chave: string
  nomeRecebedor: string
  cidadeRecebedor: string
  /** Valor em centavos inteiros. Vazio ou zero: o pagador digita o valor. */
  valorCentavos?: number | null
  /** 1 a 25 letras e números. Sem informar, usa `***` (sem identificador). */
  txid?: string | null
}

/** Gera o BR Code estático (campos 00, 26, 52, 53, 54, 58, 59, 60, 62 e 63). Lança erro em português se algo for inválido. */
export function gerarPayloadPix(dados: DadosPixEstatico): string {
  const chave = normalizarChavePix(dados.chave)
  if (!chave) {
    throw new Error("Informe uma chave Pix válida: CPF, CNPJ, e-mail, telefone com DDD ou chave aleatória.")
  }
  const nome = sanitizarTextoPix(dados.nomeRecebedor, LIMITE_NOME)
  if (!nome) throw new Error("Informe o nome do recebedor do Pix, usando letras e números.")
  const cidade = sanitizarTextoPix(dados.cidadeRecebedor, LIMITE_CIDADE)
  if (!cidade) throw new Error("Informe a cidade do recebedor do Pix, usando letras e números.")

  const txid = dados.txid ?? "***"
  if (txid !== "***" && !TXID.test(txid)) {
    throw new Error(`O identificador da transação deve ter de 1 a ${LIMITE_TXID} letras e números.`)
  }

  const valor = dados.valorCentavos ?? 0
  if (!Number.isInteger(valor) || valor < 0) {
    throw new Error("O valor do Pix deve ser um número inteiro de centavos, sem negativos.")
  }

  const corpo =
    campo("00", "01") +
    campo("26", campo("00", "br.gov.bcb.pix") + campo("01", chave.valor)) +
    campo("52", "0000") +
    campo("53", "986") +
    (valor > 0 ? campo("54", formatarValor(valor)) : "") +
    campo("58", "BR") +
    campo("59", nome) +
    campo("60", cidade) +
    campo("62", campo("05", txid)) +
    "6304"
  return corpo + crc16Pix(corpo)
}

export interface EntradaPixDoPedido {
  chavePix: string | null | undefined
  nomeRecebedor: string | null | undefined
  cidadeRecebedor: string | null | undefined
  /** Saldo a receber: total menos pagamentos confirmados, em centavos. */
  saldoCentavos: number
  numeroPedido: number
}

/**
 * Código "copia e cola" do saldo do pedido, ou `null` quando não há o que cobrar ou a configuração do
 * negócio está incompleta ou inválida (negócios que só informaram a chave continuam mostrando a chave em texto).
 */
export function montarPixDoPedido(entrada: EntradaPixDoPedido): string | null {
  const { chavePix, nomeRecebedor, cidadeRecebedor, saldoCentavos, numeroPedido } = entrada
  if (!chavePix || !nomeRecebedor || !cidadeRecebedor || saldoCentavos <= 0) return null
  try {
    return gerarPayloadPix({
      chave: chavePix,
      nomeRecebedor,
      cidadeRecebedor,
      valorCentavos: saldoCentavos,
      txid: txidDoPedido(numeroPedido),
    })
  } catch {
    return null
  }
}
