import "dotenv/config"

import { prepararBancoDeTeste, urlBancoDeTeste } from "./banco-de-teste"

prepararBancoDeTeste()
  .then(() => console.info(`Banco de testes pronto: ${new URL(urlBancoDeTeste()).pathname.slice(1)}`))
  .catch((erro: unknown) => {
    console.error(erro)
    process.exitCode = 1
  })
