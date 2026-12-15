"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"

import { formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { ErroApi, postar } from "@/lib/http/cliente"

type ItemContagem = {
  id: string
  nome: string
  unidade: "G" | "ML" | "UN" | string
  exigeValidade: boolean
  saldoAtual: string
  minimoAtual: string
  minimoSugerido: string
}

type Linha = { saldo: string; minimo: string; validade: string }

/**
 * Contagem inicial em lote (#197): saldo, validade opcional e mínimo sugerido pelo consumo da semana.
 * Ativa o módulo Estoque ao salvar. Pode ser pulada e retomada depois.
 */
export function ContagemInicialEstoque({
  itens,
  estoqueAtivo,
}: {
  itens: ItemContagem[]
  estoqueAtivo: boolean
}) {
  const router = useRouter()
  const inicial = useMemo(
    () =>
      Object.fromEntries(
        itens.map((item) => [
          item.id,
          {
            saldo: Number(item.saldoAtual) > 0 ? item.saldoAtual : "",
            minimo: Number(item.minimoSugerido) > 0 ? item.minimoSugerido : item.minimoAtual,
            validade: "",
          },
        ]),
      ) as Record<string, Linha>,
    [itens],
  )
  const [linhas, setLinhas] = useState(inicial)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function alterar(id: string, campo: keyof Linha, valor: string) {
    setLinhas((atual) => ({ ...atual, [id]: { ...atual[id], [campo]: valor } }))
  }

  async function salvar() {
    setEnviando(true)
    setErro(null)
    try {
      const payload = itens
        .map((item) => {
          const linha = linhas[item.id]
          if (!linha) return null
          const saldoInformado = linha.saldo.trim()
          const minimoInformado = linha.minimo.trim()
          if (!saldoInformado && !minimoInformado && !linha.validade.trim()) return null
          return {
            insumoId: item.id,
            // Sem saldo digitado, mantém o atual (só mínimo/validade).
            saldo: saldoInformado || item.saldoAtual || "0",
            ...(minimoInformado ? { minimo: minimoInformado } : {}),
            ...(linha.validade.trim() ? { validade: linha.validade.trim() } : {}),
          }
        })
        .filter(Boolean)
      if (payload.length === 0) {
        setErro("Informe o saldo de pelo menos um insumo.")
        setEnviando(false)
        return
      }
      await postar("/api/v1/estoque/contagem-inicial", { itens: payload })
      router.push("/estoque")
      router.refresh()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível salvar a contagem.")
      setEnviando(false)
    }
  }

  if (itens.length === 0) {
    return (
      <EmptyState
        title="Nenhum insumo em receitas"
        description="Cadastre receitas com insumos para contar o estoque inicial."
        actions={<Button label="Ir para receitas" href="/receitas" variant="primary" size="lg" />}
      />
    )
  }

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1}>Contar o estoque</Heading>
        <Text color="secondary">
          Informe o saldo atual dos insumos das suas receitas. O mínimo sugerido usa o consumo da semana.
          {estoqueAtivo ? " O módulo Estoque já está ligado." : " Ao salvar, o módulo Estoque é ligado."}
        </Text>
      </VStack>

      {erro ? <Banner status="error" title="Contagem não salva" description={erro} collapsible={false} /> : null}

      <VStack gap={4}>
        {itens.map((item) => {
          const linha = linhas[item.id]
          const unidade = (item.unidade === "G" || item.unidade === "ML" || item.unidade === "UN"
            ? item.unidade
            : "UN") as "G" | "ML" | "UN"
          return (
            <VStack key={item.id} gap={2}>
              <Text weight="semibold">{item.nome}</Text>
              <Text color="secondary" type="supporting">
                Saldo atual {formatarQuantidade(Number(item.saldoAtual), unidade)}
                {Number(item.minimoSugerido) > 0
                  ? ` · mínimo sugerido ${formatarQuantidade(Number(item.minimoSugerido), unidade)}`
                  : ""}
              </Text>
              <HStack gap={3} wrap="wrap" vAlign="end">
                <TextInput
                  label="Saldo"
                  value={linha?.saldo ?? ""}
                  onChange={(valor) => alterar(item.id, "saldo", valor)}
                  inputMode="decimal"
                />
                <TextInput
                  label="Estoque mínimo"
                  value={linha?.minimo ?? ""}
                  onChange={(valor) => alterar(item.id, "minimo", valor)}
                  inputMode="decimal"
                />
                {item.exigeValidade ? (
                  <DateInput
                    label="Validade"
                    value={(linha?.validade || undefined) as `${number}${number}${number}${number}-${number}${number}-${number}${number}` | undefined}
                    onChange={(valor) => alterar(item.id, "validade", valor ?? "")}
                    presentation="adaptive-bottom-sheet"
                  />
                ) : null}
              </HStack>
            </VStack>
          )
        })}
      </VStack>

      <HStack gap={2} wrap="wrap">
        <Button
          label="Salvar contagem e ativar Estoque"
          variant="primary"
          size="lg"
          isLoading={enviando}
          isDisabled={enviando}
          onClick={() => void salvar()}
        />
        <Button label="Pular por agora" variant="secondary" size="lg" href="/hoje" />
      </HStack>
    </VStack>
  )
}
