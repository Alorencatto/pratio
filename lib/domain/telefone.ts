/**
 * Telefone brasileiro normalizado para E.164 (seção 21.8): "+5511999990001".
 * Aceita "(11) 99999-0001", "11 99999 0001", "+55 11 99999-0001", "011999990001" etc.
 * Celular: DDD + 9 + 8 dígitos (11 dígitos). Fixo: DDD + 8 dígitos (10 dígitos).
 */
export function normalizarTelefoneBR(texto: string): string | null {
  let digitos = texto.replace(/\D/g, "").replace(/^0(?=\d{10,11}$)/, "")
  digitos = digitos.replace(/^55(?=\d{10,11}$)/, "") // remove o DDI quando vier junto
  if (digitos.length !== 10 && digitos.length !== 11) return null
  const ddd = Number(digitos.slice(0, 2))
  if (ddd < 11 || ddd > 99) return null
  if (digitos.length === 11 && digitos[2] !== "9") return null
  return `+55${digitos}`
}

/**
 * Exibe um telefone E.164 no formato de leitura: "(11) 99999-0001" (celular) ou "(11) 3333-4444" (fixo).
 * Devolve "" quando não houver valor, para o campo de formulário.
 */
export function formatarTelefoneBR(e164: string | null | undefined): string {
  if (!e164) return ""
  const digitos = e164.replace(/\D/g, "").replace(/^55/, "")
  if (digitos.length !== 10 && digitos.length !== 11) return e164
  const ddd = digitos.slice(0, 2)
  const numero = digitos.slice(2)
  const corte = numero.length === 9 ? 5 : 4
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`
}
