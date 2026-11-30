import type { EventoNotificacao } from "@/lib/generated/prisma/enums"

/**
 * Modelos padrão de mensagem por evento (seção 9.5). São copiados para o tenant
 * (`ModeloMensagem`) no onboarding. Variáveis: {{cliente}}, {{numero}}, {{negocio}},
 * {{total}}, {{link}}.
 */
export const MODELOS_MENSAGEM_PADRAO: Readonly<Record<EventoNotificacao, string>> = {
  PEDIDO_RECEBIDO:
    "Olá, {{cliente}}! Recebemos o seu pedido #{{numero}} na {{negocio}}. Total: {{total}}. Acompanhe: {{link}}",
  PEDIDO_CONFIRMADO:
    "Olá, {{cliente}}! O seu pedido #{{numero}} foi confirmado. Obrigado por escolher a {{negocio}}! Acompanhe: {{link}}",
  EM_PRODUCAO:
    "Olá, {{cliente}}! O seu pedido #{{numero}} já está em produção na {{negocio}}. Acompanhe: {{link}}",
  PRONTO: "Olá, {{cliente}}! O seu pedido #{{numero}} está pronto. Acompanhe: {{link}}",
  SAIU_PARA_ENTREGA:
    "Olá, {{cliente}}! O seu pedido #{{numero}} saiu para entrega. Acompanhe: {{link}}",
  ENTREGUE:
    "Olá, {{cliente}}! O seu pedido #{{numero}} foi entregue. Obrigado por comprar na {{negocio}}!",
  CANCELADO:
    "Olá, {{cliente}}. O seu pedido #{{numero}} na {{negocio}} foi cancelado. Qualquer dúvida, é só responder esta mensagem.",
  LEMBRETE_PAGAMENTO:
    "Olá, {{cliente}}! Passando para lembrar do pagamento do pedido #{{numero}} ({{total}}) na {{negocio}}. Acompanhe: {{link}}",
}

export const EVENTOS_NOTIFICACAO = Object.keys(MODELOS_MENSAGEM_PADRAO) as EventoNotificacao[]
