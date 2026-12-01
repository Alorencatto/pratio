#!/usr/bin/env node
/**
 * Backup lógico cifrado (AES-256-GCM) e restauração do PostgreSQL (#29).
 *
 * Uso:
 *   BACKUP_KEY=<segredo-32+chars> DATABASE_URL=... node scripts/backup-postgres.mjs backup [arquivo.sql.enc]
 *   BACKUP_KEY=<segredo-32+chars> DATABASE_URL=... node scripts/backup-postgres.mjs restore <arquivo.sql.enc>
 *
 * Em ambiente Docker local (sem pg_dump no host), passe DOCKER_PG_CONTAINER=pratio-postgres-1.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"

const [comando, arquivoArg] = process.argv.slice(2)
const databaseUrl = process.env.DATABASE_URL
const chaveBruta = process.env.BACKUP_KEY
const container = process.env.DOCKER_PG_CONTAINER

if (!comando || !["backup", "restore"].includes(comando)) {
  console.error("Uso: node scripts/backup-postgres.mjs <backup|restore> [arquivo]")
  process.exit(1)
}
if (!databaseUrl || !chaveBruta || chaveBruta.length < 16) {
  console.error("Defina DATABASE_URL e BACKUP_KEY (mínimo 16 caracteres).")
  process.exit(1)
}

const chave = createHash("sha256").update(chaveBruta).digest()
const url = new URL(databaseUrl)
const dbName = url.pathname.replace(/^\//, "")
const dbUser = decodeURIComponent(url.username || "pratio")

function rodarComandoDb(bin, args, input) {
  if (container) {
    return execFileSync("docker", ["exec", "-i", container, bin, "-U", dbUser, ...args], {
      input,
      maxBuffer: 100 * 1024 * 1024,
    })
  }
  return execFileSync(bin, [databaseUrl, ...args], {
    input,
    maxBuffer: 100 * 1024 * 1024,
  })
}

if (comando === "backup") {
  const destino = arquivoArg || `backup-${dbName}-${new Date().toISOString().replace(/[:.]/g, "-")}.sql.enc`
  const inicio = Date.now()
  const dump = rodarComandoDb("pg_dump", container ? ["--no-owner", "--no-acl", dbName] : ["--no-owner", "--no-acl"])
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", chave, iv)
  const cifrado = Buffer.concat([cipher.update(dump), cipher.final()])
  const tag = cipher.getAuthTag()
  writeFileSync(destino, Buffer.concat([iv, tag, cifrado]))
  console.info(
    JSON.stringify({
      operacao: "backup_postgres",
      arquivo: destino,
      bytesOriginais: dump.length,
      bytesCifrados: cifrado.length + 28,
      duracaoMs: Date.now() - inicio,
    }),
  )
} else {
  if (!arquivoArg) {
    console.error("Informe o caminho do arquivo .sql.enc para restaurar.")
    process.exit(1)
  }
  const inicio = Date.now()
  const bruto = readFileSync(arquivoArg)
  const iv = bruto.subarray(0, 12)
  const tag = bruto.subarray(12, 28)
  const cifrado = bruto.subarray(28)
  const decipher = createDecipheriv("aes-256-gcm", chave, iv)
  decipher.setAuthTag(tag)
  const sql = Buffer.concat([decipher.update(cifrado), decipher.final()])
  rodarComandoDb("psql", container ? ["-v", "ON_ERROR_STOP=1", "-d", dbName] : ["-v", "ON_ERROR_STOP=1"], sql)
  console.info(
    JSON.stringify({
      operacao: "restore_postgres",
      banco: dbName,
      bytesRestaurados: sql.length,
      duracaoMs: Date.now() - inicio,
    }),
  )
}
