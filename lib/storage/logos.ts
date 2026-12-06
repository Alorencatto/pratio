import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"
import sharp from "sharp"

import { env } from "@/lib/config/env"
import { ErroDeNegocio } from "@/lib/http/erros"

const TAMANHO_MAXIMO = 2 * 1024 * 1024
const TIPOS_ACEITOS = new Set(["image/jpeg", "image/png", "image/webp"])

export interface LogoArmazenado {
  chave: string
  url: string
}

function configuracaoS3Disponivel() {
  const configuracao = env()
  return Boolean(configuracao.S3_BUCKET && configuracao.S3_ACCESS_KEY_ID && configuracao.S3_SECRET_ACCESS_KEY && configuracao.S3_PUBLIC_URL)
}

function raizLocal() {
  return path.join(process.cwd(), ".data", "uploads")
}

function chaveValidaDoTenant(tenantId: string, chave: string): boolean {
  return new RegExp(`^logos/${tenantId}/[0-9a-f-]{36}\\.webp$`, "i").test(chave)
}

function clienteS3() {
  const configuracao = env()
  return new S3Client({
    endpoint: configuracao.S3_ENDPOINT || undefined,
    region: configuracao.S3_REGION,
    forcePathStyle: Boolean(configuracao.S3_ENDPOINT),
    credentials: {
      accessKeyId: configuracao.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: configuracao.S3_SECRET_ACCESS_KEY ?? "",
    },
  })
}

async function normalizarLogo(arquivo: File): Promise<Buffer> {
  if (!TIPOS_ACEITOS.has(arquivo.type)) {
    throw new ErroDeNegocio(422, "LOGO_INVALIDO", "Envie uma imagem PNG, JPEG ou WebP.")
  }
  if (arquivo.size > TAMANHO_MAXIMO) {
    throw new ErroDeNegocio(422, "LOGO_GRANDE", "O logo pode ter no máximo 2 MB.")
  }
  try {
    const imagem = sharp(Buffer.from(await arquivo.arrayBuffer()), { failOn: "error", limitInputPixels: 16_000_000 })
    const metadados = await imagem.metadata()
    if (!metadados.format || !["jpeg", "png", "webp"].includes(metadados.format)) {
      throw new Error("Formato não permitido")
    }
    if (!metadados.width || !metadados.height || metadados.width * metadados.height > 16_000_000) {
      throw new Error("Dimensões inválidas")
    }
    return await imagem
      .rotate()
      .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer()
  } catch {
    throw new ErroDeNegocio(422, "LOGO_INVALIDO", "Não foi possível ler a imagem enviada.")
  }
}

/** Armazena sempre uma versão WebP normalizada; no desenvolvimento usa disco local. */
export async function armazenarLogo(tenantId: string, slug: string, arquivo: File): Promise<LogoArmazenado> {
  const bytes = await normalizarLogo(arquivo)
  const chave = `logos/${tenantId}/${randomUUID()}.webp`
  const configuracao = env()
  if (configuracaoS3Disponivel()) {
    await clienteS3().send(
      new PutObjectCommand({
        Bucket: configuracao.S3_BUCKET,
        Key: chave,
        Body: bytes,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    )
    const base = configuracao.S3_PUBLIC_URL!
    return { chave, url: `${base.replace(/\/$/, "")}/${chave}` }
  }
  if (configuracao.NODE_ENV === "production") {
    throw new ErroDeNegocio(503, "ARMAZENAMENTO_INDISPONIVEL", "O armazenamento de imagens não está configurado.")
  }
  const destino = path.join(raizLocal(), chave)
  await mkdir(path.dirname(destino), { recursive: true })
  await writeFile(destino, bytes)
  // Em desenvolvimento o logo é servido pela rota autenticada do negócio (sem URL pública por slug).
  void slug
  return { chave, url: `/api/v1/negocio/logo?v=${chave.split("/").at(-1)?.replace(/\.webp$/i, "") ?? randomUUID()}` }
}

/** Apaga somente chaves do próprio armazenamento do Pratio; URLs externas nunca são tocadas. */
export async function removerLogo(tenantId: string, chave: string | null | undefined): Promise<void> {
  if (!chave || !chaveValidaDoTenant(tenantId, chave)) return
  const configuracao = env()
  if (configuracaoS3Disponivel()) {
    await clienteS3().send(new DeleteObjectCommand({ Bucket: configuracao.S3_BUCKET, Key: chave }))
    return
  }
  if (configuracao.NODE_ENV !== "production") {
    await rm(path.join(raizLocal(), chave), { force: true })
  }
}

/** Caminho local do logo no desenvolvimento (rota autenticada de mídia). */
export function caminhoLocalDoLogo(tenantId: string, nomeDoArquivo: string): string | null {
  const chave = `logos/${tenantId}/${nomeDoArquivo}`
  if (!chaveValidaDoTenant(tenantId, chave)) return null
  return path.join(raizLocal(), chave)
}

/** Logos estáticos do seed/demo em `public/marcas/` (ex.: `/marcas/da-gabs.webp`). */
function caminhoPublicoDoLogo(logoUrl: string | null | undefined): string | null {
  if (!logoUrl) return null
  const match = /^\/marcas\/([a-z0-9][a-z0-9_-]*\.(?:webp|png|jpe?g))$/i.exec(logoUrl.trim())
  if (!match) return null
  return path.join(process.cwd(), "public", "marcas", match[1]!)
}

async function pngParaPdf(bytes: Uint8Array) {
  // jsPDF lida mal com PNG com alpha; achata em fundo branco.
  const { data, info } = await sharp(bytes, { limitInputPixels: 16_000_000 })
    .rotate()
    .resize(320, 320, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .png()
    .toBuffer({ resolveWithObject: true })
  return { bytes: data, largura: info.width, altura: info.height }
}

/**
 * Lê o logo do negócio para o PDF: chave no armazenamento (upload) ou URL estática `/marcas/…`.
 * Sempre devolve PNG opaco — o jsPDF não renderiza bem transparência.
 */
export async function lerLogoParaPdf(
  tenantId: string,
  chave: string | null,
  logoUrl?: string | null,
) {
  try {
    let bytes: Uint8Array | undefined
    if (chave && chaveValidaDoTenant(tenantId, chave)) {
      if (configuracaoS3Disponivel()) {
        const cliente = clienteS3()
        try {
          const objeto = await cliente.send(new GetObjectCommand({ Bucket: env().S3_BUCKET, Key: chave }), {
            abortSignal: AbortSignal.timeout(3000),
          })
          bytes = await objeto.Body?.transformToByteArray()
        } finally {
          cliente.destroy()
        }
      } else if (env().NODE_ENV !== "production") {
        bytes = await readFile(path.join(raizLocal(), chave))
      }
    }
    if (!bytes) {
      const publico = caminhoPublicoDoLogo(logoUrl)
      if (publico) bytes = await readFile(publico)
    }
    if (!bytes) return null
    return await pngParaPdf(bytes)
  } catch {
    return null
  }
}

/** True quando o negócio tem logo de upload ou marca estática utilizável no PDF/prévia. */
export function negocioTemLogo(logoChave: string | null | undefined, logoUrl?: string | null) {
  return Boolean((logoChave && logoChave.length > 0) || caminhoPublicoDoLogo(logoUrl))
}
