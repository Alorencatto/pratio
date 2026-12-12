"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"

import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"
import { errosDaApi, idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import { normalizarDocumento } from "@/lib/domain/cliente"
import { mascaraCpfCnpj, mascaraTelefoneBR } from "@/lib/domain/mascaras"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"
import { atualizar, postar } from "@/lib/http/cliente"

import { EditorDeEnderecos, type EnderecoFormulario } from "./editor-de-enderecos"

export interface InicialClienteFormulario {
  id: string
  nome: string
  telefone: string
  email: string | null
  documento: string | null
  observacoes: string | null
  origem: "VITRINE" | "MANUAL" | "WHATSAPP" | "INDICACAO" | "IFOOD"
  tags: string[]
  consentimentoLgpdEm: string | Date | null
  aceitaMarketing: boolean
  ativo: boolean
  enderecos: {
    id: string
    apelido: string | null
    cep: string | null
    logradouro: string
    numero: string | null
    complemento: string | null
    bairro: string
    cidade: string
    uf: string
    referencia: string | null
    padrao: boolean
  }[]
}

const ENDERECO_VAZIO = (padrao: boolean): EnderecoFormulario => ({
  apelido: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "SP",
  referencia: "",
  padrao,
})

export function FormularioCliente({ inicial }: { inicial?: InicialClienteFormulario }) {
  const router = useRouter()
  const showToast = useToast()
  const editando = Boolean(inicial)

  const [nome, setNome] = useState(inicial?.nome ?? "")
  const [telefone, setTelefone] = useState(inicial?.telefone ? mascaraTelefoneBR(inicial.telefone) : "")
  const [email, setEmail] = useState(inicial?.email ?? "")
  const [documento, setDocumento] = useState(inicial?.documento ? mascaraCpfCnpj(inicial.documento) : "")
  const [origem, setOrigem] = useState(inicial?.origem ?? "MANUAL")
  const [tagsTexto, setTagsTexto] = useState(inicial?.tags.join(", ") ?? "")
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? "")
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true)
  const [consentimentoLgpd, setConsentimentoLgpd] = useState(Boolean(inicial?.consentimentoLgpdEm))
  const [alterouConsentimento, setAlterouConsentimento] = useState(false)
  const [aceitaMarketing, setAceitaMarketing] = useState(inicial?.aceitaMarketing ?? false)
  const [enderecos, setEnderecos] = useState<EnderecoFormulario[]>(
    inicial?.enderecos.map((e) => ({
      id: e.id,
      apelido: e.apelido ?? "",
      cep: e.cep ?? "",
      logradouro: e.logradouro,
      numero: e.numero ?? "",
      complemento: e.complemento ?? "",
      bairro: e.bairro,
      cidade: e.cidade,
      uf: e.uf,
      referencia: e.referencia ?? "",
      padrao: e.padrao,
    })) ?? [],
  )
  const [erro, setErro] = useState("")
  const [erros, setErros] = useState<ErroDeCampo[]>([])
  const [salvando, setSalvando] = useState(false)
  const [abaAtiva, setAbaAtiva] = useState("dados")

  function limparErro(campo: string) {
    setErros((atuais) => atuais.filter((e) => e.campo !== campo))
  }

  function atualizarEndereco(indice: number, campo: keyof EnderecoFormulario, valor: string | boolean) {
    setEnderecos((lista) =>
      lista.map((item, i) => {
        if (campo === "padrao" && valor === true) return { ...item, padrao: i === indice }
        return i === indice ? { ...item, [campo]: valor } : item
      }),
    )
  }

  function adicionarEndereco() {
    setEnderecos((lista) => [...lista, ENDERECO_VAZIO(lista.length === 0)])
  }

  function removerEndereco(indice: number) {
    setEnderecos((lista) => {
      const restante = lista.filter((_, i) => i !== indice)
      if (restante.length > 0 && !restante.some((e) => e.padrao)) {
        restante[0] = { ...restante[0], padrao: true }
      }
      return restante
    })
  }

  async function salvar() {
    setErro("")
    const locais: ErroDeCampo[] = []
    if (nome.trim().length < 2) locais.push({ campo: "nome", mensagem: "Informe o nome do cliente, com pelo menos 2 letras." })
    else if (nome.trim().length > 80) locais.push({ campo: "nome", mensagem: "O nome pode ter no máximo 80 caracteres." })
    if (!normalizarTelefoneBR(telefone)) locais.push({ campo: "telefone", mensagem: "Informe um telefone válido com DDD, ex.: (11) 99999-0000." })
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) locais.push({ campo: "email", mensagem: "Informe um e-mail válido." })
    if (documento.trim() && !normalizarDocumento(documento)) locais.push({ campo: "documento", mensagem: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido." })
    if (locais.length > 0) {
      setErros(locais)
      setAbaAtiva("dados")
      return
    }
    setErros([])
    setSalvando(true)
    try {
      const tags = tagsTexto.split(",").map((t) => t.trim()).filter(Boolean)
      const payload = {
        nome,
        telefone,
        email: email.trim() || null,
        documento: documento.trim() || null,
        origem,
        tags,
        observacoes: observacoes.trim() || null,
        aceitaMarketing,
        ...(editando ? { ativo } : {}),
        ...(alterouConsentimento || (!editando && consentimentoLgpd) ? { consentimentoLgpd } : {}),
        enderecos: enderecos.map((e) => ({
          ...(e.id ? { id: e.id } : {}),
          apelido: e.apelido.trim() || null,
          cep: e.cep.trim() || null,
          logradouro: e.logradouro,
          numero: e.numero.trim() || null,
          complemento: e.complemento.trim() || null,
          bairro: e.bairro,
          cidade: e.cidade,
          uf: e.uf,
          referencia: e.referencia.trim() || null,
          padrao: e.padrao,
        })),
      }
      if (inicial) {
        await atualizar(`/api/v1/clientes/${inicial.id}`, payload)
        showToast({ body: "Cliente atualizado", uniqueID: "cliente-salvo" })
        router.push(`/clientes/${inicial.id}`)
      } else {
        const criado = await postar<{ id: string }>("/api/v1/clientes", payload)
        showToast({ body: "Cliente cadastrado", uniqueID: "cliente-salvo" })
        router.push(`/clientes/${criado.id}`)
      }
      router.refresh()
    } catch (e) {
      const resultado = errosDaApi(e, () => undefined, { TELEFONE_EM_USO: "telefone" })
      setErros(resultado.erros)
      setErro(resultado.geral)
      if (resultado.erros.some((item) => ["nome", "telefone", "email", "documento"].includes(item.campo))) {
        setAbaAtiva("dados")
      }
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Layout
      contentWidth={960}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={1}>{editando ? "Editar cliente" : "Novo cliente"}</Heading>
            <Button label="Voltar" variant="secondary" href={inicial ? `/clientes/${inicial.id}` : "/clientes"} />
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erros.length || erro ? <ResumoDeErros erros={erros} geral={erro} /> : null}
            <AbasDeFormulario
              abas={[
                { id: "dados", label: "Dados do cliente" },
                { id: "enderecos", label: "Endereços" },
                { id: "consentimentos", label: "Consentimentos" },
              ]}
              ativa={abaAtiva}
              aoMudar={setAbaAtiva}
            >
              {abaAtiva === "dados" ? (
                <Card>
                  <VStack gap={3}>
                    <Heading level={2}>Dados principais</Heading>
                    <TextInput id={idDoCampo("nome")} label="Nome" value={nome} onChange={(v) => { setNome(v); limparErro("nome") }} isRequired status={statusDoCampo(erros, "nome")} />
                    <TextInput id={idDoCampo("telefone")} label="Telefone com DDD" type="tel" value={telefone} onChange={(v) => { setTelefone(mascaraTelefoneBR(v)); limparErro("telefone") }} isRequired placeholder="(11) 99999-0000" status={statusDoCampo(erros, "telefone")} />
                    <HStack gap={3} wrap="wrap">
                      <TextInput id={idDoCampo("email")} label="E-mail" type="email" value={email} onChange={(v) => { setEmail(v); limparErro("email") }} status={statusDoCampo(erros, "email")} />
                      <TextInput id={idDoCampo("documento")} label="CPF ou CNPJ (opcional)" value={documento} onChange={(v) => { setDocumento(mascaraCpfCnpj(v)); limparErro("documento") }} placeholder="000.000.000-00" status={statusDoCampo(erros, "documento")} />
                      <Selector
                        label="Origem"
                        value={origem}
                        onChange={(v) => v && setOrigem(v as "VITRINE" | "MANUAL" | "WHATSAPP" | "INDICACAO" | "IFOOD")}
                        options={[
                          { value: "MANUAL", label: "Manual" },
                          { value: "WHATSAPP", label: "WhatsApp" },
                          { value: "INDICACAO", label: "Indicação" },
                          { value: "VITRINE", label: "Vitrine" },
                          { value: "IFOOD", label: "iFood" },
                        ]}
                      />
                    </HStack>
                    <TextInput label="Tags (separadas por vírgula)" value={tagsTexto} onChange={setTagsTexto} placeholder="Ex.: VIP, Fit, Sem lactose" />
                    <TextArea label="Observações internas" description="Visível apenas para a equipe." value={observacoes} onChange={setObservacoes} maxLength={1000} />
                    {editando ? <Switch label="Cliente ativo" value={ativo} onChange={setAtivo} /> : null}
                  </VStack>
                </Card>
              ) : null}
              {abaAtiva === "enderecos" ? (
                <EditorDeEnderecos
                  enderecos={enderecos}
                  onAdicionar={adicionarEndereco}
                  onAtualizar={atualizarEndereco}
                  onRemover={removerEndereco}
                />
              ) : null}
              {abaAtiva === "consentimentos" ? (
                <Card>
                  <VStack gap={3}>
                    <Heading level={2}>Consentimento LGPD e marketing</Heading>
                    <Text type="supporting">
                      Marque apenas quando o cliente tiver autorizado expressamente. Não assuma aceite implícito em cadastros manuais.
                    </Text>
                    <CheckboxInput
                      label="Cliente autorizou o uso dos dados para pedidos e atendimento (LGPD)"
                      value={consentimentoLgpd}
                      onChange={(v) => { setConsentimentoLgpd(v); setAlterouConsentimento(true) }}
                    />
                    <CheckboxInput
                      label="Cliente aceita receber novidades e cardápios (opt-in de marketing)"
                      value={aceitaMarketing}
                      onChange={setAceitaMarketing}
                    />
                  </VStack>
                </Card>
              ) : null}
            </AbasDeFormulario>

            <HStack gap={3}>
              <Button label={editando ? "Salvar alterações" : "Cadastrar cliente"} variant="primary" isLoading={salvando} onClick={() => void salvar()} />
              <Button label="Cancelar" variant="secondary" href={inicial ? `/clientes/${inicial.id}` : "/clientes"} />
            </HStack>
          </VStack>
        </LayoutContent>
      }
    />
  )
}
