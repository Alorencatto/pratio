"use client"

import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { sugestaoDeLoteDaProducao } from "@/lib/domain/lotes-estoque"
import { aplicarParcial, postar } from "@/lib/http/cliente"
import type { PeriodoDaRequisicao } from "@/lib/schemas/producao"
import type { OrdemDeProducaoData } from "@/lib/services/ordens-producao"

const ROTA = "/api/v1/producao/ordens"
const ROTULOS = { ABERTA: "Aberta", EM_ANDAMENTO: "Em andamento", CONCLUIDA: "Concluída" }

function lotesSugeridos(ordem: OrdemDeProducaoData): Record<string, DadosDoLote> {
  let sequencia = 0
  const sugeridos: Record<string, DadosDoLote> = {}
  for (const item of ordem.itens) {
    if (!item.estocavel) continue
    sequencia += 1
    sugeridos[item.id] = sugestaoDeLoteDaProducao({
      data: ordem.data,
      sequencia,
      validadeDias: item.validadeDias,
    })
  }
  return sugeridos
}

export function OrdemDoDia({ inicial, periodo, podeGerar }: {
  inicial: OrdemDeProducaoData | null
  periodo: PeriodoDaRequisicao
  podeGerar: boolean
}) {
  const [ordem, setOrdem] = useState(inicial)
  const [lotes, setLotes] = useState<Record<string, DadosDoLote>>(() => (inicial ? lotesSugeridos(inicial) : {}))
  const [edicoes, setEdicoes] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [erro, setErro] = useState("")
  const encerrada = ordem?.status === "CONCLUIDA"
  const quantidade = (item: OrdemDeProducaoData["itens"][number]) => edicoes[item.id] ?? String(item.qtdeProduzida)
  const valido = ordem?.itens.every((item) => /^\d+$/.test(quantidade(item)) && Number(quantidade(item)) <= 2147483647)
  const validadeFaltando = ordem?.itens.some(
    (item) =>
      item.estocavel
      && item.exigeValidade
      && Number(quantidade(item)) > 0
      && !lotes[item.id]?.validade,
  )

  async function executar(acao: () => Promise<OrdemDeProducaoData>) {
    setOcupado(true)
    setErro("")
    try {
      const atualizada = await acao()
      setOrdem(atualizada)
      setLotes(lotesSugeridos(atualizada))
      setEdicoes({})
      setConfirmando(false)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar a ordem.")
    } finally {
      setOcupado(false)
    }
  }

  function salvar(concluir: boolean) {
    if (!ordem || !valido || ocupado) return
    if (concluir && validadeFaltando) {
      setErro("Informe a validade dos produtos que exigem lote com validade.")
      return
    }
    return executar(() => aplicarParcial(`${ROTA}/${ordem.id}/itens`, {
      concluir, itens: ordem.itens.map((item) => ({ id: item.id, quantidade: Number(quantidade(item)), ...(concluir && item.estocavel && Number(quantidade(item)) > 0 ? lotes[item.id] : {}) })),
    }))
  }

  return (
    <VStack gap={3}>
      <Heading level={2}>Ordem de produção do dia</Heading>
      {erro ? <Banner title={erro} status="error" collapsible={false} /> : null}
      {!ordem ? (
        <VStack gap={2}>
          <Text color="secondary">A ordem registra os produtos e suas fichas técnicas no momento da geração.</Text>
          <HStack>
            <Button label="Gerar ordem de produção" isDisabled={!podeGerar} isLoading={ocupado} onClick={() => {
              void executar(() => postar(ROTA, { data: periodo.de, incluirPendentes: periodo.incluirPendentes }))
            }} />
          </HStack>
        </VStack>
      ) : (
        <VStack gap={3}>
          <Text color="secondary">{ROTULOS[ordem.status]}</Text>
          {ordem.itens.map((item) => (
            <HStack key={item.id} gap={3} wrap="wrap" vAlign="center">
              <Text>{item.nome} · {item.qtdePlanejada} planejada(s)</Text>
              {encerrada ? <Text>{item.qtdeProduzida} produzida(s)</Text> : (
                <TextInput
                  label={`Quantidade produzida de ${item.nome}`}
                  inputMode="numeric"
                  value={quantidade(item)}
                  isDisabled={ocupado || confirmando}
                  onChange={(valor) => setEdicoes((atuais) => ({ ...atuais, [item.id]: valor }))}
                />
              )}
              {!encerrada && item.estocavel && Number(quantidade(item)) > 0 ? (
                <CamposDoLote dados={lotes[item.id] ?? {}} item={item.nome} ocupado={ocupado || confirmando}
                  aoAlterar={(dados) => setLotes((atuais) => ({ ...atuais, [item.id]: { ...atuais[item.id], ...dados } }))} />
              ) : null}
            </HStack>
          ))}
          {confirmando ? (
            <Banner
              status="warning"
              title="Confirmar conclusão"
              description="A conclusão encerra a edição e desconta os insumos e embalagens das quantidades produzidas."
              collapsible={false}
            />
          ) : null}
          {!encerrada ? (
            <HStack gap={2} wrap="wrap">
              <Button
                label={confirmando ? "Cancelar" : "Salvar produção"}
                variant="secondary"
                isDisabled={ocupado || (!confirmando && !valido)}
                onClick={() => { if (confirmando) setConfirmando(false); else void salvar(false) }}
              />
              <Button
                label={confirmando ? "Confirmar baixa e concluir" : "Concluir produção"}
                isDisabled={!valido}
                isLoading={ocupado}
                onClick={() => { if (confirmando) void salvar(true); else setConfirmando(true) }}
              />
            </HStack>
          ) : null}
        </VStack>
      )}
    </VStack>
  )
}
