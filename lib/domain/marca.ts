import { corComContraste, melhorTextoSobre, normalizarHex } from "@/lib/domain/cor"

/** Estilos da marca no shell autenticado. Sem marca, prevalece o tema Pratio. */
export function cssDaMarca(cor: string | null | undefined, seletor = ":root"): string {
  const normalizada = cor ? normalizarHex(cor) : null
  if (!normalizada) return ""

  const texto = melhorTextoSobre(normalizada).texto
  const textoNoClaro = corComContraste(normalizada, "#FFFDF9", 4.5, "#000000")
  const textoNoEscuro = corComContraste(normalizada, "#2A2218", 4.5, "#FFFFFF")

  return [
    `${seletor} {`,
    `  --primary: ${normalizada};`,
    `  --primary-foreground: ${texto};`,
    "  --color-accent: var(--primary);",
    "  --color-on-accent: var(--primary-foreground);",
    "  --color-accent-muted: color-mix(in oklch, var(--primary) 24%, transparent);",
    `  --color-text-accent: light-dark(${textoNoClaro}, ${textoNoEscuro});`,
    "  --color-icon-accent: var(--color-text-accent);",
    "}",
  ].join("\n")
}
