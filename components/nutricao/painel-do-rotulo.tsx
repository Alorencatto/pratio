"use client"

import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState, type ComponentProps } from "react"

import { ehDataValida } from "@/lib/domain/datas"
import { MENSAGEM_QUANTIDADE_ETIQUETAS, quantidadeDeEtiquetas } from "@/lib/domain/quantidade-etiquetas"
import { buscarPdfDeEtiquetas, salvarPdfDeEtiquetas } from "@/lib/http/baixar-etiquetas"

export interface ProntidaoDoPainel {
  pronta: boolean
  bloqueios: Array<{ codigo: string; mensagem: string }>
  temLogo: boolean
  hoje: string
}

const AVISO_LOGO = "Não foi possível ler o logo. A etiqueta usa o nome do negócio."
const ERRO_PDF = "Não foi possível gerar a etiqueta. Tente de novo."

export function PainelDoRotulo({ produtoId, prontidao, aoEditarValidade }: {
  produtoId: string
  prontidao: ProntidaoDoPainel
  aoEditarValidade: () => void
}) {
  const [valor, setValor] = useState("1")
  const [data, setData] = useState<ComponentProps<typeof DateInput>["value"]>(prontidao.hoje as ComponentProps<typeof DateInput>["value"])
  const [dataRejeitada, setDataRejeitada] = useState(false)
  const [formato, setFormato] = useState<"padrao" | "termica">("padrao")
  const [tentativa, setTentativa] = useState(0)
  const [previa, setPrevia] = useState<{ url: string; imagem?: string; avisoLogo?: boolean }>({ url: "" })
  const [erro, setErro] = useState("")
  const [avisoDownload, setAvisoDownload] = useState(false)
  const [baixando, setBaixando] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const quantidade = quantidadeDeEtiquetas(valor)
  const dataValida = Boolean(data && ehDataValida(data) && !dataRejeitada)
  const base = `/api/v1/produtos/${produtoId}/etiqueta-pdf?fabricacao=${encodeURIComponent(data ?? "")}${formato === "termica" ? "&formato=termica" : ""}`
  const urlPrevia = prontidao.pronta && dataValida && quantidade !== null ? base : ""

  useEffect(() => {
    if (!urlPrevia) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const { arquivo, avisoLogo } = await buscarPdfDeEtiquetas(urlPrevia, controller.signal)
        const pdfjs = await import("pdfjs-dist")
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()
        const tarefa = pdfjs.getDocument({ data: await arquivo.arrayBuffer(), useSystemFonts: true })
        const cancelar = () => void tarefa.destroy().catch(() => {})
        controller.signal.addEventListener("abort", cancelar, { once: true })
        try {
          if (controller.signal.aborted) return
          const pdf = await tarefa.promise
          const pagina = await pdf.getPage(1)
          const viewport = pagina.getViewport({ scale: 3 })
          const canvas = document.createElement("canvas")
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          await pagina.render({ canvas, viewport }).promise
          if (!controller.signal.aborted) setPrevia({ url: urlPrevia, imagem: canvas.toDataURL(), avisoLogo })
        } finally {
          controller.signal.removeEventListener("abort", cancelar)
          if (!controller.signal.aborted) await tarefa.destroy()
        }
      } catch {
        if (!controller.signal.aborted) setPrevia({ url: urlPrevia })
      }
    }, 200)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [urlPrevia, tentativa])

  const imagem = previa.url === urlPrevia ? previa.imagem : undefined
  useEffect(() => {
    const canvas = canvasRef.current
    if (!imagem || !canvas) return
    const figura = new Image()
    figura.onload = () => {
      canvas.width = figura.width
      canvas.height = figura.height
      canvas.getContext("2d")?.drawImage(figura, 0, 0)
    }
    figura.src = imagem
    return () => { figura.onload = null }
  }, [imagem])

  async function baixar() {
    if (!urlPrevia || quantidade === null) return
    setErro("")
    setAvisoDownload(false)
    setBaixando(true)
    try {
      const { arquivo, avisoLogo } = await buscarPdfDeEtiquetas(`${urlPrevia}&quantidade=${quantidade}`)
      setAvisoDownload(avisoLogo)
      salvarPdfDeEtiquetas(arquivo, `etiqueta-${produtoId}.pdf`)
    } catch {
      setErro(ERRO_PDF)
    } finally {
      setBaixando(false)
    }
  }

  return (
    <VStack gap={2}>
      <Heading level={2}>Rótulo nutricional</Heading>
      {prontidao.bloqueios.map((item) => <Text key={item.codigo}>{item.mensagem}</Text>)}
      {prontidao.bloqueios.some((item) => item.codigo === "VALIDADE_AUSENTE") ? (
        <Button label="Editar validade do produto" variant="secondary" onClick={aoEditarValidade} />
      ) : null}
      <Button label="Baixar ficha técnica" variant="secondary" onClick={() => window.open(`/api/v1/produtos/${produtoId}/ficha-pdf`, "_blank", "noopener")} />
      {!prontidao.temLogo ? <Button label="Cadastre seu logo para a etiqueta sair com a sua marca" href="/configuracoes" variant="secondary" /> : null}
      {!prontidao.pronta ? <Text>Pré-visualização indisponível enquanto houver pendências no rótulo.</Text> : (
        <HStack gap={4} wrap="wrap" align="start">
          <VStack gap={2} width="min(100%, 80mm)">
            <DateInput label="Data de fabricação" value={data} onChange={setData} onEntryErrorChange={(falha) => setDataRejeitada(Boolean(falha))}
              hasClear presentation="adaptive-native" status={dataValida ? undefined : { type: "error", message: "Informe uma data de fabricação válida." }} />
            <TextInput label="Quantidade de etiquetas" value={valor} onChange={setValor} inputMode="numeric"
              status={quantidade === null ? { type: "error", message: MENSAGEM_QUANTIDADE_ETIQUETAS } : undefined} />
            <Button label={erro ? "Tentar baixar de novo" : "Baixar etiqueta (PDF)"} variant="primary" isDisabled={!urlPrevia} isLoading={baixando} onClick={baixar} />
            <Button label={formato === "termica" ? "Usar formato padrão" : "Usar formato térmico"} variant="secondary"
              onClick={() => setFormato(formato === "termica" ? "padrao" : "termica")} />
            {erro ? <Text>{erro}</Text> : null}
          </VStack>
          <VStack gap={2} width="min(100%, 80mm)">
            <Heading level={3}>Pré-visualização</Heading>
            {urlPrevia ? <Text>{quantidade === 1 ? "1 cópia" : `${quantidade} cópias`} · 80 mm por página</Text> : <Text>Confira a data e a quantidade.</Text>}
            {avisoDownload || (urlPrevia && previa.url === urlPrevia && previa.avisoLogo) ? <Text>{AVISO_LOGO}</Text> : null}
            {imagem ? <canvas ref={canvasRef} className="block w-full h-auto" role="img" aria-label="Prévia da etiqueta em PDF" /> : null}
            {urlPrevia && previa.url !== urlPrevia ? <Text>Carregando etiqueta…</Text> : null}
            {urlPrevia && previa.url === urlPrevia && !imagem ? <Button label="Tentar carregar a prévia de novo" onClick={() => { setPrevia({ url: "" }); setTentativa((n) => n + 1) }} /> : null}
          </VStack>
        </HStack>
      )}
    </VStack>
  )
}
