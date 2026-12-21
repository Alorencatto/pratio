"""Lê uma página pública de mercado com Crawl4AI e devolve markdown em JSON.

Uso: python scripts/crawl4ai-pagina.py <url>
Respeita robots.txt via CrawlerRunConfig(check_robots_txt=True).
"""

import asyncio
import json
import sys

from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig


def responder(dados: dict) -> None:
    print(json.dumps(dados, ensure_ascii=False))


async def principal(url: str) -> None:
    try:
        browser = BrowserConfig(headless=True, verbose=False)
        run = CrawlerRunConfig(check_robots_txt=True)
        async with AsyncWebCrawler(config=browser) as crawler:
            resultado = await crawler.arun(url=url, config=run)
            markdown = getattr(resultado, "markdown", None)
            if hasattr(markdown, "raw_markdown"):
                markdown = markdown.raw_markdown
            sucesso = bool(getattr(resultado, "success", False))
            erro = None if sucesso else (getattr(resultado, "error_message", None) or "página não lida")
            texto = str(markdown or "")
            responder(
                {
                    "ok": sucesso and bool(texto.strip()),
                    "url": getattr(resultado, "url", url) or url,
                    "markdown": texto,
                    "statusCode": getattr(resultado, "status_code", None),
                    "erro": None if sucesso and texto.strip() else erro,
                }
            )
    except Exception as erro:  # noqa: BLE001 — o CLI precisa devolver JSON mesmo em falha
        responder(
            {
                "ok": False,
                "url": url,
                "markdown": "",
                "statusCode": None,
                "erro": str(erro),
            }
        )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        responder({"ok": False, "url": "", "markdown": "", "statusCode": None, "erro": "informe uma URL"})
    else:
        asyncio.run(principal(sys.argv[1]))
