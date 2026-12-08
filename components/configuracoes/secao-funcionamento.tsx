"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Switch } from "@astryxdesign/core/Switch"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRef, useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { formatarDataBr } from "@/lib/domain/formatacao"
import { atualizar, ErroApi, excluir, postar } from "@/lib/http/cliente"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

const DIAS = [
  { valor: 0, label: "Domingo" },
  { valor: 1, label: "Segunda" },
  { valor: 2, label: "Terça" },
  { valor: 3, label: "Quarta" },
  { valor: 4, label: "Quinta" },
  { valor: 5, label: "Sexta" },
  { valor: 6, label: "Sábado" },
]

type Bloqueio = { id: string; inicio: string; fim: string; motivo: string }

export function SecaoFuncionamento({
  inicial,
}: {
  inicial: { diasFuncionamento: number[]; capacidadePedidosDia: number | null; capacidadeUnidadesDia: number | null; bloqueios: Bloqueio[] }
}) {
  const [dias, setDias] = useState(inicial.diasFuncionamento)
  const [pedidos, setPedidos] = useState<number | undefined>(inicial.capacidadePedidosDia ?? undefined)
  const [unidades, setUnidades] = useState<number | undefined>(inicial.capacidadeUnidadesDia ?? undefined)
  const pedidosRef = useRef(pedidos)
  const unidadesRef = useRef(unidades)
  const [bloqueios, setBloqueios] = useState(inicial.bloqueios)
  const [inicio, setInicio] = useState("")
  const [fim, setFim] = useState("")
  const [motivo, setMotivo] = useState("")
  const [erro, setErro] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState<Bloqueio | null>(null)

  async function salvar() {
    if (pedidosRef.current !== undefined && pedidosRef.current < 1) {
      setErro("Informe um limite de pedidos por dia maior que zero, ou deixe vazio.")
      return
    }
    if (unidadesRef.current !== undefined && unidadesRef.current < 1) {
      setErro("Informe um limite de unidades por dia maior que zero, ou deixe vazio.")
      return
    }
    setSalvando(true)
    setErro("")
    try {
      const salvo = await atualizar<typeof inicial>("/api/v1/agenda/funcionamento", {
        diasFuncionamento: dias,
        capacidadePedidosDia: pedidosRef.current ?? null,
        capacidadeUnidadesDia: unidadesRef.current ?? null,
      })
      setDias(salvo.diasFuncionamento)
      setPedidos(salvo.capacidadePedidosDia ?? undefined)
      setUnidades(salvo.capacidadeUnidadesDia ?? undefined)
      pedidosRef.current = salvo.capacidadePedidosDia ?? undefined
      unidadesRef.current = salvo.capacidadeUnidadesDia ?? undefined
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível salvar o funcionamento.")
    } finally {
      setSalvando(false)
    }
  }

  async function adicionar() {
    setErro("")
    try {
      const criado = await postar<Bloqueio>("/api/v1/agenda/bloqueios", { inicio, fim, motivo })
      setBloqueios((atuais) => [...atuais, criado])
      setInicio("")
      setFim("")
      setMotivo("")
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível criar o bloqueio.")
    }
  }

  async function confirmarExclusao() {
    if (!excluindo) return
    try {
      await excluir(`/api/v1/agenda/bloqueios/${excluindo.id}`)
      setBloqueios((atuais) => atuais.filter((bloqueio) => bloqueio.id !== excluindo.id))
      setExcluindo(null)
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível excluir o bloqueio.")
    }
  }

  return (
    <VStack gap={4}>
      <Heading level={2}>Funcionamento</Heading>
      <Text color="secondary">Marque os dias da semana e, se quiser, o teto de pedidos ou de unidades. Capacidade vazia significa sem teto.</Text>
      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      <VStack gap={2}>
        {DIAS.map((dia) => (
          <Switch
            key={dia.valor}
            label={dia.label}
            value={dias.includes(dia.valor)}
            onChange={(ligado) => setDias((atuais) => ligado ? [...atuais, dia.valor] : atuais.filter((item) => item !== dia.valor))}
          />
        ))}
      </VStack>
      <HStack gap={3} wrap="wrap">
        <NumberInput
          label="Pedidos por dia"
          value={pedidos}
          hasClear
          status={pedidos !== undefined && pedidos < 1 ? { type: "error", message: "Informe um número maior que zero." } : undefined}
          onChange={(valor) => {
            pedidosRef.current = valor ?? undefined
            setPedidos(valor ?? undefined)
          }}
        />
        <NumberInput
          label="Unidades por dia"
          value={unidades}
          hasClear
          status={unidades !== undefined && unidades < 1 ? { type: "error", message: "Informe um número maior que zero." } : undefined}
          onChange={(valor) => {
            unidadesRef.current = valor ?? undefined
            setUnidades(valor ?? undefined)
          }}
        />
      </HStack>
      <Button label="Salvar funcionamento" variant="primary" isLoading={salvando} onClick={() => void salvar()} />
      <Heading level={2}>Bloqueios</Heading>
      <HStack gap={3} wrap="wrap">
        <DateInput label="Início" value={(inicio || undefined) as DataAstryx | undefined} onChange={(valor) => setInicio(valor ?? "")} presentation="adaptive-bottom-sheet" />
        <DateInput label="Fim" value={(fim || undefined) as DataAstryx | undefined} onChange={(valor) => setFim(valor ?? "")} presentation="adaptive-bottom-sheet" />
        <TextInput label="Motivo" value={motivo} onChange={setMotivo} />
      </HStack>
      <Button label="Adicionar bloqueio" variant="secondary" onClick={() => void adicionar()} />
      {bloqueios.length ? (
        <List hasDividers>
          {bloqueios.map((bloqueio) => (
            <ListItem
              key={bloqueio.id}
              label={bloqueio.motivo}
              description={`${formatarDataBr(bloqueio.inicio)} a ${formatarDataBr(bloqueio.fim)}`}
              onClick={() => setExcluindo(bloqueio)}
            />
          ))}
        </List>
      ) : <Text color="secondary">Nenhum bloqueio cadastrado.</Text>}
      <ConfirmacaoDestrutiva
        aberta={Boolean(excluindo)}
        aoFechar={() => setExcluindo(null)}
        titulo="Excluir bloqueio"
        descricao={excluindo ? `O intervalo ${formatarDataBr(excluindo.inicio)} a ${formatarDataBr(excluindo.fim)} volta a ficar disponível.` : ""}
        rotuloAcao="Excluir"
        aoConfirmar={() => void confirmarExclusao()}
      />
    </VStack>
  )
}
