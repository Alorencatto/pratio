import { prepararBancoDeTeste, urlBancoDeTeste } from "../banco-de-teste"

/** Roda uma vez antes de toda a suíte de integração, no processo principal (fora dos workers). */
export default async function setup() {
  await prepararBancoDeTeste(urlBancoDeTeste())
}
