import { describe, expect, it } from "vitest"
import sharp from "sharp"
import { prepararImagemParaVisao } from "./imagem-para-visao"

describe("prepararImagemParaVisao", () => {
  it("reduz imagem grande para JPEG menor", async () => {
    const original = await sharp({
      create: { width: 3200, height: 2400, channels: 3, background: { r: 240, g: 240, b: 240 } },
    })
      .png()
      .toBuffer()

    const preparada = await prepararImagemParaVisao(original)
    const meta = await sharp(preparada.buffer).metadata()

    expect(preparada.mimeType).toBe("image/jpeg")
    expect(meta.width ?? 0).toBeLessThanOrEqual(1600)
    expect(meta.height ?? 0).toBeLessThanOrEqual(1600)
    expect(preparada.buffer.byteLength).toBeLessThan(original.byteLength)
  })
})
