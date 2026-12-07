// Filtra el catálogo fuera del hilo principal. Solo recibe datos públicos de productos.
self.onmessage = ({ data }) => {
  const { requestId, products, categoryLabels, search, onlyAvailable, language } = data
  const term = search.trim().toLocaleLowerCase(language)
  const ids = []
  let available = 0

  for (const product of products) {
    if (product.isAvailable) available += 1
    const name = product.name.toLocaleLowerCase(language)
    const category = (categoryLabels[product.category] || product.category).toLocaleLowerCase(language)
    if ((term === '' || name.includes(term) || category.includes(term)) &&
        (!onlyAvailable || product.isAvailable)) {
      ids.push(product.id)
    }
  }

  self.postMessage({ requestId, ids, available })
}
