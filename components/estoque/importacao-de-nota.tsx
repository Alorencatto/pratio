"use client"

import { useEffect, useMemo, useState, type ComponentProps } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { FileInput } from "@astryxdesign/core/FileInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import type { ISODateString } from "@/lib/domain/datas"
import type { ResumoRascunhoCompra } from "@/lib/domain/rascunho-compra"
import { sugerirFornecedorDaNota } from "@/lib/domain/nota-de-compra"
import { LIMITE_FOTO_ROTULO } from "@/lib/domain/rotulo-importado"
import { formatarReais } from "@/lib/domain/rotulos"
import { postar } from "@/lib/http/cliente"
import type { RespostaNotaIA } from "@/lib/integrations/ia/contratos"
import type { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import type { registrarCompra } from "@/lib/services/compras-registradas"
import { LinhaDaRevisaoDaNota } from "./linha-da-revisao-da-nota"
import {
  centavosDaNota,
  montarLinhasDaNota,
  montarLinhasDoRascunho,
  type LinhaRevisao,
} from "./revisao-da-nota"

type Insumo = Awaited<ReturnType<typeof listarEstoqueDeInsumos>>["itens"][number]
type Resultado = Awaited<ReturnType<typeof registrarCompra>>

/** RF-806: revisão humana da foto da nota antes de entrar no estoque. */
export function ImportacaoDeNota({
  hoje,
  fornecedores,
  insumos,
  rascunhoId: rascunhoIdInicial,
  aoConcluir,
  aoCancelar,
}: {
  hoje: ISODateString
  fornecedores: { id: string; nome: string }[]
  insumos: Insumo[]
  rascunhoId?: string
  aoConcluir: (id: string) => void
  aoCancelar: () => void
}) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [foto, setFoto] = useState<File | null>(null)
  const [data, setData] = useState(hoje as NonNullable<ComponentProps<typeof DateInput>["value"]>)
  const [fornecedor, setFornecedor] = useState("")
  const [observacoes, setObservacoes] = useState("")
  const [linhas, setLinhas] = useState<LinhaRevisao[]>([])
  const [chaveCompra, setChaveCompra] = useState<string>()
  const [confirmar, setConfirmar] = useState(false)
  const [propostaPronta, setPropostaPronta] = useState(false)
  const [rascunhoId, setRascunhoId] = useState(rascunhoIdInicial)
  const insumosDisponiveis = useMemo(() => insumos, [insumos])

  useEffect(() => {
    if (!rascunhoIdInicial) return
    let cancelado = false
    async function carregar() {
      setOcupado(true)
      setErro("")
      try {
        const resposta = await fetch(`/api/v1/compras/rascunhos/${rascunhoIdInicial}`)
        const dados = (await resposta.json()) as { rascunho?: ResumoRascunhoCompra; error?: string }
        if (!resposta.ok || !dados.rascunho) {
          if (!cancelado) setErro(dados.error || "Não foi possível abrir o rascunho.")
          return
        }
        if (cancelado) return
        const rascunho = dados.rascunho
        if (rascunho.dataNota) {
          setData(rascunho.dataNota as NonNullable<ComponentProps<typeof DateInput>["value"]>)
        }
        setFornecedor(rascunho.fornecedorId ?? "")
        setObservacoes(
          rascunho.estabelecimento
            ? `Importado da nota: ${rascunho.estabelecimento}`
            : "Importado pelo assistente",
        )
        setLinhas(montarLinhasDoRascunho(rascunho.itens, insumosDisponiveis))
        setPropostaPronta(true)
        setChaveCompra(crypto.randomUUID())
        setRascunhoId(rascunho.id)
        setAviso("Revise as sugestões do assistente antes de confirmar a compra.")
      } catch {
        if (!cancelado) setErro("Falha ao carregar o rascunho.")
      } finally {
        if (!cancelado) setOcupado(false)
      }
    }
    void carregar()
    return () => { cancelado = true }
  }, [rascunhoIdInicial, insumosDisponiveis])

  function alterar(chave: string, parcial: Partial<LinhaRevisao>) {
    setLinhas((atual) => atual.map((linha) => (linha.chave === chave ? { ...linha, ...parcial } : linha)))
  }

  async function lerNota() {
    if (!foto || ocupado) return
    setErro("")
    setAviso("")
    setOcupado(true)
    try {
      const formData = new FormData()
      formData.append("imagem", foto)
      const resposta = await fetch("/api/v1/ia/importar-nota", { method: "POST", body: formData })
      const dados = (await resposta.json()) as { proposta?: RespostaNotaIA; erro?: string }
      if (!resposta.ok || !dados.proposta) {
        setErro(dados.erro || "Não foi possível ler a nota. Tente outra foto.")
        return
      }
      const proposta = dados.proposta
      if (proposta.data) setData(proposta.data as NonNullable<ComponentProps<typeof DateInput>["value"]>)
      setFornecedor(sugerirFornecedorDaNota(proposta.estabelecimento, fornecedores) ?? "")
      setObservacoes(
        proposta.estabelecimento
          ? `Importado da nota: ${proposta.estabelecimento}`
          : "Importado da foto da nota",
      )
      setLinhas(montarLinhasDaNota(proposta, insumosDisponiveis))
      setPropostaPronta(true)
      setChaveCompra(crypto.randomUUID())
      setAviso("Revise os itens antes de confirmar a entrada no estoque.")
    } catch {
      setErro("Falha ao enviar a imagem. Tente novamente.")
    } finally {
      setOcupado(false)
    }
  }

  async function salvar() {
    const id = chaveCompra ?? crypto.randomUUID()
    setChaveCompra(id)
    const itens = linhas.map((linha) => {
      const preco = centavosDaNota(linha.valor)
      if (!preco) throw new Error("Informe um valor total válido para cada item.")
      if (linha.modo === "existente") {
        const insumo = insumosDisponiveis.find((item) => item.id === linha.insumoId)
        if (!insumo) throw new Error("Selecione um insumo para cada linha vinculada.")
        return {
          modo: "existente" as const,
          insumoId: linha.insumoId,
          unidadeBase: insumo.unidadeBase,
          quantidade: linha.quantidade.trim().replace(",", "."),
          precoTotalCentavos: preco,
          atualizaCusto: linha.atualizaCusto,
          validade: linha.validade,
          codigoLote: linha.codigoLote,
          descricaoNota: linha.descricao,
        }
      }
      const embalagemQuantidade = Number(linha.embalagemQuantidade.trim().replace(",", "."))
      const embalagemPreco = centavosDaNota(linha.embalagemPreco)
      if (!Number.isFinite(embalagemQuantidade) || embalagemQuantidade <= 0 || !embalagemPreco) {
        throw new Error(`Informe embalagem e preço para ${linha.nomeNovo}.`)
      }
      return {
        modo: "novo" as const,
        nome: linha.nomeNovo.trim(),
        unidadeEntrada: linha.unidadeEntrada,
        embalagemQuantidade,
        embalagemPrecoCentavos: embalagemPreco,
        quantidade: linha.quantidade.trim().replace(",", "."),
        precoTotalCentavos: preco,
        atualizaCusto: linha.atualizaCusto,
        validade: linha.validade,
        codigoLote: linha.codigoLote,
        descricaoNota: linha.descricao,
      }
    })
    if (itens.some((item) => !item.quantidade || Number(item.quantidade) <= 0)) {
      throw new Error("Informe a quantidade na unidade base para cada item.")
    }
    const resultado = await postar<Resultado>("/api/v1/compras/por-nota", {
      id,
      data,
      fornecedorId: fornecedor || null,
      observacoes,
      rascunhoId,
      itens,
    })
    aoConcluir(resultado.compra.id)
  }

  return (
    <VStack gap={4}>
      <Heading level={2}>Importar foto da nota</Heading>
      <Text>
        Envie uma foto nítida e bem enquadrada do cupom ou da nota. A leitura pode levar até cerca de
        dois minutos em horários de fila. Nada entra no estoque sem a sua confirmação.
      </Text>
      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}

      {!propostaPronta ? (
        <VStack gap={3}>
          <FileInput
            label="Foto da nota"
            description="JPEG, PNG ou WebP, até 5 MB."
            mode="dropzone"
            accept="image/jpeg,image/png,image/webp"
            maxSize={LIMITE_FOTO_ROTULO}
            value={foto}
            onChange={(valor) => setFoto(valor instanceof File ? valor : null)}
            isRequired
            isDisabled={ocupado}
            isLoading={ocupado}
          />
          <HStack gap={3} wrap="wrap">
            <Button
              label={ocupado ? "Lendo nota…" : "Ler nota com IA"}
              variant="primary"
              isDisabled={ocupado || !foto}
              onClick={() => void lerNota()}
            />
            <Button label="Cancelar" variant="secondary" onClick={aoCancelar} isDisabled={ocupado} />
          </HStack>
        </VStack>
      ) : (
        <>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <DateInput label="Data da compra" value={data} onChange={(valor) => valor && setData(valor)} isDisabled={ocupado} />
            <AutocompleteDeReferencia
              label="Fornecedor da compra"
              value={fornecedor}
              onChange={(valor) => setFornecedor(valor ?? "")}
              isDisabled={ocupado}
              options={[
                { value: "", label: "Sem fornecedor" },
                ...fornecedores.map((f) => ({ label: f.nome, value: f.id })),
              ]}
            />
            <TextInput label="Observações da compra" value={observacoes} onChange={setObservacoes} isDisabled={ocupado} />
          </HStack>
          {linhas.map((linha) => (
            <LinhaDaRevisaoDaNota
              key={linha.chave}
              linha={linha}
              insumos={insumosDisponiveis}
              ocupado={ocupado}
              aoAlterar={(parcial) => alterar(linha.chave, parcial)}
              aoVincular={(insumoId) => alterar(linha.chave, { modo: "existente", insumoId, quantidade: "" })}
              aoRemover={() => setLinhas((atual) => atual.filter((item) => item.chave !== linha.chave))}
            />
          ))}
          <Text>
            Total estimado: {formatarReais(linhas.reduce((soma, linha) => soma + (centavosDaNota(linha.valor) ?? 0), 0))}
          </Text>
          <HStack gap={3} wrap="wrap">
            <Button
              label="Lançar compra da nota"
              variant="destructive"
              isDisabled={ocupado || linhas.length === 0}
              onClick={() => setConfirmar(true)}
            />
            <Button label="Cancelar" variant="secondary" isDisabled={ocupado} onClick={aoCancelar} />
          </HStack>
        </>
      )}

      <ConfirmacaoDestrutiva
        aberta={confirmar}
        aoFechar={() => setConfirmar(false)}
        titulo="Registrar compra da nota?"
        descricao="Os insumos novos serão cadastrados e a compra ficará aguardando conferência do recebimento."
        rotuloAcao="Registrar compra"
        carregando={ocupado}
        aoConfirmar={async () => {
          setOcupado(true)
          setErro("")
          try {
            await salvar()
            setConfirmar(false)
          } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível confirmar a compra.")
            setConfirmar(false)
          } finally {
            setOcupado(false)
          }
        }}
      />
    </VStack>
  )
}
