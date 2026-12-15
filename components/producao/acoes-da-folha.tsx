"use client"

import { Button } from "@astryxdesign/core/Button"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { HStack } from "@astryxdesign/core/HStack"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

/**
 * Ações da pré-visualização: imprimir pelo diálogo do navegador e voltar.
 * Somem na mídia de impressão (classe `pratio-folha-nao-imprimir`).
 */
export function AcoesDaFolha({
  voltarHref,
  incluirPreparo,
}: {
  voltarHref: string
  incluirPreparo: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function alternarPreparo(proximo: boolean) {
    const consulta = new URLSearchParams(searchParams.toString())
    if (proximo) consulta.set("incluirPreparo", "true")
    else consulta.delete("incluirPreparo")
    const sufixo = consulta.toString()
    router.replace(sufixo ? `${pathname}?${sufixo}` : pathname)
  }

  return (
    <HStack gap={2} wrap="wrap" vAlign="center" className="pratio-folha-nao-imprimir">
      <Button label="Imprimir" variant="primary" size="lg" onClick={() => window.print()} />
      <Button label="Voltar à produção" variant="secondary" size="lg" href={voltarHref} />
      <CheckboxInput
        label="Incluir preparo"
        value={incluirPreparo}
        onChange={alternarPreparo}
      />
    </HStack>
  )
}

/** Botão de nova tentativa no erro da folha (RF-511). */
export function AcaoTentarDeNovoDaFolha() {
  const router = useRouter()
  return <Button label="Tentar de novo" variant="primary" size="sm" onClick={() => router.refresh()} />
}
