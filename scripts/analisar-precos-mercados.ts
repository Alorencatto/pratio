import "dotenv/config"
import { executarAnalisePrecosCli } from "../lib/services/plataforma/analise-precos-cli"

process.exitCode = await executarAnalisePrecosCli(process.argv.slice(2))
