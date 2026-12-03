"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "@astryxdesign/core/Layout"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState, type ReactNode } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"

import { BannerDeErro, mensagemGeralDoErro } from "@/components/auth/erro-do-formulario"
import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { DialogoDeImpacto, type ProdutoImpactado } from "@/components/insumos/dialogo-de-impacto"
import { custoPorUnidadeBase } from "@/lib/domain/insumo"
import { estadoDeFormulario } from "@/lib/domain/formulario"
import { paraUnidadeBase, unidadeBaseDe, UNIDADES_DE_ENTRADA, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { ErroApi, atualizar, postar } from "@/lib/http/cliente"
import { esquemaInsumo, type DadosInsumo } from "@/lib/schemas/insumo"

import { textoDoCusto } from "./formatacao"
import { navegarParaListaDeInsumos } from "./navegar-para-lista"

const ROTULO_DA_UNIDADE: Record<UnidadeDeEntrada, string> = { G: "g", KG: "kg", ML: "ml", L: "L", UN: "un" }

const OPCOES_DE_TIPO = [
  { value: "INGREDIENTE", label: "Ingrediente" },
  { value: "EMBALAGEM", label: "Embalagem" },
  { value: "OUTRO", label: "Outro" },
]

const OPCOES_DE_UNIDADE = UNIDADES_DE_ENTRADA.map((u) => ({ value: u, label: ROTULO_DA_UNIDADE[u] }))

export interface CategoriaDeInsumo {
  id: string
  nome: string
}

interface Props {
  /** Presente na edição; ausente no cadastro. */
  insumoId?: string
  inicial: DadosInsumo
  categoriasIniciais: CategoriaDeInsumo[]
  conteudoNutricao?: ReactNode
  conteudoAjustes?: ReactNode
  conteudoHistorico?: ReactNode
}

/** RF-101, RF-102, RF-103 e RF-104: cadastro e edição de insumo, com custo calculado ao digitar (seção 10.2). */
export function FormularioInsumo({
  insumoId,
  inicial,
  categoriasIniciais,
  conteudoNutricao,
  conteudoAjustes,
  conteudoHistorico,
}: Props) {
  const showToast = useToast()
  const [categorias, setCategorias] = useState(categoriasIniciais)
  const [erroGeral, setErroGeral] = useState("")
  const [novaCategoria, setNovaCategoria] = useState<string | null>(null)
  const [erroCategoria, setErroCategoria] = useState("")
  const [alertas, setAlertas] = useState<{ nome: string; percentual: number }[]>([])
  const [impacto, setImpacto] = useState<ProdutoImpactado[]>([])
  const [abaAtiva, setAbaAtiva] = useState("cadastro")

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DadosInsumo>({ resolver: zodResolver(esquemaInsumo), defaultValues: inicial })

  const observados = useWatch({ control })
  const custoPrevisto = calcularCustoPrevisto(observados)

  async function salvar(dados: DadosInsumo) {
    setErroGeral("")
    try {
      if (insumoId) {
        const resultado = await atualizar<{ produtosImpactados?: ProdutoImpactado[]; alertas?: { nome: string; percentual: number }[] }>(`/api/v1/insumos/${insumoId}`, dados)
        if (resultado.produtosImpactados?.length || resultado.alertas?.length) {
          showToast({ body: "Insumo atualizado e custos recalculados", uniqueID: "insumo-salvo" })
          setAlertas(resultado.alertas ?? []); setImpacto(resultado.produtosImpactados ?? [])
          return
        }
      } else {
        await postar("/api/v1/insumos", dados)
      }
      showToast({ body: insumoId ? "Insumo atualizado" : "Insumo cadastrado", uniqueID: "insumo-salvo" })
      sessionStorage.setItem("insumos:toast", insumoId ? "Insumo atualizado" : "Insumo cadastrado")
      navegarParaListaDeInsumos()
    } catch (erro) {
      if (erro instanceof ErroApi && erro.code === "NOME_EM_USO") {
        setError("nome", { message: erro.message })
        return
      }
      setErroGeral(mensagemGeralDoErro(erro, (campo, mensagem) => setError(campo as keyof DadosInsumo, { message: mensagem })))
    }
  }

  async function criarCategoria() {
    const nome = (novaCategoria ?? "").trim()
    setErroCategoria("")
    try {
      const criada = await postar<CategoriaDeInsumo>("/api/v1/categorias", { nome })
      setCategorias((atuais) => [...atuais, criada].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")))
      setValue("categoriaId", criada.id, { shouldDirty: true })
      setNovaCategoria(null)
    } catch (erro) {
      setErroCategoria(erro instanceof ErroApi ? erro.message : "Não foi possível criar a categoria.")
    }
  }

  const statusDe = (campo: keyof DadosInsumo) => {
    const mensagem = errors[campo]?.message
    return mensagem ? { type: "error" as const, message: mensagem } : undefined
  }

  const abas = [
    { id: "cadastro", label: "Cadastro" },
    ...(insumoId && conteudoNutricao ? [{ id: "nutricao", label: "Nutrição" }] : []),
    { id: "embalagem", label: "Embalagem e custo" },
    { id: "preparo", label: "Perdas e preparo" },
    ...(insumoId && conteudoAjustes ? [{ id: "ajustes", label: "Ajustes e medidas" }] : []),
    ...(insumoId && conteudoHistorico ? [{ id: "historico", label: "Histórico de preços" }] : []),
  ]
  function tratarErros(errosDoEnvio: Record<string, { message?: string } | undefined>) {
    const estado = estadoDeFormulario({ erros: Object.fromEntries(Object.entries(errosDoEnvio).map(([campo, erro]) => [campo, erro?.message])), mapaDeCampoParaAba: { nome: "cadastro", tipo: "cadastro", categoriaId: "cadastro", ativo: "cadastro", embalagemQuantidade: "embalagem", unidadeEntrada: "embalagem", embalagemPrecoCentavos: "embalagem", fatorCorrecao: "preparo", fatorCoccao: "preparo" }, abaAtiva })
    setAbaAtiva(estado.abaParaAbrir)
  }

  return (
    <form onSubmit={handleSubmit(salvar, tratarErros)} noValidate>
      {impacto.length || alertas.length ? <DialogoDeImpacto alertas={alertas} itens={impacto} onClose={() => { setImpacto([]); setAlertas([]); sessionStorage.setItem("insumos:toast", "Insumo atualizado e custos recalculados"); navegarParaListaDeInsumos() }} /> : null}
      <Layout
        contentWidth={abaAtiva === "nutricao" ? 960 : 640}
        header={
          <LayoutHeader hasDivider>
            <HStack gap={3} vAlign="center">
              <Button label="Voltar" variant="ghost" href="/insumos" />
              <Heading level={1}>{insumoId ? "Editar insumo" : "Novo insumo"}</Heading>
            </HStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent role="main">
            <VStack gap={5}>
              <BannerDeErro mensagem={erroGeral} />
              <AbasDeFormulario abas={abas} ativa={abaAtiva} aoMudar={setAbaAtiva}>
              {abaAtiva === "cadastro" ? <>
              <Controller
                control={control}
                name="nome"
                render={({ field }) => (
                  <TextInput label="Nome do insumo" value={field.value} onChange={field.onChange} onBlur={field.onBlur} status={statusDe("nome")} />
                )}
              />

              <Grid columns={{ minWidth: 240 }} gap={4}>
                <Controller
                  control={control}
                  name="tipo"
                  render={({ field }) => (
                    <Selector label="Tipo" value={field.value} options={OPCOES_DE_TIPO} onChange={(v) => field.onChange(v ?? field.value)} status={statusDe("tipo")} />
                  )}
                />
                <Controller
                  control={control}
                  name="categoriaId"
                  render={({ field }) => (
                    <Selector
                      label="Categoria"
                      placeholder="Sem categoria"
                      hasClear
                      value={field.value}
                      options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
                      onChange={field.onChange}
                      status={statusDe("categoriaId")}
                    />
                  )}
                />
              </Grid>

              {novaCategoria === null ? (
                <HStack>
                  <Button label="Nova categoria" variant="ghost" onClick={() => setNovaCategoria("")} />
                </HStack>
              ) : (
                <HStack gap={3} vAlign="end">
                  <TextInput
                    label="Nome da categoria"
                    value={novaCategoria}
                    onChange={setNovaCategoria}
                    status={erroCategoria ? { type: "error", message: erroCategoria } : undefined}
                  />
                  <Button label="Criar categoria" variant="secondary" onClick={criarCategoria} />
                  <Button label="Cancelar" variant="ghost" onClick={() => setNovaCategoria(null)} />
                </HStack>
              )}
              </> : null}
              {abaAtiva === "embalagem" ? <>
              <Heading level={2}>Embalagem e preço</Heading>
              <Grid columns={{ minWidth: 240 }} gap={4}>
                <Controller
                  control={control}
                  name="embalagemQuantidade"
                  render={({ field }) => (
                    <NumberInput
                      label="Quantidade na embalagem"
                      value={field.value || null}
                      onChange={field.onChange}
                      min={0}
                      status={statusDe("embalagemQuantidade")}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="unidadeEntrada"
                  render={({ field }) => (
                    <Selector label="Unidade da embalagem" value={field.value} options={OPCOES_DE_UNIDADE} onChange={(v) => field.onChange(v ?? field.value)} status={statusDe("unidadeEntrada")} />
                  )}
                />
              </Grid>
              <Controller
                control={control}
                name="embalagemPrecoCentavos"
                render={({ field }) => (
                  <CampoMoeda label="Preço da embalagem" value={field.value} onChange={field.onChange} status={statusDe("embalagemPrecoCentavos")} />
                )}
              />
              <Text type="supporting">
                {custoPrevisto ? `Custo calculado: ${custoPrevisto}` : "Informe a quantidade e o preço para ver o custo."}
              </Text>
              </> : null}
              {abaAtiva === "preparo" ? <>
              <Heading level={2}>Perdas e preparo</Heading>
              <Grid columns={{ minWidth: 240 }} gap={4}>
                <Controller
                  control={control}
                  name="fatorCorrecao"
                  render={({ field }) => (
                    <NumberInput
                      label="Fator de correção"
                      description="1 quando não há perda. Ex.: 1,25 se é preciso comprar 25% a mais para ter o peso limpo."
                      value={field.value}
                      onChange={field.onChange}
                      min={1}
                      status={statusDe("fatorCorrecao")}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="fatorCoccao"
                  render={({ field }) => (
                    <NumberInput
                      label="Fator de cocção"
                      description="1 quando o peso não muda no preparo. Ex.: 0,8 se perde 20% no cozimento."
                      value={field.value}
                      onChange={field.onChange}
                      min={0.01}
                      status={statusDe("fatorCoccao")}
                    />
                  )}
                />
              </Grid>

              <Controller
                control={control}
                name="ativo"
                render={({ field }) => (
                  <Switch
                    label="Insumo ativo"
                    description="Insumos inativos saem das listas, mas continuam no histórico das receitas."
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              </> : null}
              {insumoId && abaAtiva === "nutricao" && conteudoNutricao ? conteudoNutricao : null}
              {insumoId && abaAtiva === "ajustes" && conteudoAjustes ? conteudoAjustes : null}
              {insumoId && abaAtiva === "historico" && conteudoHistorico ? conteudoHistorico : null}
              </AbasDeFormulario>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} hAlign="end">
              <Button label="Cancelar" variant="secondary" href="/insumos" />
              <Button label="Salvar insumo" type="submit" variant="primary" isLoading={isSubmitting} />
            </HStack>
          </LayoutFooter>
        }
      />
    </form>
  )
}

/** Custo por unidade de exibição enquanto o produtor digita. Vazio quando ainda não dá para calcular. */
function calcularCustoPrevisto(v: Partial<DadosInsumo> | undefined): string | null {
  const qtde = v?.embalagemQuantidade
  const preco = v?.embalagemPrecoCentavos
  const unidade = v?.unidadeEntrada
  if (!qtde || qtde <= 0 || !preco || preco <= 0 || !unidade) return null
  const custo = custoPorUnidadeBase(preco, paraUnidadeBase(qtde, unidade))
  return textoDoCusto(custo, unidadeBaseDe(unidade))
}
