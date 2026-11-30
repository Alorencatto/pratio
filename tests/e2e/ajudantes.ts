import { randomUUID } from "node:crypto"

import { expect, type Page } from "@playwright/test"
import { Client } from "pg"

import { urlBancoDeTeste } from "../banco-de-teste"

const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025"
export const SENHA = "senha-e2e-segura-123"

export function novoUsuario() {
  const id = randomUUID().slice(0, 8)
  return { id, nomeNegocio: `Doces ${id}`, nome: `Dona ${id}`, email: `e2e-${id}@teste.local`, senha: SENHA }
}

export async function cadastrarPelaTela(page: Page, usuario = novoUsuario()) {
  await page.goto("/cadastro")
  await page.getByLabel("Nome do negócio").fill(usuario.nomeNegocio)
  await page.getByLabel("Seu nome").fill(usuario.nome)
  await page.getByLabel("E-mail").fill(usuario.email)
  await page.getByLabel("Senha", { exact: true }).fill(usuario.senha)
  await page.getByRole("checkbox", { name: /aceito os termos/ }).check()
  await page.getByRole("button", { name: "Criar conta" }).click()
  await expect(page).toHaveURL(/\/hoje$/)
  return usuario
}

export async function entrarPelaTela(page: Page, email: string, senha: string) {
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel("Senha", { exact: true }).fill(senha)
  await page.getByRole("button", { name: "Entrar" }).click()
}

/** Abre o menu do usuário e sai. No desktop o item é `menuitem`; no celular (folha) é `button`. */
export async function sairPelaTela(page: Page, nomeDoUsuario: string) {
  await page.getByRole("button", { name: nomeDoUsuario }).click()
  await page.getByRole("menuitem", { name: "Sair" }).or(page.getByRole("button", { name: "Sair" })).click()
  await expect(page).toHaveURL(/\/login$/)
}

/** Abre a navegação lateral quando estamos no celular (no desktop ela já está visível). */
export async function garantirNavegacaoVisivel(page: Page) {
  const link = page.getByRole("link", { name: "Hoje" })
  if (await link.isVisible()) return
  await page.getByRole("button", { name: /navega/i }).first().click()
  await expect(link).toBeVisible()
}

/** Procura no Mailpit o último e-mail enviado ao endereço e devolve o primeiro link do texto. */
export async function linkDoUltimoEmail(para: string, contem: string): Promise<string> {
  for (let tentativa = 0; tentativa < 30; tentativa++) {
    const busca = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${para}`)}`)
    const { messages } = (await busca.json()) as { messages: { ID: string; Subject: string }[] }
    for (const m of messages) {
      const detalhe = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as { Text: string }
      const link = detalhe.Text.match(/https?:\/\/\S+/)?.[0]
      if (link?.includes(contem)) return link
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`E-mail com "${contem}" para ${para} não chegou ao Mailpit.`)
}

/** Promove um usuário a equipe da plataforma direto no banco de testes. */
export async function tornarSuperAdmin(email: string) {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    await client.query(`UPDATE users SET "superAdmin" = true WHERE email = $1`, [email])
  } finally {
    await client.end()
  }
}
