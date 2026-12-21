import { Skeleton } from "@/components/ui/skeleton"

/** Esqueleto de carregamento das rotas no kit novo. */
export function EsqueletoDeLista({ linhas = 5 }: { linhas?: number }) {
  return (
    <div className="compras-monitor flex flex-col gap-3 p-4" aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-8 w-40" />
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}
