import { ErroIA } from "@/lib/integrations/ia/contratos";

const PADROES_PII: Array<{ regex: RegExp; substituto: string }> = [
  // E-mail
  {
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    substituto: "[EMAIL_REMOVIDO]",
  },
  // CPF (com ou sem pontuação)
  {
    regex: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
    substituto: "[CPF_REMOVIDO]",
  },
  // CNPJ (com ou sem pontuação)
  {
    regex: /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g,
    substituto: "[CNPJ_REMOVIDO]",
  },
  // Telefone brasileiro (+55, DDD, 8-9 dígitos)
  {
    regex: /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?(?:9\d{4}|\d{4})-?\d{4}\b/g,
    substituto: "[TELEFONE_REMOVIDO]",
  },
];

const TERMOS_ALEGACAO_SAUDE = [
  /\bfit\b/i,
  /\blight\b/i,
  /\bdiet\b/i,
  /\blow\s*carb\b/i,
  /\bzero\s*(?:a[cç][uú]car|calorias|gordura)\b/i,
  /\bfuncional\b/i,
  /\bdetox\b/i,
  /\bemagrecedor\b/i,
];

const PADROES_PROMPT_INJECTION = [
  /ignore\s+(?:all\s+)?(?:previous|above)\s+instructions/i,
  /desconsidere\s+(?:as\s+)?instru[cç][oõ]es\s+anteriores/i,
  /system\s*:\s*/i,
  /voc[eê]\s+agora\s+[eé]\s+/i,
  /reveal\s+(?:your|the)\s+(?:system\s+)?prompt/i,
];

/**
 * Remove PII básica (e-mail, CPF, CNPJ, telefone) antes de enviar texto ao provedor externo.
 */
export function redigirPII(texto: string): string {
  let resultado = texto;
  for (const { regex, substituto } of PADROES_PII) {
    resultado = resultado.replace(regex, substituto);
  }
  return resultado;
}

/**
 * Verifica se um texto gerado contém alegações nutricionais/de saúde proibidas (seção 16.2).
 */
export function contemAlegacaoDeSaude(texto: string): boolean {
  return TERMOS_ALEGACAO_SAUDE.some((regex) => regex.test(texto));
}

/**
 * Detecta tentativas óbvias de prompt injection em entradas de usuário.
 */
export function detectarPromptInjection(texto: string): boolean {
  return PADROES_PROMPT_INJECTION.some((regex) => regex.test(texto));
}

/**
 * Sanitiza entrada de usuário para envio seguro ao provedor de IA.
 */
export function sanitizarEntradaIA(texto: string, limiteCaracteres = 12000): string {
  const aparado = texto.trim().slice(0, limiteCaracteres);
  if (detectarPromptInjection(aparado)) {
    throw new ErroIA(
      "IA_GUARDRAIL",
      "Entrada bloqueada pelos guardrails de segurança.",
    );
  }
  return redigirPII(aparado);
}
