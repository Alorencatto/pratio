"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { alimentosDaListaTexto } from "@/lib/domain/filtro-alimento-mercado"
import { atualizar, ErroApi, postar } from "@/lib/http/cliente"
import type { ConfiguracaoPesquisaMercadoData } from "@/lib/schemas/pesquisa-mercado"
import type { ResultadoPesquisaMercado } from "@/lib/services/plataforma/pesquisar-precos-mercado"

import { RelatorioPesquisaMercado } from "./relatorio-pesquisa-mercado"

type Mercado = { codigo: ConfiguracaoPesquisaMercadoData["mercados"][number]; nome: string }

export function FormularioPesquisaMercado({ editar, inicial, mercados }: {
  editar: boolean
  inicial: ConfiguracaoPesquisaMercadoData
  mercados: Mercado[]
}) {
  const router = useRouter()
  const [config, setConfig] = useState(inicial)
  const [texto, setTexto] = useState(editar ? inicial.alimentos.join("\n") : "")
  const [pendente, setPendente] = useState(false)
  const [erro, setErro] = useState<string>()
  const [salvo, setSalvo] = useState(false)
  const [resultado, setResultado] = useState<ResultadoPesquisaMercado>()
  const nomes = mercados.filter(({ codigo }) => config.mercados.includes(codigo)).map(({ nome }) => nome)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (pendente) return
    setPendente(true)
    setErro(undefined)
    setSalvo(false)
    setResultado(undefined)
    const alimentos = alimentosDaListaTexto(texto)
    try {
      if (editar) {
        const salva = await atualizar<ConfiguracaoPesquisaMercadoData>("/api/v1/compras/configuracao", { ...config, alimentos })
        setConfig(salva)
        setTexto(salva.alimentos.join("\n"))
        setSalvo(true)
        router.refresh()
      } else {
        setResultado(await postar<ResultadoPesquisaMercado>("/api/v1/compras/pesquisa", { alimentos }))
      }
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.errosDeCampo[0]?.mensagem ?? falha.message : "Não foi possível concluir.")
    } finally {
      setPendente(false)
    }
  }

  return (
    <>
      <form onSubmit={enviar} className="max-w-2xl rounded-xl border bg-card p-4 md:p-6">
        <fieldset disabled={pendente} className="flex min-w-0 flex-col gap-5">
          {editar ? (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">Mercados ativos</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {mercados.map(({ codigo, nome }) => (
                    <label key={codigo} className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                      <input type="checkbox" className="size-4 accent-primary" checked={config.mercados.includes(codigo)}
                        onChange={(e) => {
                          const marcado = e.target.checked
                          setConfig((atual) => ({
                            ...atual,
                            mercados: marcado ? [...atual.mercados, codigo] : atual.mercados.filter((item) => item !== codigo),
                          }))
                        }} />
                      {nome}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-col gap-2">
                <Label htmlFor="cep-pesquisa">CEP para a busca</Label>
                <Input id="cep-pesquisa" className="max-w-48" required inputMode="numeric" maxLength={9} pattern="[0-9]{5}-?[0-9]{3}"
                  value={config.cep} onChange={(e) => setConfig({ ...config, cep: e.target.value })} />
                <p className="text-sm text-muted-foreground">O Tenda consulta a loja pelo CEP. Os outros mercados usam suas vitrines públicas.</p>
              </div>
            </>
          ) : (
            <dl className="grid gap-3 text-sm">
              <div><dt className="font-medium">Mercados</dt><dd className="text-muted-foreground">{nomes.join(", ")}</dd></div>
              <div><dt className="font-medium">CEP · Modo</dt><dd className="text-muted-foreground">{config.cep} · {config.usarIa ? "Com IA" : "Sem IA"}</dd></div>
            </dl>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="alimentos-pesquisa">{editar ? "Alimentos padrão" : "Alimentos da pesquisa"}</Label>
            <textarea id="alimentos-pesquisa" aria-describedby="ajuda-alimentos" rows={4}
              className="rounded-lg border border-input bg-transparent p-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={texto} onChange={(e) => setTexto(e.target.value)} />
            <p id="ajuda-alimentos" className="text-sm text-muted-foreground">
              {editar ? "Um alimento por linha, até 20. A lista será usada ao iniciar uma pesquisa em branco."
                : config.alimentos.length
                  ? `Um alimento por linha. Em branco, pesquisa: ${config.alimentos.join(", ")}.`
                  : "Um alimento por linha, até 20. Nenhum alimento padrão foi configurado."}
            </p>
          </div>
          {editar && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="size-4 accent-primary" checked={config.usarIa}
                onChange={(e) => setConfig({ ...config, usarIa: e.target.checked })} />
              Usar IA na pesquisa
            </label>
          )}
          <Button type="submit" className="self-start" disabled={!editar && !texto.trim() && !config.alimentos.length}>
            {editar ? (pendente ? "Salvando…" : "Salvar configuração") : (pendente ? "Pesquisando…" : "Iniciar pesquisa")}
          </Button>
        </fieldset>
      </form>
      {pendente && !editar && <p role="status" className="text-sm text-muted-foreground">Consultando os mercados. Mantenha esta página aberta para ver os resultados.</p>}
      {salvo && <p role="status">Configuração salva.</p>}
      {erro && <Alert variant="destructive"><AlertDescription>{erro}</AlertDescription></Alert>}
      {resultado && <RelatorioPesquisaMercado resultado={resultado} />}
    </>
  )
}
