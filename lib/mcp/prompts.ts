import type { McpServer } from "@modelcontextprotocol/server"

/** Prompts atalhos de conversa no servidor MCP (#233). */
export function registrarPromptsMcp(server: McpServer): void {
  server.registerPrompt(
    "como_esta_o_dia",
    {
      title: "Como está o dia",
      description: "Atalho para consultar o resumo operacional do dia.",
    },
    () => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: "Use pratio_resumo_hoje para ver como está o dia. Se precisar de mais detalhes, consulte pratio_agenda, pratio_producao (ou pratio_ordem_do_dia) e pratio_alertas.",
          },
        },
      ],
    }),
  )

  server.registerPrompt(
    "fechar_este_pedido",
    {
      title: "Fechar este pedido",
      description: "Atalho para buscar o pedido, preparar status ou pagamento e confirmar.",
    },
    () => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: "Busque o pedido com pratio_pedidos ou pratio_pedido_detalhe. Prepare a mudança de status com pratio_pedido_mudar_status ou o pagamento com pratio_pedido_registrar_pagamento, e só grave chamando pratio_acao_confirmar. Lembre-se: em pratio_pedido_preparar, confirmarAoCriar não grava o pedido sozinho — ele apenas define se o pedido nasce confirmado após pratio_acao_confirmar.",
          },
        },
      ],
    }),
  )
}
