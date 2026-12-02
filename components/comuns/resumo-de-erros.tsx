"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Link } from "@astryxdesign/core/Link"
import { VStack } from "@astryxdesign/core/VStack"
import { Text } from "@astryxdesign/core/Text"
import { useEffect, useRef } from "react"

interface ErroComCampo {
  campo: string
  mensagem: string
}

interface ResumoDeErrosProps {
  erros: ErroComCampo[]
  titulo?: string
}

/**
 * Resumo de erros no topo do formulário (padrão GOV.UK, seção 21.9).
 * Exibe lista de erros com links para os campos, foca no resumo ao aparecer.
 */
export function ResumoDeErros({ erros, titulo = "Há erros no formulário" }: ResumoDeErrosProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (erros.length > 0 && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" })
      ref.current.focus()
    }
  }, [erros.length])

  if (erros.length === 0) {
    return null
  }

  return (
    // eslint-disable-next-line react/forbid-elements -- Div needed for ref and scrollIntoView
    <div ref={ref} tabIndex={-1}>
      <Banner status="error" title={titulo}>
        <VStack gap={2}>
          {erros.map((erro) => (
            <Text key={erro.campo} size="sm">
              <Link
                href={`#${erro.campo}`}
                onClick={(e) => {
                  e.preventDefault()
                  const element = document.getElementById(erro.campo)
                  if (element) {
                    element.focus()
                    element.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                }}
              >
                {erro.mensagem}
              </Link>
            </Text>
          ))}
        </VStack>
      </Banner>
    </div>
  )
}
