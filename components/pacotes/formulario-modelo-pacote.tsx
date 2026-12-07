"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { MultiSelector } from "@astryxdesign/core/MultiSelector"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Switch } from "@astryxdesign/core/Switch"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { ELEGIVEL_TODOS } from "@/lib/domain/pacote"
import { ErroApi, atualizar, excluir, postar } from "@/lib/http/cliente"

export type ModeloPacoteFormulario = {
  id?: string
  nome: string
  quantidadeUnidades: number
  precoCentavos: number
  validadeDias: number | null
  ativo: boolean
  produtoIds: string[]
  categoriaIds: string[]
  todosProdutos?: boolean
  todasCategorias?: boolean
}

type Opcao = { id: string; nome: string }

function reaisParaCentavos(texto: string): number {
  const limpo = texto.replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, "")
  const n = Number(limpo)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100)
}

function centavosParaReais(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",")
}

/** Selecionar “Todas” limpa o resto; escolher um item específico remove “Todas”. */
function aoMudarComTodas(anteriores: string[], proximos: string[]): string[] {
  const tinhaTodas = anteriores.includes(ELEGIVEL_TODOS)
  const temTodas = proximos.includes(ELEGIVEL_TODOS)
  if (temTodas && !tinhaTodas) return [ELEGIVEL_TODOS]
  if (temTodas && proximos.length > 1) return proximos.filter((id) => id !== ELEGIVEL_TODOS)
  return proximos
}

export function FormularioModeloPacote({
  inicial,
  produtos,
  categorias,
}: {
  inicial?: ModeloPacoteFormulario
  produtos: Opcao[]
  categorias: Opcao[]
}) {
  const router = useRouter()
  const editando = Boolean(inicial?.id)
  const [nome, setNome] = useState(inicial?.nome ?? "")
  const [quantidade, setQuantidade] = useState(inicial?.quantidadeUnidades ?? 10)
  const [precoTexto, setPrecoTexto] = useState(centavosParaReais(inicial?.precoCentavos ?? 0))
  const [validade, setValidade] = useState<number | null>(inicial?.validadeDias ?? null)
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true)
  const [produtoIds, setProdutoIds] = useState<string[]>(
    inicial?.todosProdutos || inicial?.produtoIds.includes(ELEGIVEL_TODOS)
      ? [ELEGIVEL_TODOS]
      : (inicial?.produtoIds ?? []),
  )
  const [categoriaIds, setCategoriaIds] = useState<string[]>(
    inicial?.todasCategorias || inicial?.categoriaIds.includes(ELEGIVEL_TODOS)
      ? [ELEGIVEL_TODOS]
      : (inicial?.categoriaIds ?? []),
  )
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [desativando, setDesativando] = useState(false)

  async function salvar() {
    setOcupado(true)
    setErro(null)
    const todosProdutos = produtoIds.includes(ELEGIVEL_TODOS)
    const todasCategorias = categoriaIds.includes(ELEGIVEL_TODOS)
    const corpo = {
      nome,
      quantidadeUnidades: quantidade,
      precoCentavos: reaisParaCentavos(precoTexto),
      validadeDias: validade && validade > 0 ? validade : null,
      ativo,
      todosProdutos,
      todasCategorias,
      produtoIds: todosProdutos ? [] : produtoIds,
      categoriaIds: todasCategorias ? [] : categoriaIds,
    }
    try {
      if (editando && inicial?.id) {
        await atualizar(`/api/v1/pacotes/modelos/${inicial.id}`, corpo)
      } else {
        await postar("/api/v1/pacotes/modelos", corpo)
      }
      router.push("/pacotes")
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível salvar o modelo.")
    } finally {
      setOcupado(false)
    }
  }

  async function confirmarDesativacao() {
    if (!inicial?.id) return
    setOcupado(true)
    setErro(null)
    try {
      await excluir(`/api/v1/pacotes/modelos/${inicial.id}`)
      router.push("/pacotes")
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível desativar.")
    } finally {
      setOcupado(false)
      setDesativando(false)
    }
  }

  const opcoesProduto = [
    { value: ELEGIVEL_TODOS, label: "Todas" },
    ...produtos.map((p) => ({ value: p.id, label: p.nome })),
  ]
  const opcoesCategoria = [
    { value: ELEGIVEL_TODOS, label: "Todas" },
    ...categorias.map((c) => ({ value: c.id, label: c.nome })),
  ]

  return (
    <Layout
      contentWidth={720}
      header={
        <LayoutHeader hasDivider>
          <VStack gap={1}>
            <Heading level={1}>{editando ? "Editar modelo" : "Novo modelo de pacote"}</Heading>
            <Text color="secondary">Defina unidades, preço e o que o cliente pode abater.</Text>
          </VStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={4}>
            {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
            <TextInput label="Nome" value={nome} onChange={setNome} placeholder="10 marmitas fit" width="100%" />
            <NumberInput
              label="Quantidade de unidades"
              value={quantidade}
              onChange={setQuantidade}
              min={1}
              isIntegerOnly
              width="100%"
            />
            <TextInput
              label="Preço (R$)"
              value={precoTexto}
              onChange={setPrecoTexto}
              placeholder="250,00"
              width="100%"
            />
            <NumberInput
              label="Validade (dias)"
              value={validade}
              onChange={(v) => setValidade(v ?? null)}
              min={0}
              isIntegerOnly
              isOptional
              labelTooltip="Deixe vazio para pacote sem validade."
              hasClear
              width="100%"
            />
            <Switch label="Modelo ativo" value={ativo} onChange={setAtivo} />
            <MultiSelector
              label="Produtos elegíveis"
              value={produtoIds}
              onChange={(v) => setProdutoIds(aoMudarComTodas(produtoIds, v))}
              options={opcoesProduto}
              hasSearch
              hasClear
              isOptional
              emptyText="Nenhum produto ativo."
              placeholder="Todas ou produtos específicos"
              width="100%"
            />
            <MultiSelector
              label="Categorias elegíveis"
              value={categoriaIds}
              onChange={(v) => setCategoriaIds(aoMudarComTodas(categoriaIds, v))}
              options={opcoesCategoria}
              hasSearch
              hasClear
              isOptional
              emptyText="Nenhuma categoria de produto."
              placeholder="Todas ou categorias específicas"
              width="100%"
            />
            <HStack gap={2} wrap="wrap">
              <Button label={ocupado ? "Salvando…" : "Salvar"} onClick={() => void salvar()} isDisabled={ocupado} />
              <Button label="Cancelar" variant="ghost" href="/pacotes" isDisabled={ocupado} />
              {editando && ativo ? (
                <Button label="Desativar" variant="ghost" onClick={() => setDesativando(true)} isDisabled={ocupado} />
              ) : null}
            </HStack>
          </VStack>
          <ConfirmacaoDestrutiva
            aberta={desativando}
            aoFechar={() => setDesativando(false)}
            titulo="Desativar modelo?"
            descricao="Pacotes já vendidos continuam válidos; o modelo deixa de aparecer na venda."
            rotuloAcao="Desativar"
            carregando={ocupado}
            aoConfirmar={confirmarDesativacao}
          />
        </LayoutContent>
      }
    />
  )
}
