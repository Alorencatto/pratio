"use client"

import { Button } from "@astryxdesign/core/Button"
import { useToast } from "@astryxdesign/core/Toast"

/** RF-311: copia o código Pix copia e cola. Copiar não confirma nada; o pagamento é conferido pelo negócio. */
export function BotaoCopiarPix({ codigo }: { codigo: string }) {
  const avisar = useToast()

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo)
      avisar({ body: "Código Pix copiado. Cole no app do seu banco.", uniqueID: "pix-copiado" })
    } catch {
      avisar({ body: "Não foi possível copiar. Selecione o código acima e copie manualmente.", uniqueID: "pix-nao-copiado" })
    }
  }

  return <Button label="Copiar código Pix" variant="primary" size="lg" clickAction={copiar} />
}
