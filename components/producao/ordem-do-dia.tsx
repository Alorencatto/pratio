"use client"

import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { detalhesDeDivergencia, type DetalheDivergencia } from "@/lib/domain/divergencia-de-estoque"
import { sugerirLotesDosItens } from "@/lib/domain/lote-producao"
import { ErroApi, aplicarParcial, postar } from "@/lib/http/cliente"
import type { PeriodoDaRequisicao } from "@/lib/schemas/producao"
import type { LoteDaOrdem, OrdemDeProducaoData } from "@/lib/services/ordens-producao"

import { DialogoDivergencia, type EntradaRapidaDeSaldo } from "./modo-foco/dialogo-divergencia"
import { DialogoEtiquetasDoDia } from "./modo-foco/dialogo-etiquetas-do-dia"

const ROTA = "/api/v1/producao/ordens"
const ROTULOS = { ABERTA: "Aberta", EM_ANDAMENTO: "Em andamento", CONCLUIDA: "Concluída" }

export function OrdemDoDia({ inicial, periodo, podeGerar }: {
  inicial: OrdemDeProducaoData | null
  periodo: PeriodoDaRequisicao
  podeGerar: boolean
}) {
  const [ordem, setOrdem] = useState(inicial)
  const [lotes, setLotes] = useState<Record<string, DadosDoLote>>({})
  const [lotesDoDia, setLotesDoDia] = useState<LoteDaOrdem[]>(inicial?.lotes ?? [])
  const [etiquetasAbertas, setEtiquetasAbertas] = useState(false)
  const [divergencias, setDivergencias] = useState<DetalheDivergencia[]>([])
  const [erroDivergencia, setErroDivergencia] = useState<string | null>(null)
  const [edicoes, setEdicoes] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [erro, setErro] = useState("")
  const encerrada = ordem?.status === "CONCLUIDA"
  const quantidade = (item: OrdemDeProducaoData["itens"][number]) => edicoes[item.id] ?? String(item.qtdeProduzida)
  const valido = ordem?.itens.every((item) => /^\d+$/.test(quantidade(item)) && Number(quantidade(item)) <= 2147483647)
  const faltaValidade = ordem?.itens.some((item) =>
    !encerrada && item.estocavel && Number(quantidade(item)) > 0 && item.exigeValidade && !lotes[item.id]?.validade,
  )

  async function executar(acao: () => Promise<OrdemDeProducaoData>, noDialogo = false) {
    setOcupado(true)
    if (!noDialogo) setErro("")
    try {
      const resultado = await acao()
      setOrdem(resultado)
      setEdicoes({})
      setConfirmando(false)
      setDivergencias([])
      setErroDivergencia(null)
      if (resultado.lotes?.length) {
        setLotesDoDia(resultado.lotes)
        setEtiquetasAbertas(true)
      }
    } catch (falha) {
      if (falha instanceof ErroApi && falha.code === "SALDO_INSUFICIENTE") {
        const detalhes = detalhesDeDivergencia(falha.details)
        if (detalhes.length) {
          setDivergencias(detalhes)
          setConfirmando(false)
          setErroDivergencia(noDialogo ? falha.message : null)
          return
        }
      }
      const mensagem = falha instanceof Error ? falha.message : "Não foi possível atualizar a ordem."
      if (noDialogo) setErroDivergencia(mensagem)
      else setErro(mensagem)
    } finally {
      setOcupado(false)
    }
  }

  function preencherLotesSugeridos() {
    if (!ordem) return
    const sugeridos = sugerirLotesDosItens(
      ordem.data,
      ordem.itens.map((item) => ({
        produtoId: item.produtoId,
        estocavel: item.estocavel,
        validadeDias: item.validadeDias,
        quantidadeProduzida: Number(quantidade(item)),
      })),
    )
    setLotes((atuais) => {
      const proximos = { ...atuais }
      for (const item of ordem.itens) {
        const sugerido = sugeridos[item.produtoId]
        if (sugerido && !proximos[item.id]) proximos[item.id] = sugerido
      }
      return proximos
    })
  }

  function iniciarConclusao() {
    preencherLotesSugeridos()
    setConfirmando(true)
  }

  function atualizar(concluir: boolean, registrarDivergencia = false, noDialogo = false) {
    if (!ordem) return Promise.resolve()
    return executar(() => aplicarParcial(`${ROTA}/${ordem.id}/itens`, {
      concluir,
      ...(concluir && registrarDivergencia ? { registrarDivergencia: true } : {}),
      itens: ordem.itens.map((item) => ({
        id: item.id,
        quantidade: Number(quantidade(item)),
        ...(concluir && item.estocavel && Number(quantidade(item)) > 0 ? lotes[item.id] : {}),
      })),
    }), noDialogo)
  }

  function salvar(concluir: boolean, registrarDivergencia = false) {
    if (!ordem || !valido || ocupado) return
    return atualizar(concluir, registrarDivergencia)
  }

  async function corrigirSaldo(entradas: EntradaRapidaDeSaldo[]) {
    setOcupado(true)
    setErroDivergencia(null)
    try {
      if (!ordem) return
      await executar(() => aplicarParcial(`${ROTA}/${ordem.id}/itens`, {
        concluir: true,
        entradasRapidas: entradas,
        itens: ordem.itens.map((item) => ({
          id: item.id,
          quantidade: Number(quantidade(item)),
          ...(item.estocavel && Number(quantidade(item)) > 0 ? lotes[item.id] : {}),
        })),
      }), true)
    } catch (falha) {
      setErroDivergencia(falha instanceof Error ? falha.message : "Não foi possível corrigir o saldo.")
    } finally {
      setOcupado(false)
    }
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
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text color="secondary">{ROTULOS[ordem.status]}</Text>
            {encerrada && lotesDoDia.length > 0 ? (
              <Button label="Etiquetas do dia" variant="secondary" size="sm" onClick={() => setEtiquetasAbertas(true)} />
            ) : null}
          </HStack>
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
                <CamposDoLote
                  dados={lotes[item.id] ?? {}}
                  item={item.nome}
                  ocupado={ocupado || confirmando}
                  exigirValidade={Boolean(item.exigeValidade)}
                  erroValidade={item.exigeValidade && !lotes[item.id]?.validade ? "Informe a validade para concluir." : undefined}
                  aoAlterar={(dados) => setLotes((atuais) => ({ ...atuais, [item.id]: { ...atuais[item.id], ...dados } }))}
                />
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
                isDisabled={!valido || Boolean(faltaValidade)}
                isLoading={ocupado}
                onClick={() => { if (confirmando) void salvar(true); else iniciarConclusao() }}
              />
            </HStack>
          ) : null}
        </VStack>
      )}

      {divergencias.length > 0 ? (
        <DialogoDivergencia
          key={divergencias.map((item) => `${item.insumoId}:${item.faltante}`).join("|")}
          aberta
          divergencias={divergencias}
          aoFechar={() => { if (!ocupado) setDivergencias([]) }}
          aoRegistrarDivergencia={() => salvar(true, true)}
          aoCorrigirSaldo={corrigirSaldo}
          carregando={ocupado}
          erro={erroDivergencia}
        />
      ) : null}

      {etiquetasAbertas && lotesDoDia.length > 0 ? (
        <DialogoEtiquetasDoDia aberta lotes={lotesDoDia} aoFechar={() => setEtiquetasAbertas(false)} />
      ) : null}
    </VStack>
  )
}
