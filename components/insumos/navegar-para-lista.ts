/** A navegação completa descarta a lista em cache após uma gravação. */
export function navegarParaListaDeInsumos() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- router.push reutiliza a lista anterior em cache.
  window.location.assign("/insumos")
}
