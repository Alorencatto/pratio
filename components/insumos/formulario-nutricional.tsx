"use client"

import { Button } from "@astryxdesign/core/Button"
import { Heading, Text } from "@astryxdesign/core/Text"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { HStack } from "@astryxdesign/core/HStack"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { aplicarParcial } from "@/lib/http/cliente"
import { metadadosDoNutriente } from "@/lib/domain/catalogo-nutrientes"
import type { LinhaNutricionalDoInsumo } from "@/lib/services/insumos-nutricao"

const UNIDADE: Record<LinhaNutricionalDoInsumo["unidade"], string> = {
  KCAL: "kcal",
  G: "g",
  MG: "mg",
  UG: "µg",
}

function ehDoRotulo(chave: string) {
  return metadadosDoNutriente(chave)?.obrigatorioRotulo === true
}

export function FormularioNutricionalInsumo({
  insumoId,
  cadastro,
}: {
  insumoId: string
  cadastro: {
    unidadeBase: string
    nutrientes: LinhaNutricionalDoInsumo[]
  }
}) {
  const router = useRouter()
  const iniciais = cadastro.nutrientes.filter((item) => ehDoRotulo(item.chave))
  const [linhas, setLinhas] = useState(iniciais)
  const [mensagem, setMensagem] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const base = cadastro.unidadeBase === "ML" || cadastro.unidadeBase === "L" ? "100 ml" : "100 g"
  const conhecidos = linhas.filter((item) => item.estado === "CONHECIDO" && item.valor !== null).length

  function valorNumerico(linha: LinhaNutricionalDoInsumo) {
    if (linha.estado !== "CONHECIDO" || linha.valor === null || linha.valor === "") return null
    const numero = Number(linha.valor.replace(",", "."))
    return Number.isFinite(numero) ? numero : null
  }

  function alterarValor(nutrienteId: string, valor: number | null) {
    setLinhas((atuais) =>
      atuais.map((item) =>
        item.nutrienteId === nutrienteId
          ? {
              ...item,
              valor: valor === null ? null : String(valor),
              estado: valor === null ? "DESCONHECIDO" : "CONHECIDO",
              origem: "OVERRIDE",
            }
          : item,
      ),
    )
  }

  async function salvar() {
    setOcupado(true)
    setMensagem("")
    try {
      await aplicarParcial(`/api/v1/insumos/${insumoId}/nutricao`, {
        nutrientes: linhas.map((item) => ({
          nutrienteId: item.nutrienteId,
          valor: item.estado === "CONHECIDO" ? Number(item.valor?.replace(",", ".")) : null,
          estado: item.estado === "CONHECIDO" ? "CONHECIDO" : "DESCONHECIDO",
          unidade: item.unidade,
        })),
      })
      setMensagem("Nutrientes salvos. Receitas e produtos que usam este insumo foram recalculados.")
      router.refresh()
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível salvar a nutrição.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={3} className="pratio-nutricao-insumo">
      <HStack gap={3} vAlign="center" justify="between" wrap="wrap">
        <VStack gap={1}>
          <Heading level={2}>Nutrição por {base}</Heading>
          <Text type="supporting">
            {conhecidos} de {linhas.length} preenchidos. Deixe em branco o que não souber — isso não vira zero.
          </Text>
        </VStack>
        <Button label="Salvar nutrientes" variant="primary" isDisabled={ocupado} isLoading={ocupado} onClick={salvar} />
      </HStack>
      <section className="pratio-grade-nutricao" aria-label="Nutrientes do rótulo">
        {linhas.map((nutriente) => (
          <section key={nutriente.nutrienteId} className="pratio-linha-nutriente">
            <Text>{nutriente.nome}</Text>
            <NumberInput
              label={nutriente.nome}
              isLabelHidden
              value={valorNumerico(nutriente)}
              onChange={(valor) => alterarValor(nutriente.nutrienteId, valor ?? null)}
              min={0}
              step={0.001}
              hasClear
              units={UNIDADE[nutriente.unidade]}
              width="100%"
            />
          </section>
        ))}
      </section>
      {mensagem ? <Text>{mensagem}</Text> : null}
    </VStack>
  )
}
