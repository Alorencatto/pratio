import type { McpServer } from "@modelcontextprotocol/server"

import { tentarContextoMcp } from "@/lib/auth/mcp"

import { registrarPromptsMcp } from "./prompts"
import { registrarToolsEscritaMcp } from "./tools-escrita"
import { registrarToolsLeituraMcp } from "./tools-leitura"
import { registrarToolsLeituraCatalogoMcp } from "./tools-leitura-catalogo"

/** Registra tools e prompts MCP (RF-1301–1308). */
export function registrarToolsMcp(server: McpServer): void {
  registrarToolsLeituraMcp(server)
  registrarToolsLeituraCatalogoMcp(server)
  if (!tentarContextoMcp()?.omitirEscritaNaListagem) {
    registrarToolsEscritaMcp(server)
  }
  registrarPromptsMcp(server)
}
