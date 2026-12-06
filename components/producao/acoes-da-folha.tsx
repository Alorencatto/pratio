"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { useRouter } from "next/navigation"

/**
 * Ações da pré-visualização: imprimir pelo diálogo do navegador e voltar.
 * Somem na mídia de impressão (classe `pratio-folha-nao-imprimir`).
 */
export function AcoesDaFolha({ voltarHref }: { voltarHref: string }) {
  return (
    <HStack gap={2} wrap="wrap" className="pratio-folha-nao-imprimir">
      <Button label="Imprimir" variant="primary" size="lg" onClick={() => window.print()} />
      <Button label="Voltar à produção" variant="secondary" size="lg" href={voltarHref} />
    </HStack>
  )
}

/** Botão de nova tentativa no erro da folha (RF-511). */
export function AcaoTentarDeNovoDaFolha() {
  const router = useRouter()
  return <Button label="Tentar de novo" variant="primary" size="sm" onClick={() => router.refresh()} />
}
