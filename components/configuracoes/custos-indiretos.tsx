"use client"

import { useState } from "react"
import { Button } from "@astryxdesign/core/Button"
import { Selector } from "@astryxdesign/core/Selector"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { postar } from "@/lib/http/cliente"
import { formatarReais } from "@/lib/domain/rotulos"

type Custo = { id: string; nome: string; tipo: string; valorMensalCentavos: number; ativo: boolean }
const tipos = [
  { value: "FIXO", label: "Fixo" }, { value: "MAO_DE_OBRA", label: "Mão de obra indireta" },
  { value: "ENERGIA_GAS", label: "Energia ou gás" }, { value: "OUTRO", label: "Outro" },
]

export function CustosIndiretos({ inicial }: { inicial: Custo[] }) {
  const [custos, setCustos] = useState(inicial)
  const [id, setId] = useState("")
  const [nome, setNome] = useState("")
  const [tipo, setTipo] = useState("FIXO")
  const [valor, setValor] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [salvando, setSalvando] = useState(false)
  const selecionado = custos.find((custo) => custo.id === id)

  async function salvar(ativo: boolean) {
    setMensagem("")
    if (!/^\d{1,7}([,.]\d{1,2})?$/.test(valor.trim())) {
      setMensagem("Informe um valor mensal em reais, com até duas casas decimais.")
      return
    }
    setSalvando(true)
    try {
      const salvo = await postar<Custo>("/api/v1/custos-indiretos", {
        id: id || undefined, nome, tipo, valorMensalCentavos: Math.round(Number(valor.replace(",", ".")) * 100), ativo,
      })
      setCustos((atuais) => id ? atuais.map((c) => c.id === id ? salvo : c) : [...atuais, salvo])
      setId(salvo.id)
      setMensagem("Custo salvo e produtos recalculados.")
    } catch (erro) { setMensagem(erro instanceof Error ? erro.message : "Não foi possível salvar o custo.") }
    finally { setSalvando(false) }
  }

  return <VStack gap={3}>
    <Text>Total mensal ativo: {formatarReais(custos.filter((c) => c.ativo).reduce((soma, c) => soma + c.valorMensalCentavos, 0))}. O rateio usa o volume mensal estimado.</Text>
    <Selector label="Custo indireto" value={id} options={[{ value: "", label: "Novo custo" }, ...custos.map((c) => ({ value: c.id, label: c.nome + (c.ativo ? "" : " (inativo)") }))]} onChange={(v) => {
      const custo = custos.find((c) => c.id === v)
      setId(v ?? "")
      setNome(custo?.nome ?? "")
      setTipo(custo?.tipo ?? "FIXO")
      setValor(custo ? new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(custo.valorMensalCentavos / 100) : "")
    }} />
    <TextInput label="Nome do custo" value={nome} onChange={setNome} />
    <Selector label="Tipo de custo" value={tipo} onChange={(v) => setTipo(v ?? "FIXO")} options={tipos} />
    <TextInput label="Valor mensal (R$)" value={valor} onChange={setValor} />
    <Button label={selecionado?.ativo === false ? "Salvar e reativar" : "Salvar custo indireto"} isLoading={salvando} onClick={() => salvar(true)} />
    {selecionado?.ativo ? <Button label="Desativar custo indireto" isDisabled={salvando} onClick={() => salvar(false)} /> : null}
    {mensagem ? <Text>{mensagem}</Text> : null}
  </VStack>
}
