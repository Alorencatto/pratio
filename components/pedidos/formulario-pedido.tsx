"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { produtoElegivelNoPacote } from "@/lib/domain/pacote"

import { errosDaApi, idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { ResumoDeErros } from "@/components/comuns/resumo-de-erros"
import { produtoDisponivelParaCliente } from "@/lib/domain/produto"
import { atualizar, consultar, postar } from "@/lib/http/cliente"

import { BannerSituacaoDoDia, DialogoAvisosDaAgenda, useAvisosDaAgenda } from "./avisos-da-agenda"
import { ClienteDoPedido, type ClienteDoPedido as Cliente, type EnderecoSalvo } from "./cliente-do-pedido"
import { EntregaDoPedido, type EnderecoDoPedido } from "./entrega-do-pedido"
import { ItensDoPedido } from "./itens-do-pedido"
import { ResumoDoPedido } from "./resumo-do-pedido"
import { calcularTotaisDoPedido, type ItemDoPedido, type ProdutoDoPedido, type TipoDeDesconto } from "./totais-do-pedido"
import { traduzirCampoDoPedido, validarPedido } from "./validacao-pedido"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
interface InicialPedido { cliente: Cliente; itens: ItemDoPedido[]; tipoEntrega: string; dataEntrega: string; janelaInicio?: string | null; janelaFim?: string | null; taxaEntregaCentavos: number; descontoCentavos: number; descontoMotivo: string | null; observacoes: string | null; enderecoEntrega: { logradouro: string; numero?: string; bairro: string; cidade: string; uf: string } | null }

const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }

function enderecoInicial(inicial: InicialPedido | undefined, padrao: EnderecoSalvo | null): EnderecoDoPedido {
  const e = inicial?.enderecoEntrega
  return {
    logradouro: e?.logradouro ?? padrao?.logradouro ?? "",
    numero: e?.numero ?? padrao?.numero ?? "",
    bairro: e?.bairro ?? padrao?.bairro ?? "",
    cidade: e?.cidade ?? padrao?.cidade ?? "",
    uf: e?.uf ?? padrao?.uf ?? "SP",
  }
}

export function FormularioPedido({ produtos, taxaPadrao, inicial, clienteInicial, id, dataPadrao, dataMinima }: { produtos: ProdutoDoPedido[]; taxaPadrao: number; inicial?: InicialPedido; clienteInicial?: Cliente; id?: string; dataPadrao?: string; dataMinima?: string }) {
  const router = useRouter()
  const showToast = useToast()
  const clienteBase = inicial?.cliente ?? clienteInicial ?? null
  const padrao = clienteBase?.enderecos?.find((e) => e.padrao) ?? clienteBase?.enderecos?.[0] ?? clienteBase?.enderecoPadrao ?? null

  const [cliente, setCliente] = useState<Cliente | null>(clienteBase)
  const [enderecosSalvos, setEnderecosSalvos] = useState<EnderecoSalvo[]>(clienteBase?.enderecos ?? (padrao ? [padrao] : []))
  const [itens, setItens] = useState<ItemDoPedido[]>(inicial?.itens ?? [])
  const [tipoEntrega, setTipoEntrega] = useState(inicial?.tipoEntrega ?? "RETIRADA")
  const [dataEntrega, setDataEntrega] = useState(inicial?.dataEntrega ?? dataPadrao ?? hojeLocal())
  const [janela, setJanela] = useState({ inicio: inicial?.janelaInicio ?? "", fim: inicial?.janelaFim ?? "" })
  const [endereco, setEndereco] = useState<EnderecoDoPedido>(enderecoInicial(inicial, padrao))
  const [taxa, setTaxa] = useState(inicial?.taxaEntregaCentavos ?? taxaPadrao)
  const [tipoDesconto, setTipoDesconto] = useState<TipoDeDesconto>("VALOR")
  const [valorDesconto, setValorDesconto] = useState(inicial?.descontoCentavos ?? 0)
  const [descontoMotivo, setDescontoMotivo] = useState(inicial?.descontoMotivo ?? "")
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? "")
  const [confirmar, setConfirmar] = useState(false)
  const [erros, setErros] = useState<ErroDeCampo[]>([])
  const [geral, setGeral] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [pacotes, setPacotes] = useState<{
    id: string
    nome: string
    saldoUnidades: number
    produtoIdsElegiveis: string[]
    categoriaIdsElegiveis: string[]
  }[]>([])
  const [usarPacote, setUsarPacote] = useState(false)
  const [pacoteId, setPacoteId] = useState<string | null>(null)
  const [temPedidoAnterior, setTemPedidoAnterior] = useState(false)
  const agenda = useAvisosDaAgenda(dataEntrega, id)

  const produtosDisponiveis = produtos.filter((p) =>
    cliente ? produtoDisponivelParaCliente(p.clienteId, cliente.id) : (p.clienteId === null || p.clienteId === undefined),
  )
  const totais = calcularTotaisDoPedido({ itens, produtos: produtosDisponiveis, tipoDesconto, valorDesconto, tipoEntrega, taxaEntrega: taxa })
  const pacoteSelecionado = pacotes.find((p) => p.id === pacoteId) ?? null

  useEffect(() => {
    if (!cliente || id) return
    let cancelado = false
    void Promise.all([
      consultar<{ itens: typeof pacotes }>(`/api/v1/clientes/${encodeURIComponent(cliente.id)}/pacotes?status=ATIVO&limite=50`).catch(() => ({ itens: [] as typeof pacotes })),
      consultar<{ itens?: ItemDoPedido[] } | null>(`/api/v1/clientes/${encodeURIComponent(cliente.id)}/ultimo-pedido`).catch(() => null),
    ]).then(([resPacotes, ultimo]) => {
      if (cancelado) return
      const ativos = resPacotes.itens.filter((p) => p.saldoUnidades > 0)
      setPacotes(ativos)
      setPacoteId(ativos[0]?.id ?? null)
      if (!ativos.length) setUsarPacote(false)
      setTemPedidoAnterior(Boolean(ultimo?.itens?.length))
    })
    return () => {
      cancelado = true
    }
  }, [cliente, id])

  function selecionarCliente(c: Cliente | null, enderecos: EnderecoSalvo[]) {
    setCliente(c)
    if (c) setErros((atuais) => atuais.filter((e) => e.campo !== "clienteId"))
    setEnderecosSalvos(enderecos)
    setPacotes([])
    setUsarPacote(false)
    setPacoteId(null)
    setTemPedidoAnterior(false)
    const p = enderecos.find((e) => e.padrao) ?? enderecos[0]
    if (p) setEndereco({ logradouro: p.logradouro, numero: p.numero ?? "", bairro: p.bairro, cidade: p.cidade, uf: p.uf })
    // Remove personalizados de outro cliente ao trocar o pedido.
    setItens((atuais) => atuais.filter((item) => {
      const produto = produtos.find((x) => x.id === item.produtoId)
      if (!produto) return false
      return c ? produtoDisponivelParaCliente(produto.clienteId, c.id) : (produto.clienteId === null || produto.clienteId === undefined)
    }))
  }

  const [repetindo, setRepetindo] = useState(false)
  const [avisoRepeticao, setAvisoRepeticao] = useState("")

  async function repetir(clienteId: string) {
    setRepetindo(true)
    setAvisoRepeticao("")
    try {
      const anterior = await consultar<{ itens: ItemDoPedido[] } | null>(
        `/api/v1/clientes/${encodeURIComponent(clienteId)}/ultimo-pedido`,
      )
      const ativos = anterior?.itens.filter((item) =>
        produtosDisponiveis.some((p) => p.ativo && p.id === item.produtoId),
      ) ?? []
      if (ativos.length) {
        setItens(ativos)
        if (dataPadrao) setDataEntrega(dataPadrao)
      }
      if (!ativos.length) setAvisoRepeticao("Não há itens disponíveis para repetir.")
      else if (ativos.length !== anterior?.itens.length) setAvisoRepeticao("Alguns produtos do pedido anterior estão indisponíveis.")
    } catch {
      setAvisoRepeticao("Não foi possível buscar o último pedido. Tente novamente.")
    } finally {
      setRepetindo(false)
    }
  }

  async function salvar(aceitarAvisos = false) {
    const locais = validarPedido({ temCliente: Boolean(cliente), quantidadeDeItens: itens.length, tipoEntrega, dataEntrega, janelaInicio: janela.inicio, janelaFim: janela.fim, endereco, tipoDesconto, valorDesconto, descontoMotivo, observacoes })
    setGeral("")
    setErros(locais)
    if (locais.length || !cliente) return
    if (!aceitarAvisos) {
      try {
        if (!(await agenda.conferir(itens.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade }))))) return
      } catch (falha) {
        setGeral(falha instanceof Error ? falha.message : "Não foi possível conferir a agenda.")
        return
      }
    }
    setSalvando(true)
    const entrega = tipoEntrega === "ENTREGA"
    const abatimentosPacote =
      !id && usarPacote && pacoteSelecionado
        ? itens
            .filter((item) => {
              const produto = produtosDisponiveis.find((p) => p.id === item.produtoId)
              if (!produto) return false
              return produtoElegivelNoPacote(
                { id: produto.id, categoriaId: produto.categoria?.id ?? produto.categoriaId ?? null },
                {
                  produtoIds: pacoteSelecionado.produtoIdsElegiveis,
                  categoriaIds: pacoteSelecionado.categoriaIdsElegiveis,
                },
              )
            })
            .map((item) => ({
              produtoId: item.produtoId,
              pacoteClienteId: pacoteSelecionado.id,
              unidades: item.quantidade,
            }))
        : undefined
    const corpo = {
      itens,
      tipoEntrega,
      dataEntrega,
      janelaInicio: entrega && janela.inicio.trim() ? janela.inicio.trim() : undefined,
      janelaFim: entrega && janela.fim.trim() ? janela.fim.trim() : undefined,
      taxaEntregaCentavos: entrega ? taxa : 0,
      ...(entrega ? { enderecoEntrega: { logradouro: endereco.logradouro, numero: endereco.numero || undefined, bairro: endereco.bairro, cidade: endereco.cidade, uf: endereco.uf } } : {}),
      ...(valorDesconto > 0 ? { desconto: tipoDesconto === "VALOR" ? { tipo: "VALOR", centavos: valorDesconto } : { tipo: "PERCENTUAL", percent: valorDesconto }, descontoMotivo } : {}),
      observacoes,
      aceitarAvisos: true,
      ...(abatimentosPacote?.length ? { abatimentosPacote } : {}),
    }
    try {
      if (id) {
        await atualizar(`/api/v1/pedidos/${id}`, corpo)
        showToast({ body: "Pedido atualizado", uniqueID: "pedido-salvo" })
        router.push(`/pedidos/${id}`)
      } else {
        const criado = await postar<{ id: string; numero?: number }>("/api/v1/pedidos", { clienteId: cliente.id, ...corpo, confirmarAoCriar: confirmar })
        showToast({
          body: criado.numero ? `Pedido #${criado.numero} criado` : "Pedido criado",
          endContent: <Button label="Ver" variant="ghost" size="sm" onClick={() => router.push(`/pedidos/${criado.id}`)} />,
          uniqueID: "pedido-salvo",
        })
        router.push("/pedidos")
      }
      router.refresh()
    } catch (e) {
      const r = errosDaApi(e, traduzirCampoDoPedido)
      setErros(r.erros)
      setGeral(r.geral)
    } finally {
      setSalvando(false)
    }
  }

  const acoes = (
    <VStack gap={2}>
      <Button label={id ? "Salvar alterações" : "Criar pedido"} variant="primary" width="100%" isLoading={salvando} isDisabled={repetindo} onClick={() => void salvar()} />
      <Button label="Cancelar" variant="ghost" width="100%" href={id ? `/pedidos/${id}` : "/pedidos"} />
    </VStack>
  )

  return (
    <>
    <DialogoAvisosDaAgenda
      aberto={agenda.confirmando}
      avisos={agenda.avisos}
      aoFechar={() => agenda.setConfirmando(false)}
      aoConfirmar={() => {
        agenda.setConfirmando(false)
        void salvar(true)
      }}
    />
    <PainelDeFormulario
      titulo={id ? "Editar pedido" : "Novo pedido"}
      acoes={id ? undefined : acoes}
      usarAbas
      erros={erros.length || geral ? <ResumoDeErros erros={erros} geral={geral} /> : null}
      rotuloDaIdentidade="1. Cliente"
      identidade={
        <>
          <Heading level={2}>1. Cliente e entrega</Heading>
          <ClienteDoPedido cliente={cliente} fixo={Boolean(id) || repetindo} onSelecionar={selecionarCliente} erros={erros} />
          {!id && cliente && temPedidoAnterior && <Button label="Repetir último pedido" variant="secondary" isLoading={repetindo} onClick={() => void repetir(cliente.id)} />}
          {avisoRepeticao && <Banner status="info" title={avisoRepeticao} collapsible={false} />}
          {!id && pacotes.length > 0 ? (
            <VStack gap={2}>
              <Switch label="Abater do pacote" value={usarPacote} onChange={setUsarPacote} description="Itens elegíveis usam o saldo do pacote e entram como pagos." />
              {usarPacote ? <Selector label="Pacote" value={pacoteId ?? ""} onChange={(v) => setPacoteId(v || null)} options={pacotes.map((p) => ({ value: p.id, label: `${p.nome} · saldo ${p.saldoUnidades}` }))} /> : null}
              {usarPacote && pacoteSelecionado ? <Text color="secondary" size="sm">Saldo disponível: {pacoteSelecionado.saldoUnidades} unidade(s).</Text> : null}
            </VStack>
          ) : null}
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-3">
            <Selector
              label="Forma"
              value={tipoEntrega}
              onChange={(v) => setTipoEntrega(v ?? "RETIRADA")}
              options={[{ value: "RETIRADA", label: "Retirada" }, { value: "ENTREGA", label: "Entrega" }]}
            />
            <DateInput
              id={idDoCampo("dataEntrega")}
              label="Data de entrega"
              value={dataEntrega as DataAstryx}
              onChange={(v) => v && setDataEntrega(v)}
              min={(dataMinima ?? hojeLocal()) as DataAstryx}
              presentation="adaptive-bottom-sheet"
              status={statusDoCampo(erros, "dataEntrega")}
            />
            <BannerSituacaoDoDia texto={agenda.situacao} />
          </section>
        </>
      }
      rotuloDoTrabalho="2. Produtos"
      trabalho={<ItensDoPedido produtos={produtosDisponiveis} itens={itens} onChange={(proximos) => { setItens(proximos); if (proximos.length > 0) setErros((atuais) => atuais.filter((e) => e.campo !== "itens")) }} erros={erros} />}
      rotuloDoResumo="3. Valores"
      resumo={
        <ResumoDoPedido totais={totais} tipoEntrega={tipoEntrega} taxa={taxa} onTaxa={setTaxa} tipoDesconto={tipoDesconto} onTipoDesconto={setTipoDesconto} valorDesconto={valorDesconto} onValorDesconto={setValorDesconto} descontoMotivo={descontoMotivo} onDescontoMotivo={setDescontoMotivo} confirmar={id ? undefined : { valor: confirmar, onChange: setConfirmar }} erros={erros} acoes={id ? acoes : undefined} />
      }
      rotuloDoCliente={id ? "4. Entrega" : "4. Opções"}
      cliente={
        <>
          <EntregaDoPedido tipoEntrega={tipoEntrega} janelaInicio={janela.inicio} janelaFim={janela.fim} onJanela={(inicio, fim) => setJanela({ inicio, fim })} endereco={endereco} onEndereco={setEndereco} enderecosSalvos={enderecosSalvos} observacoes={observacoes} onObservacoes={setObservacoes} erros={erros} />
          {!id ? (
            <Banner status="info" title="Pedido manual" description="O pedido manual não é bloqueado por prazo, dia fechado ou capacidade. Se houver aviso, você confirma antes de salvar e o aceite fica registrado no pedido." collapsible={false} />
          ) : null}
        </>
      }
    />
    </>
  )
}
