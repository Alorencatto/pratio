import { z } from "zod"

const esquemaEnv = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET deve ter ao menos 32 caracteres."),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET deve ter ao menos 32 caracteres."),
  APP_URL: z.url(),
  CRON_SECRET: z.string().min(32).optional().or(z.literal("")),
  /** Segredo compartilhado com o n8n (header X-Pratio-Assistente-Segredo). Mín. 32 caracteres. */
  PRATIO_ASSISTENTE_SEGREDO: z.string().min(32).optional().or(z.literal("")),
  PAYMENT_GATEWAY: z.enum(["asaas"]).default("asaas"),
  ASAAS_API_KEY: z.string().optional().or(z.literal("")),
  ASAAS_API_URL: z.url().default("https://api-sandbox.asaas.com/v3"),
  ASAAS_WEBHOOK_TOKEN: z.string().min(32).optional().or(z.literal("")),
  IFOOD_CLIENT_ID: z.string().optional().or(z.literal("")),
  IFOOD_CLIENT_SECRET: z.string().optional().or(z.literal("")),
  /** 32 bytes em base64 ou hex (64 chars) para AES-256-GCM de tokens de integração. */
  CHAVE_CRIPTOGRAFIA_INTEGRACOES: z.string().optional().or(z.literal("")),
  CADASTRO_SOMENTE_CONVITE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  EMAIL_FROM: z.string().default("Pratio <nao-responda@pratio.local>"),
  RESEND_API_KEY: z.string().optional(),
  S3_ENDPOINT: z.string().url().optional().or(z.literal("")),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_URL: z.string().url().optional().or(z.literal("")),
  /** Apenas testes E2E: multiplica os limites do rate limit. Ignorado em produção real (valor 1). */
  RATE_LIMIT_MULTIPLICADOR: z.coerce.number().int().min(1).default(1),
})

export type Env = z.infer<typeof esquemaEnv>

let cache: Env | undefined

/** Variáveis de ambiente validadas. Lida sob demanda para não quebrar o `next build` sem `.env`. */
export function env(): Env {
  if (!cache) {
    const resultado = esquemaEnv.safeParse(process.env)
    if (!resultado.success) {
      const problemas = resultado.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")
      throw new Error(`Variáveis de ambiente inválidas: ${problemas}`)
    }
    cache = resultado.data
  }
  return cache
}

/** Somente para testes que alteram `process.env`. */
export function reiniciarEnvParaTestes(): void {
  cache = undefined
}
