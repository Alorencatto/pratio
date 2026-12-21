"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { formatarDataCurta, formatarPercentual, formatarPrecoDeExibicao } from "./formatacao"
import type { ComparativoData, ItemComparativo } from "./tipos"

function CelulaMercado({ item, codigo }: { item: ItemComparativo; codigo: string }) {
  const mercado = item.mercados.find((m) => m.codigo === codigo)
  if (!mercado) return <TableCell className="text-muted-foreground">—</TableCell>
  const menor = item.menorPrecoPorUnidadeBaseCentavos
  const ehMenor = mercado.comparavel && menor !== null && mercado.precoPorUnidadeBaseCentavos === menor
  if (mercado.semDadosDesde && !mercado.preco) {
    return <TableCell>sem dados desde {formatarDataCurta(mercado.semDadosDesde)}</TableCell>
  }
  if (!mercado.comparavel) {
    if (!mercado.produtoId && !mercado.aviso) {
      return <TableCell className="text-muted-foreground">—</TableCell>
    }
    return <TableCell>{mercado.aviso ?? "não comparável"}</TableCell>
  }
  return (
    <TableCell>
      {formatarPrecoDeExibicao(mercado.preco)}
      {mercado.status !== "CONFIRMADO" ? (
        <Badge variant="outline" className="ml-2">
          sugestão
        </Badge>
      ) : null}
      {ehMenor ? <Badge className="ml-2">menor</Badge> : null}
    </TableCell>
  )
}

export function TabelaComparativo({
  dados,
  temFiltro = false,
  onHistorico,
}: {
  dados: ComparativoData
  temFiltro?: boolean
  onHistorico: (produtoId: string, nome: string) => void
}) {
  if (!dados.itens.length) {
    return (
      <p className="text-muted-foreground">
        {temFiltro
          ? "Nenhuma oferta compatível encontrada para o filtro informado."
          : "Nenhum insumo para comparar. Cadastre insumos e ligue aos produtos do mercado."}
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Insumo / produto</TableHead>
          <TableHead>Cadastrado</TableHead>
          {dados.fontes.map((fonte) => (
            <TableHead key={fonte.id}>{fonte.nome}</TableHead>
          ))}
          <TableHead>Economia</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dados.itens.map((item) => {
          const mercadoComProduto =
            item.mercados.find((m) => m.status === "CONFIRMADO" && m.produtoId)
            ?? item.mercados.find((m) => m.produtoId)

          return (
            <TableRow key={item.linhaId ?? item.insumoId}>
              <TableCell>
                {item.produtoNome ? (
                  <div className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{item.produtoNome}</span>
                      {item.confirmada ? <Badge variant="secondary">confirmada</Badge> : null}
                    </div>
                    <span className="text-xs text-muted-foreground">{item.nome}</span>
                  </div>
                ) : (
                  <span className="font-medium">{item.nome}</span>
                )}
              </TableCell>
              <TableCell>{formatarPrecoDeExibicao(item.precoCadastrado)}</TableCell>
              {dados.fontes.map((fonte) => (
                <CelulaMercado key={fonte.id} item={item} codigo={fonte.codigo} />
              ))}
              <TableCell>
                {formatarPercentual(item.economiaPercentual)}
                {mercadoComProduto?.produtoId ? (
                  <Button
                    className="ml-2"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onHistorico(
                        mercadoComProduto.produtoId!,
                        mercadoComProduto.produtoNome ?? item.produtoNome ?? item.nome,
                      )
                    }
                  >
                    Histórico
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
