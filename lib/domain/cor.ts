/**
 * Cor de marca do tenant (seção 21.7).
 *
 * Dois critérios, porque cada um cobre um risco:
 * - Texto sobre o destaque (botões): o Astryx escolhe preto ou branco, o que contrastar mais. Esse par
 *   sempre atinge 4,5:1 (WCAG AA), então não é o critério que reprova cores.
 * - Destaque sobre o fundo claro da vitrine (links, preços, bordas ativas): precisa de 3:1 contra o
 *   branco (WCAG 1.4.11, componentes de interface). Cores muito claras ficam invisíveis nesse uso.
 */
export const CONTRASTE_MINIMO_TEXTO_WCAG_AA = 4.5
export const CONTRASTE_MINIMO_DESTAQUE_SOBRE_BRANCO = 3

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** "#16a34a", "16A34A" ou "#1a3" → "#16A34A" (maiúsculas). Devolve null se não for uma cor hex. */
export function normalizarHex(texto: string): string | null {
  const limpo = texto.trim()
  const casa = HEX.exec(limpo)
  if (!casa) return null
  const digitos = casa[1].length === 3 ? [...casa[1]].map((c) => c + c).join("") : casa[1]
  return `#${digitos.toUpperCase()}`
}

function canalParaLinear(valor: number): number {
  const c = valor / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Luminância relativa (WCAG 2.x). */
export function luminancia(hex: string): number {
  const normalizada = normalizarHex(hex)
  if (!normalizada) throw new Error(`Cor inválida: ${hex}`)
  const r = Number.parseInt(normalizada.slice(1, 3), 16)
  const g = Number.parseInt(normalizada.slice(3, 5), 16)
  const b = Number.parseInt(normalizada.slice(5, 7), 16)
  return 0.2126 * canalParaLinear(r) + 0.7152 * canalParaLinear(g) + 0.0722 * canalParaLinear(b)
}

/** Razão de contraste entre duas cores (1 a 21). */
export function razaoDeContraste(a: string, b: string): number {
  const la = luminancia(a)
  const lb = luminancia(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Texto (preto ou branco) que melhor contrasta com o fundo dado, e a razão alcançada. */
export function melhorTextoSobre(fundo: string): { texto: "#000000" | "#FFFFFF"; contraste: number } {
  const comPreto = razaoDeContraste(fundo, "#000000")
  const comBranco = razaoDeContraste(fundo, "#FFFFFF")
  return comPreto >= comBranco ? { texto: "#000000", contraste: comPreto } : { texto: "#FFFFFF", contraste: comBranco }
}

/** A marca pode ser usada pela vitrine: texto legível sobre ela e visível sobre o fundo branco. */
export function corDeMarcaAceitavel(hex: string): boolean {
  return (
    melhorTextoSobre(hex).contraste >= CONTRASTE_MINIMO_TEXTO_WCAG_AA &&
    razaoDeContraste(hex, "#FFFFFF") >= CONTRASTE_MINIMO_DESTAQUE_SOBRE_BRANCO
  )
}
