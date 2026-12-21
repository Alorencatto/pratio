import "dotenv/config"

import { executarColetaPelaLinhaDeComando } from "../lib/services/plataforma/coleta-mercados-cli"

const codigo = await executarColetaPelaLinhaDeComando(process.argv.slice(2))
process.exitCode = codigo
