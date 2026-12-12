import { POST as POST_MCP } from "@/app/api/mcp/route"

/** POST JSON-RPC em `/api/mcp` com Bearer opcional. */
export function chamadaMcp(token: string | null, body: unknown) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  }
  if (token) headers.authorization = `Bearer ${token}`
  return POST_MCP(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  )
}
