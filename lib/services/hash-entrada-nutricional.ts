import { createHash } from "node:crypto"

import type { ComponenteNutricional } from "@/lib/domain/nutricao"

const textoDecimal = (valor: { toString(): string } | null | undefined) => valor?.toString() ?? null

export function hashEntradaNutricional(entrada: {
  produtoId: string
  porcoes: { toString(): string } | null
  quantidadeFinal: { toString(): string } | null
  itens: Array<{
    id: string
    quantidade: { toString(): string }
    unidade: string
    componente: ComponenteNutricional
  }>
}) {
  const estavel = {
    produtoId: entrada.produtoId,
    porcoes: textoDecimal(entrada.porcoes),
    quantidadeFinal: textoDecimal(entrada.quantidadeFinal),
    itens: entrada.itens.map((item) => ({
      id: item.id,
      quantidade: textoDecimal(item.quantidade),
      unidade: item.unidade,
      fatorCorrecao: textoDecimal(item.componente.fatorCorrecao as { toString(): string }),
      fatorCoccao: textoDecimal(item.componente.fatorCoccao as { toString(): string }),
      baseNutricional: item.componente.baseNutricional,
      nutrientes: item.componente.nutrientes.map((nutriente) => ({
        chave: nutriente.chave,
        valor: textoDecimal(nutriente.valor as { toString(): string } | null),
        estado: nutriente.estado,
        unidade: nutriente.unidade,
      })),
    })),
  }
  return createHash("sha256").update(JSON.stringify(estavel)).digest("hex")
}
