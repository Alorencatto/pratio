import "dotenv/config"

import { executarRelatorioUsoIACli } from "../lib/services/plataforma/uso-tokens-ia-cli"

process.exitCode = await executarRelatorioUsoIACli(process.argv.slice(2))
