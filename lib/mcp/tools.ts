import type { McpServer } from "@modelcontextprotocol/server"

import { registrarToolsEscritaMcp } from "./tools-escrita"
import { registrarToolsLeituraMcp } from "./tools-leitura"

/** Registra tools de consulta e escrita MCP (RF-1301–1305). */
export function registrarToolsMcp(server: McpServer): void {
  registrarToolsLeituraMcp(server)
  registrarToolsEscritaMcp(server)
}
