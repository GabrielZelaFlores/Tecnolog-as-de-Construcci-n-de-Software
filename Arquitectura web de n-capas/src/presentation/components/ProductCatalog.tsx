'use client'

// GUIA DE EXPOSICION: componente STATEFUL.
// Guarda la busqueda y el filtro de disponibilidad para organizar el catalogo.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Search } from 'lucide-react'
import { ProductList, type ProductItem } from './ProductList'
import { ProductSummary } from './ProductSummary'
import { useCategoryLabel, useI18n } from '@/i18n/I18nProvider'

interface ProductCatalogProps {
  products: ProductItem[]
  onDelete: (id: string) => void
  deletingId: string | null
}

// STATEFUL 2: guarda el texto de búsqueda y el filtro de disponibilidad.
export function ProductCatalog({ products, onDelete, deletingId }: ProductCatalogProps) {
  const { language, t } = useI18n()
  const categoryLabel = useCategoryLabel()
  const [search, setSearch] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const workerRef = useRef<Worker | null>(null)
  const requestRef = useRef(0)
  const [workerResult, setWorkerResult] = useState<{ ids: string[]; available: number } | null>(null)

  useEffect(() => {
    const worker = new Worker('/catalog-worker.js')
    workerRef.current = worker
    worker.onmessage = (event: MessageEvent<{ requestId: number; ids: string[]; available: number }>) => {
      if (event.data.requestId === requestRef.current) {
        setWorkerResult({ ids: event.data.ids, available: event.data.available })
      }
    }
    worker.onerror = () => {
      workerRef.current?.terminate()
      workerRef.current = null
      setWorkerResult(null)
    }
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!workerRef.current) return
    const requestId = ++requestRef.current
    setWorkerResult(null)
    workerRef.current.postMessage({
      requestId,
      products: products.map(({ id, name, category, isAvailable }) => ({ id, name, category, isAvailable })),
      categoryLabels: Object.fromEntries(products.map(({ category }) => [category, categoryLabel(category)])),
      search,
      onlyAvailable,
      language,
    })
  }, [products, search, onlyAvailable, language, categoryLabel])

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(language)
    return products.filter((product) => {
      const matchesText = term === '' ||
        product.name.toLocaleLowerCase(language).includes(term) ||
        categoryLabel(product.category).toLocaleLowerCase(language).includes(term)
      return matchesText && (!onlyAvailable || product.isAvailable)
    })
  }, [products, search, onlyAvailable, language, categoryLabel])

  const visibleProducts = useMemo(() => {
    if (!workerResult) return filteredProducts
    const byId = new Map(products.map((product) => [product.id, product]))
    return workerResult.ids.flatMap((id) => {
      const product = byId.get(id)
      return product ? [product] : []
    })
  }, [workerResult, products, filteredProducts])

  const available = workerResult?.available ?? products.filter((product) => product.isAvailable).length

  return (
    <>
      <ProductSummary total={products.length} available={available}
        outOfStock={products.length - available} />
      <div className="mb-4 flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder={t('searchPlaceholder')} className="pl-9"
            aria-label={t('searchLabel')} />
        </div>
        <div className="flex items-center gap-2">
          <Switch id="only-available" checked={onlyAvailable}
            onCheckedChange={setOnlyAvailable} />
          <Label htmlFor="only-available">{t('onlyAvailable')}</Label>
        </div>
      </div>
      <ProductList products={visibleProducts} onDelete={onDelete}
        deletingId={deletingId}
        emptyMessage={products.length > 0 ? t('noMatches') : undefined} />
    </>
  )
}
