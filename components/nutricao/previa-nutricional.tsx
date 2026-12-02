"use client"

import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"

import { postar } from "@/lib/http/cliente"

const NOMES: Record<string, string> = {
  calorias: "Calorias",
  proteinas: "Proteínas",
  carboidratos: "Carboidratos",
  gorduras: "Gorduras",
  fibras: "Fibras",
  sodio: "Sódio",
}

interface Valor { valor: string | null; estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"; unidade: string }
interface Linha { chave: string; atual: Valor | null; proposto: Valor | null }

function texto(valor: Valor | null) {
  if (!valor || valor.estado === "DESCONHECIDO" || valor.valor === null) return "desconhecido"
  if (valor.estado === "TRACO") return "traço"
  return `${valor.valor} ${valor.unidade.toLowerCase()}`
}

export function PreviaNutricional({
  tipo,
  id,
  itens,
  rendimentoQtde,
  rendimentoUnidade,
  porcoes,
  pesoLiquidoG,
}: {
  tipo: "receita" | "produto"
  id: string
  itens: Array<{ insumoId?: string | null; receitaId?: string | null; subReceitaId?: string | null; quantidade: number; unidade: "G" | "KG" | "ML" | "L" | "UN" }>
  rendimentoQtde?: number
  rendimentoUnidade?: "G" | "KG" | "ML" | "L" | "UN"
  porcoes?: number
  pesoLiquidoG?: number | null
}) {
  const [assinaturaInicial] = useState(() => JSON.stringify({ itens, rendimentoQtde, rendimentoUnidade, porcoes, pesoLiquidoG }))
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const assinatura = JSON.stringify({ itens, rendimentoQtde, rendimentoUnidade, porcoes, pesoLiquidoG })
  const mudou = assinatura !== assinaturaInicial

  useEffect(() => {
    if (!mudou) return
    const timer = setTimeout(() => {
      void postar<{ linhas: Linha[] }>("/api/v1/nutricao/previa", { tipo, id, itens, rendimentoQtde, rendimentoUnidade, porcoes, pesoLiquidoG })
        .then((resposta) => setLinhas(resposta.linhas))
        .catch(() => setLinhas(null))
    }, 400)
    return () => clearTimeout(timer)
  }, [assinatura, id, itens, mudou, pesoLiquidoG, porcoes, rendimentoQtde, rendimentoUnidade, tipo])

  if (!mudou || !linhas) return null
  return (
    <VStack gap={1}>
      <Heading level={3}>Prévia da troca</Heading>
      <Text type="supporting">Ainda não foi salva. Desconhecido continua sem número.</Text>
      {linhas.map((linha) => <Text key={linha.chave}>{NOMES[linha.chave] ?? linha.chave}: {texto(linha.atual)} → {texto(linha.proposto)}</Text>)}
    </VStack>
  )
}
