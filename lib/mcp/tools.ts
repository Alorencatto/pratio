import type { McpServer } from "@modelcontextprotocol/server"

import { registrarToolsEscritaMcp } from "./tools-escrita"
import { registrarToolsLeituraMcp } from "./tools-leitura"
import { registrarToolsLeituraCatalogoMcp } from "./tools-leitura-catalogo"

/** Registra tools de consulta e escrita MCP (RF-1301–1308). */
export function registrarToolsMcp(server: McpServer): void {
  registrarToolsLeituraMcp(server)
  registrarToolsLeituraCatalogoMcp(server)
  registrarToolsEscritaMcp(server)
}
