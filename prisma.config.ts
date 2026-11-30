import "dotenv/config"
import { defineConfig } from "prisma/config"

// Divergência registrada em docs/decisoes/0002: `env("DATABASE_URL")` lança erro quando a
// variável não existe, o que quebra o `prisma generate` do `postinstall` em clones novos,
// no CI e em builds de imagem. `generate` não conecta ao banco; migrate e seed continuam
// exigindo a URL real (a conexão falha com mensagem clara se ela estiver vazia).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
})
