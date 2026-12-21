"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { formatarDataCurta, formatarPercentual, formatarPrecoDeExibicao } from "./formatacao"
import type { ComparativoData, ItemComparativo } from "./tipos"

function CelulaMercado({ item, codigo }: { item: ItemComparativo; codigo: string }) {
  const mercado = item.mercados.find((m) => m.codigo === codigo)
  if (!mercado) return <TableCell>—</TableCell>
  const menor = item.menorPrecoPorUnidadeBaseCentavos
  const ehMenor = mercado.comparavel && menor !== null && mercado.precoPorUnidadeBaseCentavos === menor
  if (mercado.semDadosDesde && !mercado.preco) {
    return <TableCell>sem dados desde {formatarDataCurta(mercado.semDadosDesde)}</TableCell>
  }
  if (!mercado.comparavel) {
    return <TableCell>{mercado.aviso ?? "não comparável"}</TableCell>
  }
  return (
    <TableCell>
      {formatarPrecoDeExibicao(mercado.preco)}
      {mercado.status !== "CONFIRMADO" ? <Badge className="ml-2">sugestão</Badge> : null}
      {ehMenor ? <Badge className="ml-2">menor</Badge> : null}
    </TableCell>
  )
}

export function TabelaComparativo({
  dados,
  onHistorico,
}: {
  dados: ComparativoData
  onHistorico: (produtoId: string, nome: string) => void
}) {
  if (!dados.itens.length) {
    return <p className="text-muted-foreground">Nenhum insumo para comparar. Cadastre insumos e ligue aos produtos do mercado.</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Insumo</TableHead>
          <TableHead>Cadastrado</TableHead>
          {dados.fontes.map((fonte) => (
            <TableHead key={fonte.id}>{fonte.nome}</TableHead>
          ))}
          <TableHead>Economia</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dados.itens.map((item) => (
          <TableRow key={item.insumoId}>
            <TableCell className="font-medium">{item.nome}</TableCell>
            <TableCell>{formatarPrecoDeExibicao(item.precoCadastrado)}</TableCell>
            {dados.fontes.map((fonte) => (
              <CelulaMercado key={fonte.id} item={item} codigo={fonte.codigo} />
            ))}
            <TableCell>
              {formatarPercentual(item.economiaPercentual)}
              {item.mercados.some((m) => m.produtoId) ? (
                <Button
                  className="ml-2"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const produto = item.mercados.find((m) => m.produtoId)
                    if (produto?.produtoId) onHistorico(produto.produtoId, produto.produtoNome ?? item.nome)
                  }}
                >
                  Histórico
                </Button>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
