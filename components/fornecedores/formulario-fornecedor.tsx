"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "@astryxdesign/core/Layout"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { useState } from "react"

import { errosDaApi, idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import type { FornecedorParaLista } from "@/lib/domain/fornecedores"
import { postar } from "@/lib/http/cliente"
import { esquemaFornecedor, type DadosFornecedor } from "@/lib/schemas/fornecedor"

export function FormularioFornecedor({ inicial }: { inicial?: FornecedorParaLista }) {
  const router = useRouter()
  const showToast = useToast()
  const editando = Boolean(inicial)
  const [errosApi, setErrosApi] = useState<ErroDeCampo[]>([])
  const [geral, setGeral] = useState("")
  const [confirmacao, setConfirmacao] = useState(false)
  const [dadosPendentes, setDadosPendentes] = useState<DadosFornecedor | null>(null)
  const { control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<DadosFornecedor>({
    resolver: zodResolver(esquemaFornecedor),
    defaultValues: {
      nome: inicial?.nome ?? "",
      telefone: inicial?.telefone ?? "",
      observacoes: inicial?.observacoes ?? "",
      ativo: inicial?.ativo ?? true,
    },
  })

  const erros = [
    ...Object.entries(errors).flatMap(([campo, erro]) => erro?.message ? [{ campo, mensagem: String(erro.message) }] : []),
    ...errosApi.filter((erro) => !Object.hasOwn(errors, erro.campo)),
  ]

  async function salvar(dados: DadosFornecedor) {
    setErrosApi([])
    setGeral("")
    try {
      await postar(`/api/v1/fornecedores`, inicial ? { id: inicial.id, ...dados } : dados)
      showToast({ body: editando ? "Fornecedor atualizado" : "Fornecedor cadastrado", uniqueID: "fornecedor-salvo" })
      router.push("/fornecedores")
      router.refresh()
    } catch (erro) {
      const resultado = errosDaApi(erro, () => undefined, { NOME_EM_USO: "nome" })
      resultado.erros.forEach((item) => setError(item.campo as keyof DadosFornecedor, { type: "server", message: item.mensagem }))
      setErrosApi(resultado.erros)
      setGeral(resultado.geral)
    }
  }

  function solicitarSalvamento(dados: DadosFornecedor) {
    if (inicial?.ativo && !dados.ativo) {
      setDadosPendentes(dados)
      setConfirmacao(true)
      return
    }
    void salvar(dados)
  }

  const titulo = editando ? "Editar fornecedor" : "Novo fornecedor"

  return (
    <form onSubmit={handleSubmit(solicitarSalvamento)} noValidate>
      <ConfirmacaoDestrutiva aberta={confirmacao} aoFechar={() => setConfirmacao(false)}
        titulo="Desativar fornecedor?"
        descricao="O fornecedor deixará de aparecer nas seleções e permanecerá no histórico. Ele poderá ser reativado depois."
        rotuloAcao="Desativar fornecedor"
        aoConfirmar={async () => {
          setConfirmacao(false)
          if (dadosPendentes) await salvar(dadosPendentes)
        }} />
      <Layout
        contentWidth={640}
        header={
          <LayoutHeader hasDivider>
            <HStack gap={3} vAlign="center">
              <Button label="Voltar" variant="ghost" href="/fornecedores" />
              <Heading level={1}>{titulo}</Heading>
            </HStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent role="main">
            <VStack gap={5}>
              <ResumoDeErros erros={erros} geral={geral} />
              <Controller
                control={control}
                name="nome"
                render={({ field }) => <TextInput id={idDoCampo("nome")} label="Nome do fornecedor" value={field.value} onChange={field.onChange} isRequired status={statusDoCampo(erros, "nome")} />}
              />
              <Controller
                control={control}
                name="telefone"
                render={({ field }) => <TextInput id={idDoCampo("telefone")} label="Telefone" value={field.value} onChange={field.onChange} isOptional inputMode="tel" status={statusDoCampo(erros, "telefone")} />}
              />
              <Controller
                control={control}
                name="observacoes"
                render={({ field }) => <TextArea id={idDoCampo("observacoes")} label="Observações" value={field.value} onChange={field.onChange} isOptional rows={5} maxLength={500} status={statusDoCampo(erros, "observacoes")} />}
              />
              <Controller
                control={control}
                name="ativo"
                render={({ field }) => <Switch label="Fornecedor ativo" description="Fornecedores inativos deixam de aparecer nas seleções, mas permanecem no histórico." value={field.value} onChange={field.onChange} />}
              />
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} hAlign="end">
              {inicial?.ativo ? <Button label="Desativar fornecedor" variant="destructive"
                isDisabled={isSubmitting}
                onClick={() => void handleSubmit((dados) => solicitarSalvamento({ ...dados, ativo: false }))()} /> : null}
              <Button label="Cancelar" variant="secondary" href="/fornecedores" />
              <Button label={editando ? "Salvar alterações" : "Cadastrar fornecedor"} type="submit" variant="primary" isLoading={isSubmitting} />
            </HStack>
          </LayoutFooter>
        }
      />
    </form>
  )
}
