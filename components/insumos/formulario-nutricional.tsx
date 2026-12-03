"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Grid } from "@astryxdesign/core/Grid"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Selector } from "@astryxdesign/core/Selector"
import { VStack } from "@astryxdesign/core/VStack"
import { HStack } from "@astryxdesign/core/HStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { aplicarParcial, atualizar, consultar } from "@/lib/http/cliente"
import { OcrRotuloInsumo, type MacrosPropostaOCR } from "@/components/estoque/ocr-rotulo-insumo"
import type { LinhaNutricionalDoInsumo } from "@/lib/services/insumos-nutricao"

type Estado = LinhaNutricionalDoInsumo["estado"]
interface ReferenciaBusca { id: string; nome: string; fonte: { codigo: string } }

const ORIGEM = {
  REFERENCIA: "referência",
  OVERRIDE: "override",
  LEGADO: "legado",
  AUSENTE: "sem origem",
} as const

export function FormularioNutricionalInsumo({
  insumoId,
  cadastro,
}: {
  insumoId: string
  cadastro: {
    referencia: { id: string; nome: string; fonte: string } | null
    unidadeBase: string
    conhecidos: number
    total: number
    nutrientes: LinhaNutricionalDoInsumo[]
  }
}) {
  const router = useRouter()
  const [linhas, setLinhas] = useState(cadastro.nutrientes)
  const [busca, setBusca] = useState("")
  const [referencias, setReferencias] = useState<ReferenciaBusca[]>([])
  const [mensagem, setMensagem] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const base = cadastro.unidadeBase === "ML" || cadastro.unidadeBase === "L" ? "100 ml" : "100 g"
  const conhecidos = linhas.filter((item) => item.estado !== "DESCONHECIDO").length
  const grupos = Object.entries(Object.groupBy(linhas, (item) => item.grupo))

  function alterar(nutrienteId: string, mudanca: Partial<LinhaNutricionalDoInsumo>) {
    setLinhas((atuais) => atuais.map((item) => item.nutrienteId === nutrienteId ? { ...item, ...mudanca } : item))
  }

  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setMensagem("")
    try { await acao() }
    catch (erro) { setMensagem(erro instanceof Error ? erro.message : "Não foi possível salvar a nutrição.") }
    finally { setOcupado(false) }
  }

  return (
    <VStack gap={3}>
      <Heading level={2}>Dados nutricionais</Heading>
      <Text type="supporting">{conhecidos} de {cadastro.total} nutrientes · valores por {base}. O desconhecido não vira zero.</Text>
      {cadastro.referencia ? <Text type="supporting">Referência vinculada: {cadastro.referencia.nome} · {cadastro.referencia.fonte}</Text> : <Text type="supporting">Nenhuma referência vinculada. O cadastro manual vale sozinho.</Text>}
      <HStack gap={2} vAlign="end" wrap="wrap">
        <TextInput label="Buscar alimento de referência" value={busca} onChange={setBusca} />
        <Button label="Buscar" variant="secondary" isDisabled={ocupado || busca.trim().length < 2} onClick={() => executar(async () => {
          const resposta = await consultar<{ referencias: ReferenciaBusca[] }>(`/api/v1/insumos/referencias?busca=${encodeURIComponent(busca.trim())}`)
          setReferencias(resposta.referencias)
          if (resposta.referencias.length === 0) {
            setMensagem(`Nenhum alimento de referência encontrado para "${busca.trim()}".`)
          }
        })} />
      </HStack>
      {referencias.map((referencia) => (
        <Button key={referencia.id} label={`Usar ${referencia.nome} · ${referencia.fonte.codigo}`} variant="ghost" isDisabled={ocupado} onClick={() => executar(async () => {
          await atualizar(`/api/v1/insumos/${insumoId}/nutricao`, { alimentoReferenciaId: referencia.id })
          router.refresh()
        })} />
      ))}
      {grupos.map(([grupo, nutrientes = []]) => (
        <VStack key={grupo} gap={2}>
          <Heading level={3}>{grupo}</Heading>
          <Grid columns={{ minWidth: 240 }} gap={3}>
          {nutrientes.map((nutriente) => (
            <Card key={nutriente.nutrienteId} padding={3}>
              <VStack gap={2}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text size="sm">{`${nutriente.nome} (${nutriente.unidade.toLowerCase()})`}</Text>
                  <Badge label={ORIGEM[nutriente.origem]} variant={nutriente.origem === "OVERRIDE" ? "info" : "neutral"} />
                </HStack>
                <Grid columns={{ minWidth: 140 }} gap={2}>
                  <TextInput
                    label="Valor"
                    value={nutriente.estado === "CONHECIDO" ? nutriente.valor ?? "" : ""}
                    onChange={(valor) => alterar(nutriente.nutrienteId, { valor, estado: "CONHECIDO", origem: "OVERRIDE" })}
                    isReadOnly={nutriente.estado !== "CONHECIDO"}
                  />
                  <Selector
                    label="Situação"
                    value={nutriente.estado}
                    onChange={(estado) => {
                      const proximo = (estado ?? "DESCONHECIDO") as Estado
                      alterar(nutriente.nutrienteId, { estado: proximo, valor: proximo === "CONHECIDO" ? nutriente.valor : null, origem: "OVERRIDE" })
                    }}
                    options={[{ value: "CONHECIDO", label: "Informado" }, { value: "TRACO", label: "Traço" }, { value: "DESCONHECIDO", label: "Desconhecido" }]}
                  />
                </Grid>
                {nutriente.origem === "OVERRIDE" && nutriente.overrideEm ? <Text type="supporting">{nutriente.overrideAutor ?? "Autor não identificado"} · {new Date(nutriente.overrideEm).toLocaleString("pt-BR")}</Text> : null}
              </VStack>
            </Card>
          ))}
          </Grid>
        </VStack>
      ))}
      <OcrRotuloInsumo
        onAplicarProposta={(macros: MacrosPropostaOCR) => {
          const normalizar = (texto: string) =>
            texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
          const obterValor = (nome: string): number | null => {
            const n = normalizar(nome)
            if (n.includes("energia") || n.includes("valor energetico")) return macros.energiaKcal
            if (n.includes("carboidrato")) return macros.carboidratosG
            if (n.includes("proteina")) return macros.proteinasG
            if (n.includes("gordura") && n.includes("tot")) return macros.gordurasTotaisG
            if (n.includes("sodio")) return macros.sodioMg
            return null
          }
          setLinhas((atual) =>
            atual.map((item) => {
              const valor = obterValor(item.nome)
              if (valor === null) return item
              return { ...item, valor: String(valor), estado: "CONHECIDO", origem: "OVERRIDE" }
            }),
          )
          setMensagem("Proposta do OCR aplicada. Revise os valores e clique em Salvar nutrientes.")
        }}
      />
      <Button label="Salvar nutrientes" variant="primary" isDisabled={ocupado} onClick={() => executar(async () => {
        const invalidos = linhas.filter((item) => item.estado === "CONHECIDO" && !item.valor?.trim())
        if (invalidos.length) {
          setMensagem(`Informe o valor de ${invalidos[0]?.nome ?? "o nutriente"} ou marque como desconhecido.`)
          return
        }
        await aplicarParcial(`/api/v1/insumos/${insumoId}/nutricao`, {
          nutrientes: linhas.map((item) => ({
            nutrienteId: item.nutrienteId,
            valor: item.estado === "CONHECIDO" ? Number(item.valor?.replace(",", ".")) : null,
            estado: item.estado,
            unidade: item.unidade,
          })),
        })
        setMensagem("Nutrientes salvos. Receitas e produtos que usam este insumo foram recalculados.")
        router.refresh()
      })} />
      {mensagem ? <Text>{mensagem}</Text> : null}
    </VStack>
  )
}
