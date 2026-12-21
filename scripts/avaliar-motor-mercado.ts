import "dotenv/config"

import { readFile } from "node:fs/promises"
import path from "node:path"

import { extrairOfertaAssistidaMercado } from "../lib/integrations/mercados/assistencia-mercado"
import { conjuntoDouradoMercadoSchema } from "../lib/schemas/conjunto-dourado-mercado"
import {
  avaliarCasosAssistidosAoVivo,
  avaliarMotorMercado,
} from "../lib/services/plataforma/avaliacao-motor-mercado"

const argumentos = process.argv.slice(2)
const comIa = argumentos.includes("--ia")
const indiceLimite = argumentos.indexOf("--limite")
const limiteIa = indiceLimite >= 0 ? Number(argumentos[indiceLimite + 1]) : 3

const caminho = path.resolve(process.cwd(), "tests/fixtures/conjunto-dourado-mercado.json")
const conjunto = conjuntoDouradoMercadoSchema.parse(JSON.parse(await readFile(caminho, "utf8")))
const avaliacao = await avaliarMotorMercado(conjunto)

const relatorio: Record<string, unknown> = {
  modo: comIa ? "dourado-ia-ao-vivo" : "dourado-offline",
  geradoEm: new Date().toISOString(),
  fixture: "tests/fixtures/conjunto-dourado-mercado.json",
  resumo: avaliacao.resumo,
  comparacaoBaseline: avaliacao.comparacaoBaseline,
  sugestoes: avaliacao.sugestoes,
  tamanhos: avaliacao.tamanhos,
  paginas: avaliacao.paginas,
  falhas: avaliacao.falhas,
}

if (comIa) {
  relatorio.iaAoVivo = await avaliarCasosAssistidosAoVivo(
    conjunto.iaAoVivo,
    (url) => extrairOfertaAssistidaMercado(url),
    Number.isFinite(limiteIa) ? limiteIa : 3,
  )
}

console.info(JSON.stringify(relatorio, null, 2))
