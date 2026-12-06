"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef } from "react"

import { idDoCampo, type ErroDeCampo } from "./erros-de-campo"

interface ResumoDeErrosProps {
  erros: ErroDeCampo[]
  /** Falha sem campo (rede, regra de negócio). Aparece no mesmo resumo, sem link. */
  geral?: string
  titulo?: string
  /** Repete a última tentativa de salvar, preservando o que já foi digitado. */
  onTentarDeNovo?: () => void
}

const FOCAVEL = "input, textarea, select, button, [role='combobox'], [tabindex]:not([tabindex='-1'])"

function focarCampo(campo: string) {
  const alvo = document.getElementById(idDoCampo(campo))
  if (!alvo) return
  const focavel = alvo.matches(FOCAVEL) ? alvo : alvo.querySelector<HTMLElement>(FOCAVEL)
  ;(focavel ?? alvo).focus()
  alvo.scrollIntoView({ block: "center" })
}

/**
 * Resumo de erros no topo do formulário (validação do GOV.UK, ADR 0038): aparece ao enviar,
 * recebe o foco e cada item leva ao campo, que mostra a própria mensagem e mantém o valor digitado.
 */
export function ResumoDeErros({ erros, geral = "", titulo = "Corrija estes pontos para salvar", onTentarDeNovo }: ResumoDeErrosProps) {
  const ref = useRef<HTMLElement>(null)
  const total = erros.length + (geral ? 1 : 0)

  useEffect(() => {
    if (total > 0 && ref.current) {
      ref.current.scrollIntoView({ block: "nearest" })
      ref.current.focus()
    }
  }, [erros, geral, total])

  if (total === 0) return null

  return (
    <section ref={ref} tabIndex={-1} aria-label={titulo}>
      <Banner status="error" title={titulo} collapsible={false} endContent={onTentarDeNovo ? <Button label="Tentar de novo" variant="secondary" size="sm" onClick={onTentarDeNovo} /> : undefined}>
        <VStack gap={1}>
          {geral ? <Text size="sm">{geral}</Text> : null}
          {erros.map((erro) => (
            <Text key={erro.campo} size="sm">
              <Link
                href={`#${idDoCampo(erro.campo)}`}
                onClick={(e) => {
                  e.preventDefault()
                  focarCampo(erro.campo)
                }}
              >
                {erro.mensagem}
              </Link>
            </Text>
          ))}
        </VStack>
      </Banner>
    </section>
  )
}
