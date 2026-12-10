/** NFC-e SP (portal SEFAZ): validação de URL, limpeza de HTML e extração determinística. */

const HOST_NFCE_SP = /(^|\.)nfce\.fazenda\.sp\.gov\.br$/i

export type ItemNfceSp = {
  item: number
  codigo: string
  descricao: string
  qtd: number
  un: string
  vl_unit: number
  vl_total: number
}

export type NfceSpExtraida = {
  chave_acesso: string
  emitente: { razao_social: string; cnpj: string; endereco: string }
  numero: string
  serie: string
  emissao: string
  itens: ItemNfceSp[]
  total_itens: number
  valor_total: number
  desconto: number
  valor_pago: number
  forma_pagamento: string
  validacoes: { qtd_itens_ok: boolean; soma_ok: boolean; dv_chave_ok: boolean }
}

export function normalizarUrlNfceSp(urlBruta: string): string | null {
  const bruto = String(urlBruta || "").trim()
  if (!bruto) return null
  let parsed: URL
  try {
    parsed = new URL(bruto)
  } catch {
    return null
  }
  if (parsed.protocol !== "https:") return null
  if (!HOST_NFCE_SP.test(parsed.hostname)) return null

  const p = parsed.searchParams.get("p")
  if (p) {
    // Garante encoding de `|` e demais caracteres do parâmetro do QR.
    parsed.searchParams.set("p", p)
  }
  return parsed.toString()
}

export function htmlNfceParaTexto(html: string): string {
  let t = String(html || "")
  t = t.replace(/<script[\s\S]*?<\/script>/gi, " ")
  t = t.replace(/<style[\s\S]*?<\/style>/gi, " ")
  t = t.replace(/<(br|li|\/tr|\/p|\/div|\/h\d)\b[^>]*>/gi, "\n")
  t = t.replace(/<[^>]+>/g, " ")
  t = t.replace(/\u00a0/g, " ")
  t = t.replace(/[ \t]+/g, " ")
  t = t.replace(/\n+/g, "\n")
  return t.trim()
}

function dinheiroBrParaNumero(valor: string): number {
  const limpo = valor.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "")
  const n = Number(limpo)
  return Number.isFinite(n) ? n : NaN
}

function qtdBrParaNumero(valor: string): number {
  const limpo = valor.replace(/\./g, "").replace(",", ".")
  const n = Number(limpo)
  return Number.isFinite(n) ? n : NaN
}

/** Dígito verificador da chave NFC-e (módulo 11, pesos 2–9 da direita para a esquerda). */
export function digitoVerificadorChaveNfce(chave43: string): number {
  const base = chave43.replace(/\D/g, "").slice(0, 43)
  if (base.length !== 43) return -1
  let soma = 0
  let peso = 2
  for (let i = base.length - 1; i >= 0; i -= 1) {
    soma += Number(base[i]) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  const resto = soma % 11
  return resto === 0 || resto === 1 ? 0 : 11 - resto
}

export function validarChaveNfce(chave: string): { ok: boolean; chave: string } {
  const digits = chave.replace(/\D/g, "")
  if (digits.length !== 44) return { ok: false, chave: digits }
  const dv = digitoVerificadorChaveNfce(digits.slice(0, 43))
  return { ok: dv === Number(digits[43]), chave: digits }
}

/**
 * Extrai NFC-e do texto já limpo da página ConsultaQRCode da SEFAZ-SP.
 * Heurística alinhada ao HTML público resumido (não DANFE completo).
 */
export function extrairNfceSpDoTexto(textoBruto: string): NfceSpExtraida | null {
  const texto = String(textoBruto || "").replace(/\s+/g, " ").trim()
  if (!texto || !/DOCUMENTO AUXILIAR DA NOTA FISCAL/i.test(texto)) return null

  const chaveMatch = texto.match(/Chave de acesso:\s*((?:\d{4}\s*){11})/i)
  const chaveValidacao = validarChaveNfce(chaveMatch?.[1] ?? "")
  const chave_acesso = chaveValidacao.chave

  const razao =
    texto.match(/DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETR[ÔO]NICA\s+(.+?)\s+CNPJ:/i)?.[1]?.trim() ??
    ""
  const cnpj = texto.match(/CNPJ:\s*([\d./-]+)/i)?.[1]?.trim() ?? ""
  const enderecoMatch = texto.match(
    /CNPJ:\s*[\d./-]+\s+(.+?)\s+(?:[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9].{3,}?\(Código:|Qtd\.\s*total de itens)/i,
  )
  let endereco = (enderecoMatch?.[1] ?? "").trim()
  // Corta no primeiro item se a regex engoliu demais
  const corteItem = endereco.search(/\s[A-ZÁÉÍÓÚÃÕ][A-ZÁÉÍÓÚÃÕa-záéíóúãõç0-9 .%-]{2,}\s*\(Código:/)
  if (corteItem > 0) endereco = endereco.slice(0, corteItem).trim()

  const numero = texto.match(/N[uú]mero:\s*(\d+)/i)?.[1] ?? ""
  const serie = texto.match(/S[eé]rie:\s*(\d+)/i)?.[1] ?? ""
  const emissaoBr = texto.match(/Emiss[aã]o:\s*(\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2})/i)?.[1] ?? ""
  let emissao = ""
  if (emissaoBr) {
    const [d, m, yH] = emissaoBr.split("/")
    const [y, h] = yH.split(/\s+/)
    emissao = `${y}-${m}-${d}T${h}`
  }

  const itens: ItemNfceSp[] = []
  const itemRe =
    /([A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9][A-ZÁÉÍÓÚÂÊÔÃÕÇa-záéíóúâêôãõç0-9 ./%+-]*?)\s*\(Código:\s*(\d+)\s*\)\s*Qtde\.:\s*([\d.,]+)\s*UN:\s*([A-Za-z]+)\s*Vl\.\s*Unit\.:\s*([\d.,]+)\s*Vl\.\s*Total\s*([\d.,]+)/gi
  let m: RegExpExecArray | null
  while ((m = itemRe.exec(texto)) !== null) {
    const qtd = qtdBrParaNumero(m[3])
    const vl_unit = dinheiroBrParaNumero(m[5])
    const vl_total = dinheiroBrParaNumero(m[6])
    if (!Number.isFinite(qtd) || !Number.isFinite(vl_total)) continue
    itens.push({
      item: itens.length + 1,
      codigo: m[2],
      descricao: m[1].trim().replace(/\s+/g, " "),
      qtd,
      un: m[4].toUpperCase(),
      vl_unit: Number.isFinite(vl_unit) ? vl_unit : 0,
      vl_total,
    })
  }

  const totalItensPortal = Number(texto.match(/Qtd\.\s*total de itens:\s*(\d+)/i)?.[1] ?? NaN)
  const valor_total = dinheiroBrParaNumero(texto.match(/Valor a pagar R\$:\s*([\d.,]+)/i)?.[1] ?? "")
  const valor_pago = dinheiroBrParaNumero(
    texto.match(/Cart[aã]o de Cr[eé]dito\s*([\d.,]+)/i)?.[1] ??
      texto.match(/Valor pago R\$:\s*([\d.,]+)/i)?.[1] ??
      "",
  )
  const forma =
    texto.match(/Forma de pagamento:\s*Valor pago R\$:\s*([A-Za-zÁÉÍÓÚáéíóúÃÕãõçÇ ]+)/i)?.[1]?.trim() ||
    (texto.includes("Cartão de Crédito") || texto.includes("Cartao de Credito")
      ? "Cartão de Crédito"
      : "")

  if (!itens.length || !Number.isFinite(valor_total)) return null

  const soma = itens.reduce((acc, it) => acc + it.vl_total, 0)
  const soma_ok = Math.round(soma * 100) === Math.round(valor_total * 100)
  const qtd_itens_ok =
    Number.isFinite(totalItensPortal) ? totalItensPortal === itens.length : true

  return {
    chave_acesso,
    emitente: { razao_social: razao, cnpj, endereco },
    numero,
    serie,
    emissao,
    itens,
    total_itens: itens.length,
    valor_total,
    desconto: 0,
    valor_pago: Number.isFinite(valor_pago) ? valor_pago : valor_total,
    forma_pagamento: forma,
    validacoes: {
      qtd_itens_ok,
      soma_ok,
      dv_chave_ok: chaveValidacao.ok,
    },
  }
}
