import { corComContraste, corDeMarcaAceitavel, melhorTextoSobre, normalizarHex } from "@/lib/domain/cor"

const COR_PADRAO = "#16A34A"

/** Tokens de marca permitidos na vitrine e no shell, derivados de uma cor já validada. */
export function cssDaMarca(cor: string | null | undefined, seletor = ":root"): string {
  const normalizada = normalizarHex(cor ?? COR_PADRAO)
  const corNormalizada = normalizada && corDeMarcaAceitavel(normalizada) ? normalizada : COR_PADRAO
  const texto = melhorTextoSobre(corNormalizada).texto
  const textoNoClaro = corComContraste(corNormalizada, "#FFFFFF", 4.5, "#000000")
  const textoNoEscuro = corComContraste(corNormalizada, "#171D19", 4.5, "#FFFFFF")
  const focoNoClaro = corComContraste(corNormalizada, "#FFFFFF", 3, "#000000")
  const focoNoEscuro = corComContraste(corNormalizada, "#171D19", 3, "#FFFFFF")
  return [
    `${seletor} {`,
    `  --color-background-body: light-dark(color-mix(in srgb, ${corNormalizada} 7%, #FFFFFF), color-mix(in srgb, ${corNormalizada} 14%, #111111));`,
    `  --color-background-surface: light-dark(color-mix(in srgb, ${corNormalizada} 3%, #FFFFFF), color-mix(in srgb, ${corNormalizada} 12%, #111111));`,
    `  --color-background-card: light-dark(color-mix(in srgb, ${corNormalizada} 3%, #FFFFFF), color-mix(in srgb, ${corNormalizada} 12%, #111111));`,
    `  --color-background-popover: light-dark(#FFFFFF, color-mix(in srgb, ${corNormalizada} 16%, #111111));`,
    `  --color-background-muted: light-dark(color-mix(in srgb, ${corNormalizada} 7%, #F1F4F7), color-mix(in srgb, ${corNormalizada} 14%, #171717));`,
    `  --color-border: light-dark(color-mix(in srgb, ${corNormalizada} 22%, transparent), color-mix(in srgb, ${corNormalizada} 28%, transparent));`,
    `  --color-border-emphasized: light-dark(color-mix(in srgb, ${corNormalizada} 42%, #FFFFFF), color-mix(in srgb, ${corNormalizada} 42%, #111111));`,
    `  --color-neutral: color-mix(in srgb, ${corNormalizada} 28%, transparent);`,
    `  --color-accent: light-dark(${corNormalizada}, ${corNormalizada});`,
    `  --color-on-accent: light-dark(${texto}, ${texto});`,
    `  --color-accent-muted: color-mix(in srgb, ${corNormalizada} 24%, transparent);`,
    `  --color-text-accent: light-dark(${textoNoClaro}, ${textoNoEscuro});`,
    `  --color-icon-accent: light-dark(${textoNoClaro}, ${textoNoEscuro});`,
    `  --focus-outline-color: light-dark(${focoNoClaro}, ${focoNoEscuro});`,
    "}",
  ].join("\n")
}
