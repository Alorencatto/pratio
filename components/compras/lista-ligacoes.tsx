"use client"

import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { consultar, enviarJson } from "@/lib/http/cliente"

import { rotuloSituacaoLigacao } from "./formatacao"
import type { ItemLigacao, LigacoesData } from "./tipos"

type Sugestao = { id: string; nome: string; confianca: string }

function varianteSituacao(status: string): "secondary" | "outline" | "ghost" {
  if (status === "CONFIRMADO") return "secondary"
  if (status === "NAO_VENDIDO") return "ghost"
  return "outline"
}

export function ListaLigacoes({
  inicial,
  onAtualizado,
}: {
  inicial: LigacoesData
  onAtualizado: () => Promise<void>
}) {
  const [sugestoes, setSugestoes] = useState<Record<string, Sugestao[]>>({})
  const [erro, setErro] = useState<string | null>(null)

  async function carregarSugestoes(insumoId: string, fonteId: string) {
    const chave = `${insumoId}:${fonteId}`
    const lista = await consultar<Sugestao[]>(`/api/v1/compras/sugestoes?insumoId=${insumoId}&fonteId=${fonteId}`)
    setSugestoes((atual) => ({ ...atual, [chave]: lista }))
  }

  async function salvar(item: ItemLigacao, fonteId: string, status: "CONFIRMADO" | "NAO_VENDIDO", produtoId?: string) {
    setErro(null)
    try {
      await enviarJson("PUT", "/api/v1/compras/ligacoes", { insumoId: item.insumoId, fonteId, status, produtoId: produtoId ?? null })
      await onAtualizado()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a ligação.")
    }
  }

  if (!inicial.itens.length) {
    return <p className="text-muted-foreground">Nenhum insumo ativo para ligar aos mercados.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {erro ? <p className="text-destructive">{erro}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Insumo</TableHead>
            <TableHead>Mercado</TableHead>
            <TableHead>Situação</TableHead>
            <TableHead>Produto</TableHead>
            <TableHead>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {inicial.itens.flatMap((item) =>
            item.mercados.map((mercado) => {
              const chave = `${item.insumoId}:${mercado.fonteId}`
              return (
                <TableRow key={chave}>
                  <TableCell className="font-medium whitespace-normal">{item.nome}</TableCell>
                  <TableCell>{mercado.nome}</TableCell>
                  <TableCell>
                    <Badge variant={varianteSituacao(mercado.status)}>{rotuloSituacaoLigacao(mercado.status)}</Badge>
                  </TableCell>
                  <TableCell className="max-w-72 whitespace-normal">{mercado.produtoNome ?? "—"}</TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => carregarSugestoes(item.insumoId, mercado.fonteId)}>
                        Sugerir
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => salvar(item, mercado.fonteId, "NAO_VENDIDO")}>
                        Não vendido aqui
                      </Button>
                    </div>
                    {(sugestoes[chave] ?? []).map((sugestao) => (
                      <div key={sugestao.id} className="mt-2 flex flex-wrap items-center gap-2">
                        <span>{sugestao.nome}</span>
                        <Button size="sm" onClick={() => salvar(item, mercado.fonteId, "CONFIRMADO", sugestao.id)}>
                          Confirmar
                        </Button>
                      </div>
                    ))}
                  </TableCell>
                </TableRow>
              )
            }),
          )}
        </TableBody>
      </Table>
    </div>
  )
}
