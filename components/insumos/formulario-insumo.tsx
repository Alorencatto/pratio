"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useState, type ReactNode } from "react"
import { useForm, useWatch } from "react-hook-form"

import { BannerDeErro, mensagemGeralDoErro } from "@/components/auth/erro-do-formulario"
import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { DialogoDeImpacto, type ProdutoImpactado } from "@/components/insumos/dialogo-de-impacto"
import { custoPorUnidadeBase } from "@/lib/domain/insumo"
import { estadoDeFormulario } from "@/lib/domain/formulario"
import { paraUnidadeBase, unidadeBaseDe } from "@/lib/domain/conversao-unidades"
import { ErroApi, atualizar, excluir, postar } from "@/lib/http/cliente"
import { esquemaInsumo, type DadosInsumo } from "@/lib/schemas/insumo"

import { CamposCadastroInsumo, CamposEmbalagemInsumo, CamposPreparoInsumo, type CategoriaDeInsumo } from "./campos-do-insumo"
import { textoDoCusto } from "./formatacao"
import { navegarParaListaDeInsumos } from "./navegar-para-lista"

export type { CategoriaDeInsumo }

interface Props {
  /** Presente na edição; ausente no cadastro. */
  insumoId?: string
  inicial: DadosInsumo
  categoriasIniciais: CategoriaDeInsumo[]
  conteudoNutricao?: ReactNode
  conteudoAlergenicos?: ReactNode
  conteudoAjustes?: ReactNode
  conteudoHistorico?: ReactNode
}

/** RF-101, RF-102, RF-103 e RF-104: cadastro e edição de insumo, com custo calculado ao digitar (seção 10.2). */
export function FormularioInsumo({
  insumoId,
  inicial,
  categoriasIniciais,
  conteudoNutricao,
  conteudoAlergenicos,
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
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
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

  async function excluirInsumo() {
    if (!insumoId || excluindo) return
    setExcluindo(true)
    setErroGeral("")
    try {
      await excluir(`/api/v1/insumos/${insumoId}`)
      sessionStorage.setItem("insumos:toast", "Insumo desativado")
      navegarParaListaDeInsumos()
    } catch (erro) {
      setConfirmandoExclusao(false)
      setErroGeral(erro instanceof ErroApi ? erro.message : "Não foi possível excluir o insumo.")
      setExcluindo(false)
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
    ...(insumoId && conteudoAlergenicos ? [{ id: "alergenicos", label: "Alergênicos" }] : []),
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
      <ConfirmacaoDestrutiva aberta={confirmandoExclusao} aoFechar={() => setConfirmandoExclusao(false)}
        titulo="Excluir este insumo?" descricao="O insumo será desativado e sairá das listas ativas. Seu histórico será preservado."
        rotuloAcao="Excluir insumo" carregando={excluindo} aoConfirmar={excluirInsumo} />
      {impacto.length || alertas.length ? <DialogoDeImpacto alertas={alertas} itens={impacto} onClose={() => { setImpacto([]); setAlertas([]); sessionStorage.setItem("insumos:toast", "Insumo atualizado e custos recalculados"); navegarParaListaDeInsumos() }} /> : null}
      <Layout
        contentWidth={abaAtiva === "nutricao" || abaAtiva === "alergenicos" ? 960 : 640}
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
                {abaAtiva === "cadastro" ? (
                  <CamposCadastroInsumo
                    control={control}
                    statusDe={statusDe}
                    categorias={categorias}
                    novaCategoria={novaCategoria}
                    erroCategoria={erroCategoria}
                    aoAbrirNovaCategoria={() => setNovaCategoria("")}
                    aoMudarNovaCategoria={setNovaCategoria}
                    aoCriarCategoria={() => void criarCategoria()}
                    aoCancelarCategoria={() => setNovaCategoria(null)}
                  />
                ) : null}
                {abaAtiva === "embalagem" ? (
                  <CamposEmbalagemInsumo control={control} statusDe={statusDe} custoPrevisto={custoPrevisto} />
                ) : null}
                {abaAtiva === "preparo" ? <CamposPreparoInsumo control={control} statusDe={statusDe} /> : null}
                {insumoId && abaAtiva === "nutricao" && conteudoNutricao ? conteudoNutricao : null}
                {insumoId && abaAtiva === "alergenicos" && conteudoAlergenicos ? conteudoAlergenicos : null}
                {insumoId && abaAtiva === "ajustes" && conteudoAjustes ? conteudoAjustes : null}
                {insumoId && abaAtiva === "historico" && conteudoHistorico ? conteudoHistorico : null}
              </AbasDeFormulario>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} hAlign="end">
              {insumoId ? <Button label="Excluir insumo" variant="destructive" isDisabled={isSubmitting || excluindo} onClick={() => setConfirmandoExclusao(true)} /> : null}
              <Button label="Cancelar" variant="secondary" href="/insumos" isDisabled={excluindo} />
              <Button label="Salvar insumo" type="submit" variant="primary" isLoading={isSubmitting} isDisabled={excluindo} />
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
