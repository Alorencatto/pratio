"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { CHAVES_ALERGENICOS, type ChaveAlergenico, type EstadoAlergenico } from "@/lib/domain/alergenicos"
import { aplicarParcial, postar } from "@/lib/http/cliente"
import { validarRevisao } from "./revisao-alergenicos"

interface AlergenicoProduto { chave: ChaveAlergenico; estado: EstadoAlergenico; origem: string }
export interface ResumoAlergenicosProdutoData {
  estado: "PENDENTE" | "REVISADO"
  ingredientes: string[]
  alergenicos: AlergenicoProduto[]
  componentesSemRegistro?: string[]
}
const nomes: Record<ChaveAlergenico, string> = { TRIGO: "Trigo", GLUTEN: "Glúten", LEITE: "Leite", LACTOSE: "Lactose", OVO: "Ovo", SOJA: "Soja", AMENDOIM: "Amendoim", CASTANHAS: "Castanhas", PEIXE: "Peixe", CRUSTACEOS: "Crustáceos", SESAMO: "Gergelim" }
const opcoes = [{ value: "CONTEM", label: "Contém" }, { value: "PODE_CONTER", label: "Pode conter" }, { value: "NAO_CONTEM", label: "Não contém" }]

export function ResumoAlergenicos({ dados, produtoId }: { dados: ResumoAlergenicosProdutoData | null; produtoId: string }) {
  const router = useRouter()
  const [atual, setAtual] = useState(dados)
  const [editando, setEditando] = useState(false)
  const [ingredientes, setIngredientes] = useState(dados?.ingredientes.join(", ") ?? "")
  const [estados, setEstados] = useState<Partial<Record<ChaveAlergenico, EstadoAlergenico>>>(() => Object.fromEntries(dados?.alergenicos.map((item) => [item.chave, item.estado]) ?? []))
  const [tentouSalvar, setTentouSalvar] = useState(false)
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState(false)
  if (!atual) return null
  const url = `/api/v1/produtos/${produtoId}/alergenicos`
  async function derivar() {
    setOcupado(true); setErro("")
    try {
      const resultado = await postar<ResumoAlergenicosProdutoData>(url)
      setAtual(resultado); setIngredientes(resultado.ingredientes.join(", "))
      setEstados(Object.fromEntries(resultado.alergenicos.map((item) => [item.chave, item.estado])))
      setEditando(true)
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível gerar a composição.") }
    finally { setOcupado(false) }
  }
  const revisao = validarRevisao(ingredientes, estados)
  async function salvar() {
    setTentouSalvar(true)
    setErro("")
    if (revisao.erroIngredientes || revisao.pendentes.length) return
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
      <TextInput
        label="Ingredientes"
        description="Separe por vírgulas e revise a ordem para o rótulo."
        value={ingredientes}
        onChange={setIngredientes}
        isRequired
        isDisabled={ocupado}
        status={tentouSalvar && revisao.erroIngredientes ? { type: "error", message: revisao.erroIngredientes } : undefined}
      />
      <Text type="supporting">
        Todos os campos são obrigatórios. Selecione a situação de cada alergênico antes de salvar.
        {revisao.pendentes.length > 0 ? ` Faltam ${revisao.pendentes.length} de ${CHAVES_ALERGENICOS.length}.` : ""}
      </Text>
      <Grid columns={{ minWidth: 145, max: 3 }} gap={2}>
        {CHAVES_ALERGENICOS.map((chave) => {
          const pendente = revisao.pendentes.includes(chave)
          return <Selector
            key={chave}
            label={nomes[chave]}
            value={pendente ? undefined : estados[chave]}
            placeholder="Selecione"
            options={opcoes}
            size="sm"
            isRequired
            isDisabled={ocupado}
            status={tentouSalvar && pendente ? { type: "error", message: "Selecione uma opção." } : undefined}
            onChange={(valor) => {
              if (valor) setEstados((anterior) => ({ ...anterior, [chave]: valor as EstadoAlergenico }))
            }}
          />
        })}
      </Grid>
      <HStack gap={2} wrap="wrap">
        <Button label="Salvar revisão" variant="primary" isLoading={ocupado} clickAction={salvar} />
        <Button label="Cancelar revisão" isDisabled={ocupado} onClick={() => {
          setIngredientes(atual.ingredientes.join(", "))
          setEstados(Object.fromEntries(atual.alergenicos.map((item) => [item.chave, item.estado])))
          setTentouSalvar(false)
          setErro("")
          setEditando(false)
        }} />
      </HStack>
    </> : <>
      <Text type="supporting">{atual.ingredientes.length ? atual.ingredientes.join(", ") : "A composição ainda não foi derivada."}</Text>
      {atual.estado === "PENDENTE" ? <Text type="supporting">Não é possível afirmar ausência de alergênicos antes da revisão.</Text> : atual.alergenicos.map((item) => <Text key={item.chave}>{nomes[item.chave]}: {opcoes.find((opcao) => opcao.value === item.estado)?.label.toLowerCase() ?? "desconhecido"}</Text>)}
      {atual.estado === "PENDENTE" ? <Button label="Gerar e revisar composição" isLoading={ocupado} clickAction={derivar} /> : <Button label="Editar revisão" onClick={() => setEditando(true)} />}
    </>}
    {erro ? <Text>{erro}</Text> : null}
  </VStack>
}
