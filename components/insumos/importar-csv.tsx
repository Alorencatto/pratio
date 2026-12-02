"use client"

import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { FileInput } from "@astryxdesign/core/FileInput"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { LIMITE_CSV } from "@/lib/domain/csv-de-insumos"
import { postar } from "@/lib/http/cliente"
import { DialogoDeImpacto, type ProdutoImpactado } from "./dialogo-de-impacto"
import { formatarReais } from "./formatacao"

type Linha = { linha: number; nome: string; acao: string; erros: string[]; quantidade?: string; unidade?: string; preco?: number }
type Previa = { previa: Linha[]; revisao: string | null }
type Resultado = { criados: number; atualizados: number; ignorados: number; produtosImpactados: ProdutoImpactado[]; alertas: { nome: string; percentual: number }[] }
const colunas: TableColumn<Linha>[] = [
  { key: "linha", header: "Linha" }, { key: "nome", header: "Insumo" }, { key: "acao", header: "Ação" },
  { key: "quantidade", header: "Embalagem", renderCell: (r) => r.quantidade ? `${r.quantidade} ${r.unidade}` : "—" },
  { key: "preco", header: "Preço", renderCell: (r) => r.preco === undefined ? "—" : formatarReais(r.preco) },
  { key: "erros", header: "Validação", renderCell: (r) => r.erros.join(" ") || "Válida" },
]

export function ImportarCsv({ aoImportar }: { aoImportar: () => void }) {
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [previa, setPrevia] = useState<Previa | null>(null)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [impacto, setImpacto] = useState(false)
  const [erro, setErro] = useState("")
  const [ocupado, setOcupado] = useState(false)

  async function enviar(confirmar = false) {
    if (!arquivo) return
    setOcupado(true)
    setErro("")
    try {
      const csv = await arquivo.text()
      if (confirmar && previa?.revisao) {
        const resposta = await postar<Resultado>("/api/v1/insumos/importacao", { csv, revisao: previa.revisao })
        setResultado(resposta)
        setImpacto(resposta.produtosImpactados.length > 0)
        setPrevia(null)
        setArquivo(null)
        aoImportar()
      } else setPrevia(await postar<Previa>("/api/v1/insumos/importacao", { csv }))
    } catch (e) {
      setPrevia(null)
      setErro(e instanceof Error ? e.message : "Não foi possível processar o arquivo.")
    } finally { setOcupado(false) }
  }

  return <VStack gap={3}>
    <Heading level={2}>Importar insumos</Heading>
    <Button label="Baixar modelo CSV" href="/api/v1/insumos/importacao" variant="secondary" />
    <Text>Preencha até 500 linhas. Para atualizar, copie o ID do detalhe do insumo e use a ação atualizar. Use ignorar para pular uma linha.</Text>
    <FileInput label="Arquivo CSV" accept=".csv" maxSize={LIMITE_CSV} value={arquivo} isDisabled={ocupado} onChange={(valor) => {
      setArquivo(valor instanceof File ? valor : null)
      setPrevia(null)
      setResultado(null)
      setErro("")
    }} />
    <Button label="Gerar prévia" isDisabled={!arquivo || ocupado} onClick={() => enviar()} />
    {erro ? <Banner title={erro} status="error" collapsible={false} /> : null}
    {previa ? <>
      <Table data={previa.previa} columns={colunas} idKey="linha" />
      {previa.revisao ? <Button label="Confirmar importação" variant="primary" isDisabled={ocupado} onClick={() => enviar(true)} />
        : <Text>Corrija as linhas sinalizadas no arquivo e gere uma nova prévia.</Text>}
    </> : null}
    {resultado ? <>
      <Banner status="success" title={`Criados: ${resultado.criados} · Atualizados: ${resultado.atualizados} · Ignorados: ${resultado.ignorados}`} collapsible={false} />
      {resultado.alertas.map((alerta) => <Text key={alerta.nome}>{alerta.nome} subiu {alerta.percentual.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%.</Text>)}
      <Text>Produtos que perderam margem: {resultado.produtosImpactados.filter((p) => p.margemDepoisPercent < p.margemAntesPercent).length}</Text>
      {impacto ? <DialogoDeImpacto itens={resultado.produtosImpactados} onClose={() => setImpacto(false)} /> : null}
    </> : null}
  </VStack>
}
