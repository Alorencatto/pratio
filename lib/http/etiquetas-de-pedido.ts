import { z } from "zod"

export const esquemaFormatoEtiquetaPedido = z.enum(["termica", "a4"], {
  error: "Escolha o formato térmica ou A4.",
}).default("termica")

export function respostaPdfDeEtiquetas(pdf: ArrayBuffer, nome: string) {
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nome}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  })
}
