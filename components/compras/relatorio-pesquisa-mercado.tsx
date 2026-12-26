import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatarTotaisUsoIA } from "@/lib/domain/uso-tokens-ia"
import type { ResultadoPesquisaMercado } from "@/lib/services/plataforma/pesquisar-precos-mercado"

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const unidades: Record<string, string> = { G: "kg", ML: "L", UN: "un." }

function precoUnitario(precoBase: number, unidade: string) {
  return `${moeda.format(precoBase * (unidade === "UN" ? 1 : 1000) / 100)}/${unidades[unidade]}`
}

function ProdutoComLink({ nome, url }: { nome: string; url: string }) {
  if (!/^https:\/\//i.test(url)) return nome
  return <a className="underline underline-offset-4" href={url} target="_blank" rel="noreferrer">{nome}</a>
}

export function RelatorioPesquisaMercado({ resultado }: { resultado: ResultadoPesquisaMercado }) {
  return (
    <section className="flex flex-col gap-4" aria-label="Resultado da pesquisa">
      <h2 className="text-xl font-semibold">Resultado da pesquisa</h2>
      <p className="text-sm text-muted-foreground">Preços de vitrines públicas. Confira a equivalência dos produtos, a disponibilidade no CEP e as condições da oferta na loja.</p>
      {resultado.usoIA && resultado.usoIA.total.chamadas > 0 && (
        <p className="text-xs text-muted-foreground" data-testid="uso-ia-pesquisa">
          Uso de IA nesta pesquisa: {formatarTotaisUsoIA(resultado.usoIA.total)}
        </p>
      )}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {resultado.mercados.map(({ mercado, total, avisos }) => (
          <li key={mercado} className="rounded-lg border p-3 text-sm">
            <p className="font-medium">{mercado}</p>
            <p className="text-muted-foreground">{total} {total === 1 ? "oferta encontrada" : "ofertas encontradas"}</p>
            {avisos.map((aviso) => <p className="mt-1 text-muted-foreground" key={aviso}>{aviso}</p>)}
          </li>
        ))}
      </ul>
      {resultado.itens.map(({ alimento, grupos, naoComparaveis }) => (
        <section key={alimento} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <h3 className="text-lg font-semibold">{alimento}</h3>
          {grupos.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma oferta comparável encontrada.</p>}
          {grupos.map(({ tipo, unidade, ofertas }) => {
            const melhor = ofertas[0]!
            return (
              <div key={`${tipo}:${unidade}`} className="flex flex-col gap-2">
                <p className="text-sm font-medium">
                  Menor preço por {unidades[unidade]} · {tipo.replaceAll("_", " ").toLocaleLowerCase("pt-BR")}<br />
                  {precoUnitario(melhor.precoBase, unidade)} · {melhor.mercado} · <ProdutoComLink {...melhor} />
                </p>
                <details className="text-sm">
                  <summary className="cursor-pointer">Ver ofertas ({ofertas.length})</summary>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Produto</TableHead><TableHead>Mercado</TableHead>
                      <TableHead>Preço anunciado</TableHead><TableHead>Por {unidades[unidade]}</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {ofertas.map((oferta) => (
                        <TableRow key={oferta.id}>
                          <TableCell><ProdutoComLink {...oferta} /></TableCell>
                          <TableCell>{oferta.mercado}</TableCell>
                          <TableCell>{moeda.format(oferta.precoCentavos / 100)}</TableCell>
                          <TableCell>{precoUnitario(oferta.precoBase, unidade)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </details>
              </div>
            )
          })}
          {naoComparaveis.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer">Ofertas sem tamanho comparável ({naoComparaveis.length})</summary>
              <ul className="mt-2 space-y-1">
                {naoComparaveis.map((oferta) => (
                  <li key={oferta.id}><ProdutoComLink {...oferta} /> · {oferta.mercado} · {moeda.format(oferta.precoCentavos / 100)}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
      ))}
    </section>
  )
}
