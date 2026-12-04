import sharp from "sharp"

/** Lado máximo suficiente para ler cupom sem estourar tokens/tempo em modelos :free. */
const LADO_MAXIMO_PX = 1600
const QUALIDADE_JPEG = 72

/**
 * Redimensiona e recompressa a foto para envio multimodal.
 * Corrige orientação EXIF e padroniza em JPEG.
 */
export async function prepararImagemParaVisao(
  arquivo: Buffer,
): Promise<{ buffer: Buffer; mimeType: "image/jpeg" }> {
  const meta = await sharp(arquivo, { failOn: "none" }).metadata()
  const precisaReduzir =
    (meta.width ?? 0) > LADO_MAXIMO_PX || (meta.height ?? 0) > LADO_MAXIMO_PX

  let pipeline = sharp(arquivo, { failOn: "none" }).rotate()
  if (precisaReduzir) {
    pipeline = pipeline.resize({
      width: LADO_MAXIMO_PX,
      height: LADO_MAXIMO_PX,
      fit: "inside",
      withoutEnlargement: true,
    })
  }

  const buffer = await pipeline.jpeg({ quality: QUALIDADE_JPEG, mozjpeg: true }).toBuffer()
  return { buffer, mimeType: "image/jpeg" }
}
