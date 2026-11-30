import { corDeMarcaAceitavel, melhorTextoSobre, normalizarHex } from "@/lib/domain/cor"

const COR_PADRAO = "#16A34A"

/** Tokens de marca permitidos na vitrine e no shell, derivados de uma cor já validada. */
export function cssDaMarca(cor: string | null | undefined, seletor = ":root"): string {
  const normalizada = normalizarHex(cor ?? COR_PADRAO)
  const corNormalizada = normalizada && corDeMarcaAceitavel(normalizada) ? normalizada : COR_PADRAO
  const texto = melhorTextoSobre(corNormalizada).texto
  return [
    `${seletor} {`,
    `  --color-accent: ${corNormalizada};`,
    `  --color-on-accent: ${texto};`,
    `  --focus-outline-color: ${corNormalizada};`,
    "}",
  ].join("\n")
}
