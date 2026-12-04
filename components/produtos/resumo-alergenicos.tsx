"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { CHAVES_ALERGENICOS, type ChaveAlergenico, type EstadoAlergenico } from "@/lib/domain/alergenicos"
import { aplicarParcial, postar } from "@/lib/http/cliente"

import { ListaOrdenavelDeIngredientes } from "./lista-ordenavel-de-ingredientes"
import { agruparAlergenicosParaLeitura, estadosPadraoDaRevisao, validarRevisao } from "./revisao-alergenicos"

interface AlergenicoProduto { chave: ChaveAlergenico; estado: EstadoAlergenico; origem: string }
export interface ResumoAlergenicosProdutoData {
  estado: "PENDENTE" | "REVISADO"
  ingredientes: string[]
  alergenicos: AlergenicoProduto[]
  componentesSemRegistro?: string[]
}
const nomes: Record<ChaveAlergenico, string> = { TRIGO: "Trigo", GLUTEN: "Glúten", LEITE: "Leite", LACTOSE: "Lactose", OVO: "Ovo", SOJA: "Soja", AMENDOIM: "Amendoim", CASTANHAS: "Castanhas", PEIXE: "Peixe", CRUSTACEOS: "Crustáceos", SESAMO: "Gergelim" }
const opcoes = [{ value: "CONTEM", label: "Contém" }, { value: "PODE_CONTER", label: "Pode conter" }, { value: "NAO_CONTEM", label: "Não contém" }]

function chaveDosDados(dados: ResumoAlergenicosProdutoData | null) {
  if (!dados) return "vazio"
  return [
    dados.estado,
    dados.ingredientes.join("\0"),
    dados.alergenicos.map((item) => `${item.chave}:${item.estado}`).join(","),
    (dados.componentesSemRegistro ?? []).join(","),
  ].join("|")
}

export function ResumoAlergenicos(props: {
  dados: ResumoAlergenicosProdutoData | null
  produtoId: string
  onContinuar?: () => void
  rotuloContinuar?: string
}) {
  // Remonta o estado local quando o servidor invalida a revisão (ex.: composição mudou).
  return <ResumoAlergenicosInterno key={chaveDosDados(props.dados)} {...props} />
}

function ResumoAlergenicosInterno({
  dados,
  produtoId,
  onContinuar,
  rotuloContinuar,
}: {
  dados: ResumoAlergenicosProdutoData | null
  produtoId: string
  onContinuar?: () => void
  rotuloContinuar?: string
}) {
  const router = useRouter()
  const [atual, setAtual] = useState(dados)
  const [editando, setEditando] = useState(false)
  const [ingredientes, setIngredientes] = useState(dados?.ingredientes ?? [])
  const [estados, setEstados] = useState<Record<ChaveAlergenico, EstadoAlergenico>>(() => estadosPadraoDaRevisao(dados?.alergenicos ?? []))
  const [tentouSalvar, setTentouSalvar] = useState(false)
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState(false)
  if (!atual) {
    return (
      <VStack gap={2}>
        <Heading level={2}>Ingredientes e alergênicos</Heading>
        <Text type="supporting">Salve a composição do produto para gerar e revisar o rótulo.</Text>
        {rotuloContinuar && onContinuar ? <Button label={rotuloContinuar} variant="secondary" onClick={onContinuar} /> : null}
      </VStack>
    )
  }
  const url = `/api/v1/produtos/${produtoId}/alergenicos`
  const leitura = agruparAlergenicosParaLeitura(atual.alergenicos)
  async function derivar() {
    setOcupado(true); setErro("")
    try {
      const resultado = await postar<ResumoAlergenicosProdutoData>(url)
      setAtual(resultado); setIngredientes(resultado.ingredientes)
      setEstados(estadosPadraoDaRevisao(resultado.alergenicos))
      setEditando(true)
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível gerar a composição.") }
    finally { setOcupado(false) }
  }
  const revisao = validarRevisao(ingredientes, estados)
  async function salvar() {
    setTentouSalvar(true)
    setErro("")
    if (revisao.erroIngredientes) return
    setOcupado(true); setErro("")
    try {
      const resultado = await aplicarParcial<ResumoAlergenicosProdutoData>(url, revisao.dados)
      setAtual(resultado); setEditando(false); setTentouSalvar(false); router.refresh()
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a revisão.") }
    finally { setOcupado(false) }
  }
  return <VStack gap={2}>
    <HStack gap={2} vAlign="center"><Heading level={2}>Ingredientes e alergênicos</Heading><Badge label={atual.estado === "PENDENTE" ? "revisão pendente" : "revisado"} variant={atual.estado === "PENDENTE" ? "warning" : "success"} /></HStack>
    {editando ? <>
      <ListaOrdenavelDeIngredientes
        itens={ingredientes}
        onChange={setIngredientes}
        isDisabled={ocupado}
        erro={tentouSalvar ? revisao.erroIngredientes : undefined}
      />
      <Text type="supporting">Por padrão, todos os alergênicos começam como Contém. Ajuste só o que for diferente.</Text>
      <Grid columns={{ minWidth: 145, max: 3 }} gap={2}>
        {CHAVES_ALERGENICOS.map((chave) => (
          <Selector
            key={chave}
            label={nomes[chave]}
            value={estados[chave]}
            options={opcoes}
            size="sm"
            isRequired
            isDisabled={ocupado}
            onChange={(valor) => {
              if (valor) setEstados((anterior) => ({ ...anterior, [chave]: valor as EstadoAlergenico }))
            }}
          />
        ))}
      </Grid>
      <HStack gap={2} wrap="wrap">
        <Button label="Salvar revisão" variant="primary" isLoading={ocupado} clickAction={salvar} />
        <Button label="Cancelar revisão" isDisabled={ocupado} onClick={() => {
          setIngredientes(atual.ingredientes)
          setEstados(estadosPadraoDaRevisao(atual.alergenicos))
          setTentouSalvar(false)
          setErro("")
          setEditando(false)
        }} />
      </HStack>
    </> : <>
      <Text type="supporting">{atual.ingredientes.length ? atual.ingredientes.join(", ") : "A composição ainda não foi derivada."}</Text>
      {atual.estado === "PENDENTE" ? (
        <Text type="supporting">Não é possível afirmar ausência de alergênicos antes da revisão.</Text>
      ) : (
        <VStack gap={1}>
          {leitura.contem.length ? <Text>Contém: {leitura.contem.map((item) => nomes[item.chave]).join(", ")}</Text> : null}
          {leitura.podeConter.length ? <Text>Pode conter: {leitura.podeConter.map((item) => nomes[item.chave]).join(", ")}</Text> : null}
          {!leitura.contem.length && !leitura.podeConter.length ? <Text type="supporting">Nenhum alergênico declarado como presente.</Text> : null}
        </VStack>
      )}
      {atual.componentesSemRegistro?.length ? (
        <Text type="supporting">Há insumos sem alergênico cadastrado; revise antes de publicar o rótulo.</Text>
      ) : null}
      {atual.estado === "PENDENTE" ? <Button label="Gerar e revisar composição" isLoading={ocupado} clickAction={derivar} /> : <Button label="Editar revisão" onClick={() => { setEstados(estadosPadraoDaRevisao(atual.alergenicos)); setEditando(true) }} />}
    </>}
    {rotuloContinuar && onContinuar ? <Button label={rotuloContinuar} variant="secondary" onClick={onContinuar} /> : null}
    {erro ? <Text>{erro}</Text> : null}
  </VStack>
}
