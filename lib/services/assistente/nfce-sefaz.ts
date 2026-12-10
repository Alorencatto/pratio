import {
  extrairNfceSpDoTexto,
  htmlNfceParaTexto,
  normalizarUrlNfceSp,
  type NfceSpExtraida,
} from "@/lib/domain/nfce-sefaz-sp"
import { ErroDeNegocio } from "@/lib/http/erros"

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

export type RespostaNfceSefaz =
  | {
      ok: true
      url: string
      urlFinal: string
      texto: string
      nfce: NfceSpExtraida
    }
  | {
      ok: false
      code: string
      error: string
      url: string
      urlFinal: string
      texto: string
      nfce: null
    }

/**
 * Busca a página pública da NFC-e SP a partir da URL do QR.
 * Roda no Pratio (Vercel). IPs de cloud costumam levar WAF `Request Rejected` —
 * nesse caso devolve `ok: false` / `SEFAZ_WAF` para o n8n cair no fallback OCR.
 */
export async function buscarNfceSpPelaUrlDoQr(urlBruta: string): Promise<RespostaNfceSefaz> {
  const url = normalizarUrlNfceSp(urlBruta)
  if (!url) {
    throw new ErroDeNegocio(
      422,
      "URL_NFCE_INVALIDA",
      "Informe a URL https do QR Code da NFC-e de São Paulo.",
    )
  }

  let resposta: Response
  try {
    resposta = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "User-Agent": UA,
        "Cache-Control": "no-cache",
        "Upgrade-Insecure-Requests": "1",
        Referer: "https://www.nfce.fazenda.sp.gov.br/",
      },
      signal: AbortSignal.timeout(45_000),
    })
  } catch (erro) {
    const msg = erro instanceof Error ? erro.message : String(erro)
    throw new ErroDeNegocio(
      502,
      "SEFAZ_INDISPONIVEL",
      `Não foi possível conectar ao portal SEFAZ-SP (${msg}).`,
    )
  }

  const urlFinal = resposta.url || url
  if (!resposta.ok) {
    throw new ErroDeNegocio(
      502,
      "SEFAZ_HTTP",
      `O portal SEFAZ-SP respondeu HTTP ${resposta.status}.`,
    )
  }

  const html = await resposta.text()
  const texto = htmlNfceParaTexto(html).slice(0, 50_000)

  if (/Request Rejected|The requested URL was rejected/i.test(texto)) {
    return {
      ok: false,
      code: "SEFAZ_WAF",
      error: "O portal SEFAZ-SP bloqueou a consulta automática (WAF).",
      url,
      urlFinal,
      texto,
      nfce: null,
    }
  }
  if (/Hash QR Code inv[aá]lido/i.test(texto)) {
    throw new ErroDeNegocio(422, "QR_HASH_INVALIDO", "Hash QR Code inválido no portal SEFAZ-SP.")
  }
  if (/captcha/i.test(texto) && !/DOCUMENTO AUXILIAR DA NOTA FISCAL/i.test(texto)) {
    throw new ErroDeNegocio(
      502,
      "SEFAZ_CAPTCHA",
      "O portal SEFAZ-SP pediu captcha; não é possível contornar.",
    )
  }

  const nfce = extrairNfceSpDoTexto(texto)
  if (!nfce) {
    return {
      ok: false,
      code: "NFCE_PARSE",
      error: "O portal SEFAZ respondeu, mas os itens da NFC-e não puderam ser lidos.",
      url,
      urlFinal,
      texto,
      nfce: null,
    }
  }

  return {
    ok: true,
    url,
    urlFinal,
    texto,
    nfce,
  }
}
