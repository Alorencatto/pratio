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

/** Cria um produto isolado no tenant do usuário para exercitar pedidos sem repetir o onboarding do catálogo. */
export async function criarProdutoParaPedido(email: string, precoCentavos = 1200) {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    const membro = await client.query<{ tenantId: string }>(`SELECT m."tenantId" FROM memberships m JOIN users u ON u.id = m."userId" WHERE u.email = $1 AND m.papel = 'DONO' LIMIT 1`, [email])
    const tenantId = membro.rows[0]?.tenantId
    if (!tenantId) throw new Error("Tenant do usuário de teste não encontrado.")
    const tenant = await client.query<{ slug: string }>(`SELECT slug FROM tenants WHERE id = $1`, [tenantId])
    const id = randomUUID().replaceAll("-", "").slice(0, 25)
    const nome = `Produto E2E ${id.slice(0, 8)}`
    await client.query(`INSERT INTO produtos (id, "tenantId", nome, tipo, "rotuloUnidadeVenda", "precoVendaCentavos", "custoTotalCentavos", "precoSugeridoCentavos", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'OUTRO', 'un', $4, 300, $4, NOW(), NOW())`, [id, tenantId, nome, precoCentavos])
    return { id, nome, tenantId, slug: tenant.rows[0]!.slug }
  } finally { await client.end() }
}

export async function confirmarEmailDeTeste(email: string) {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try { await client.query(`UPDATE users SET "emailVerifiedAt" = NOW() WHERE email = $1`, [email]) }
  finally { await client.end() }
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
  const linkDaGaveta = page.getByRole("link", { name: "Insumos" })
  const celular = (page.viewportSize()?.width ?? 1280) <= 768
  if (celular && !(await linkDaGaveta.isVisible())) {
    await page.getByRole("button", { name: /navega/i }).first().click()
  }
  await expect(linkDaGaveta).toBeVisible()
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

export async function prepararPlanoDoPiloto() {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    await client.query(`INSERT INTO planos_saas (id, codigo, nome, "precoMensalCentavos", "modulosIncluidos")
      VALUES ('plano-piloto-e2e', 'pro', 'Pro', 9900, ARRAY[]::"Modulo"[]) ON CONFLICT (codigo) DO NOTHING`)
  } finally {
    await client.end()
  }
}
