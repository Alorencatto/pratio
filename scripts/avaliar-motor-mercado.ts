import "dotenv/config"

import { readFile } from "node:fs/promises"
import path from "node:path"

import { formatarTotaisUsoIA } from "../lib/domain/uso-tokens-ia"
import { extrairOfertaAssistidaMercado } from "../lib/integrations/mercados/assistencia-mercado"
import { ambienteIaGateway, exigirChaveIaGateway } from "../lib/integrations/mercados/ia-mercado"
import { conjuntoDouradoMercadoSchema } from "../lib/schemas/conjunto-dourado-mercado"
import {
  avaliarCasosAssistidosAoVivo,
  avaliarMotorMercado,
} from "../lib/services/plataforma/avaliacao-motor-mercado"
import { criarMedidorUsoIA } from "../lib/services/plataforma/uso-tokens-ia"

const argumentos = process.argv.slice(2)
const comGateway = argumentos.includes("--gateway")
const comIa = argumentos.includes("--ia") || comGateway
const envIA = comGateway ? ambienteIaGateway() : undefined
if (envIA) exigirChaveIaGateway(envIA)
const indiceLimite = argumentos.indexOf("--limite")
const limiteIa = indiceLimite >= 0 ? Number(argumentos[indiceLimite + 1]) : 3

const caminho = path.resolve(process.cwd(), "tests/fixtures/conjunto-dourado-mercado.json")
const conjunto = conjuntoDouradoMercadoSchema.parse(JSON.parse(await readFile(caminho, "utf8")))
const avaliacao = await avaliarMotorMercado(conjunto)

const relatorio: Record<string, unknown> = {
  modo: comGateway ? "dourado-ia-gateway" : comIa ? "dourado-ia-ao-vivo" : "dourado-offline",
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
  const medidor = criarMedidorUsoIA({ origem: "CLI_AVALIACAO" })
  relatorio.iaAoVivo = await avaliarCasosAssistidosAoVivo(
    conjunto.iaAoVivo,
    (url) => extrairOfertaAssistidaMercado(url, { aoUsar: medidor.aoUsar, ...(envIA ? { env: envIA } : {}) }),
    Number.isFinite(limiteIa) ? limiteIa : 3,
  )
  const resumo = medidor.resumir()
  relatorio.usoIA = {
    execucaoId: medidor.execucaoId,
    total: resumo.total,
    porEtapa: resumo.porEtapa,
    porModelo: resumo.porModelo,
    resumo: formatarTotaisUsoIA(resumo.total),
  }
}

console.info(JSON.stringify(relatorio, null, 2))
