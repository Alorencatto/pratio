"use client"

import { useState } from "react"
import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { converterMedidaCaseira } from "@/lib/domain/insumos-avancados"
import { atualizar, postar } from "@/lib/http/cliente"

type Fornecedor = { id: string; nome: string; telefone: string | null; observacoes: string | null; ativo: boolean }

export function AjustesDoInsumo({ id, unidadeBase, fornecedoresIniciais, fornecedorInicial, xicaraInicial, colherInicial }: {
  id: string; unidadeBase: string; fornecedoresIniciais: Fornecedor[]; fornecedorInicial: string | null;
  xicaraInicial: string; colherInicial: string
}) {
  const [fornecedores, setFornecedores] = useState(fornecedoresIniciais)
  const [fornecedor, setFornecedor] = useState(fornecedorInicial ?? "")
  const [form, setForm] = useState({ nome: "", telefone: "", observacoes: "" })
  const [xicara, setXicara] = useState(xicaraInicial)
  const [colher, setColher] = useState(colherInicial)
  const [quantidade, setQuantidade] = useState("1")
  const [medida, setMedida] = useState("xicara")
  const [mensagem, setMensagem] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const unidade = unidadeBase.toLowerCase()
  const fornecedorAtual = fornecedores.find((f) => f.id === fornecedor && f.ativo)
  const valor = Number(quantidade.replace(",", "."))
  const fator = Number((medida === "xicara" ? xicara : colher).replace(",", "."))

  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setMensagem("")
    try { await acao() }
    catch (e) { setMensagem(e instanceof Error ? e.message : "Não foi possível salvar.") }
    finally { setOcupado(false) }
  }

  return <VStack gap={4}>
    <Heading level={2}>Fornecedor e medidas caseiras</Heading>
    <Grid columns={{ minWidth: 240 }} gap={4}>
      <AutocompleteDeReferencia label="Fornecedor padrão" value={fornecedor} onChange={(id) => {
        setFornecedor(id ?? "")
        const atual = fornecedores.find((f) => f.id === id)
        setForm({ nome: atual?.nome ?? "", telefone: atual?.telefone ?? "", observacoes: atual?.observacoes ?? "" })
      }} options={[{ value: "", label: "Sem fornecedor" }, ...fornecedores.filter((f) => f.ativo || f.id === fornecedor).map((f) => ({ value: f.id, label: f.nome + (f.ativo ? "" : " (inativo)") }))]} />
      <TextInput label="Nome do fornecedor" value={form.nome} onChange={(nome) => setForm({ ...form, nome })} />
      <TextInput label="Telefone do fornecedor" value={form.telefone} onChange={(telefone) => setForm({ ...form, telefone })} />
      <TextInput label="Observações do fornecedor" value={form.observacoes} onChange={(observacoes) => setForm({ ...form, observacoes })} />
    </Grid>
    <HStack gap={2} wrap="wrap">
      <Button label="Cadastrar fornecedor" isDisabled={ocupado || !form.nome.trim()} onClick={() => executar(async () => {
        const novo = await postar<Fornecedor>("/api/v1/fornecedores", { ...form, ativo: true })
        setFornecedores([...fornecedores, novo])
        setFornecedor(novo.id)
        setMensagem("Fornecedor cadastrado. Salve os ajustes para vincular ao insumo.")
      })} />
      {fornecedorAtual ? <Button label="Atualizar fornecedor selecionado" isDisabled={ocupado || !form.nome.trim()} onClick={() => executar(async () => {
        const salvo = await postar<Fornecedor>("/api/v1/fornecedores", { id: fornecedorAtual.id, ...form, ativo: true })
        setFornecedores(fornecedores.map((f) => f.id === salvo.id ? salvo : f))
        setMensagem("Fornecedor atualizado.")
      })} /> : null}
    </HStack>

    <Heading level={3}>Medidas caseiras</Heading>
    <Grid columns={{ minWidth: 240 }} gap={4}>
      <TextInput label={`Uma xícara em ${unidade}`} value={xicara} onChange={setXicara} />
      <TextInput label={`Uma colher em ${unidade}`} value={colher} onChange={setColher} />
    </Grid>
    <HStack gap={2}>
      <Button label="Salvar fornecedor e medidas" variant="primary" isDisabled={ocupado || Boolean(fornecedor && !fornecedorAtual)} onClick={() => executar(async () => {
        await atualizar(`/api/v1/insumos/${id}/medidas`, {
          unidadeBase, fornecedorPadraoId: fornecedor || null,
          xicaraNaBase: xicara.trim().replace(",", ".") || null, colherNaBase: colher.trim().replace(",", ".") || null,
        })
        setMensagem("Ajustes do insumo salvos.")
      })} />
    </HStack>

    <Heading level={3}>Simulador de conversão</Heading>
    <Grid columns={{ minWidth: 240 }} gap={4}>
      <Selector label="Medida para converter" value={medida} onChange={(v) => setMedida(v ?? "xicara")} options={[{ value: "xicara", label: "Xícara" }, { value: "colher", label: "Colher" }]} />
      <TextInput label="Quantidade para converter" value={quantidade} onChange={setQuantidade} />
    </Grid>
    {Number.isFinite(valor) && Number.isFinite(fator) && valor > 0 && fator > 0 && Number.isFinite(valor * fator)
      ? <Text>Use {converterMedidaCaseira(valor, fator).toLocaleString("pt-BR")} {unidade} na ficha técnica.</Text> : null}
    {mensagem ? <Text>{mensagem}</Text> : null}
  </VStack>
}
