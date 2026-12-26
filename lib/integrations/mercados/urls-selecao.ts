import { textoCorrespondeAosAlimentos } from "@/lib/domain/filtro-alimento-mercado"

import { urlPesquisaSaoVicente } from "./sao-vicente"
import { urlPesquisaSonda } from "./sonda"

export function urlsDaSelecao(codigo: string, urls: string[], termos: readonly string[]): string[] {
  if (codigo === "SAO_VICENTE") return termos.map((termo) => urlPesquisaSaoVicente(termo))
  if (codigo === "SONDA") return termos.map((termo) => urlPesquisaSonda(termo))
  if (codigo === "MAX_ATACADISTA" || codigo === "DELTA") return urls
  return urls.filter((url) => textoCorrespondeAosAlimentos(url, termos))
}
