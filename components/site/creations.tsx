'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import {
  cn,
  formatImageUrl,
  isBijouxOrHandleCategory,
  isBijouxOrHandleProduct,
} from '@/lib/utils'
import { Reveal } from './reveal'
import { publicApi, Product, Category } from '@/lib/api'
import Link from 'next/link'
import {
  ShoppingCart,
  Sparkles,
  Flame,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import Image from 'next/image'

interface CategoryTabItem {
  id: string
  label: string
  count: number
  previewImage: string
  isUniqueTab?: boolean
}

const CATEGORY_ORDER_PRIORITY = [
  'buffet',
  'table',
  'meuble tv',
  'tv',
  'console',
  'commode',
  'chaise',
  'porte',
  'miroir',
  'coffre',
  'lustre',
  'lampe',
  'applique',
  'porte bijou',
  'porte-bijou',
  'décoration',
  'decoration',
]

function getCategorySortWeight(name: string): number {
  const norm = name.trim().toLowerCase()
  for (let i = 0; i < CATEGORY_ORDER_PRIORITY.length; i++) {
    if (norm.includes(CATEGORY_ORDER_PRIORITY[i])) {
      return i
    }
  }
  return CATEGORY_ORDER_PRIORITY.length + 1
}

function getProductPrimaryImage(p?: Product | null): string {
  if (!p || !Array.isArray(p.images) || p.images.length === 0) {
    return '/placeholder.png'
  }
  const primary = p.images.find((img) => img.isPrimary) || p.images[0]
  return formatImageUrl(primary?.imageUrl, '/placeholder.png')
}

function buildAvailableCreations(validProds: Product[], _catData: Category[]) {
  const availableProds = validProds.filter((p) => {
    return p.type !== 'CATALOGUE' && !isBijouxOrHandleProduct(p)
  })

  // Regrouper uniquement les catégories qui contiennent des pièces disponibles (aucune catégorie vide ni poignée)
  const catMap = new Map<
    string,
    { label: string; count: number; previewImage: string }
  >()

  availableProds.forEach((p) => {
    const rawName = p.category?.name?.trim()
    if (!rawName || isBijouxOrHandleCategory(rawName)) return
    const key = rawName.toLowerCase()
    const existing = catMap.get(key)
    const img = getProductPrimaryImage(p)

    if (existing) {
      existing.count += 1
      if (existing.previewImage === '/placeholder.png' && img !== '/placeholder.png') {
        existing.previewImage = img
      }
    } else {
      catMap.set(key, {
        label: rawName,
        count: 1,
        previewImage: img,
      })
    }
  })

  // Tri ordonné selon la hiérarchie showroom puis ordre alphabétique français
  const sortedCategories: CategoryTabItem[] = Array.from(catMap.values())
    .sort((a, b) => {
      const weightDiff = getCategorySortWeight(a.label) - getCategorySortWeight(b.label)
      if (weightDiff !== 0) return weightDiff
      return a.label.localeCompare(b.label, 'fr')
    })
    .map((c) => ({
      id: c.label,
      label: c.label,
      count: c.count,
      previewImage: c.previewImage,
    }))

  const uniqueProds = availableProds.filter((p) => p.type === 'PIECE_UNIQUE')
  const heroPreview = getProductPrimaryImage(
    availableProds.find((p) => p.isFeatured) || availableProds[0]
  )

  const categoryTabs: CategoryTabItem[] = [
    {
      id: 'Tout',
      label: 'Toutes les pièces',
      count: availableProds.length,
      previewImage: heroPreview,
    },
  ]

  if (uniqueProds.length > 0 && uniqueProds.length < availableProds.length) {
    categoryTabs.push({
      id: 'Pièces uniques',
      label: 'Pièces uniques',
      count: uniqueProds.length,
      previewImage: getProductPrimaryImage(uniqueProds[0]),
      isUniqueTab: true,
    })
  }

  categoryTabs.push(...sortedCategories)

  return {
    availableProds,
    categoryTabs,
  }
}

export function Creations({
  initialProducts = [],
  initialCategories = [],
}: {
  initialProducts?: Product[]
  initialCategories?: Category[]
} = {}) {
  const { addToCart } = useCart()
  const initialComputed = buildAvailableCreations(initialProducts, initialCategories)
  const [allProducts, setAllProducts] = useState<Product[]>(initialComputed.availableProds)
  const [categoryTabs, setCategoryTabs] = useState<CategoryTabItem[]>(
    initialProducts.length > 0 ? initialComputed.categoryTabs : []
  )
  const [selectedCategory, setSelectedCategory] = useState<string>('Tout')
  const [loading, setLoading] = useState(initialProducts.length === 0)

  // Navigation fluide du carrousel de catégories
  const catTrackRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollArrows = () => {
    const el = catTrackRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 8)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8)
  }

  useEffect(() => {
    updateScrollArrows()
    window.addEventListener('resize', updateScrollArrows)
    return () => window.removeEventListener('resize', updateScrollArrows)
  }, [categoryTabs])

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = catTrackRef.current
    if (!el) return
    el.scrollBy({ left: direction === 'left' ? -260 : 260, behavior: 'smooth' })
    setTimeout(updateScrollArrows, 320)
  }

  const handleSelectCategory = (
    catId: string,
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    setSelectedCategory(catId)
    if (e && catTrackRef.current) {
      const btn = e.currentTarget
      const container = catTrackRef.current
      const targetLeft =
        btn.offsetLeft - container.offsetWidth / 2 + btn.offsetWidth / 2
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
    }
  }

  async function fetchData() {
    try {
      const [prodData, catData] = await Promise.all([
        publicApi.getProducts().catch(() => []),
        publicApi.getCategories().catch(() => []),
      ])

      const validProds = Array.isArray(prodData) ? prodData : []
      if (validProds.length > 0 || allProducts.length === 0) {
        const computed = buildAvailableCreations(
          validProds,
          Array.isArray(catData) ? catData : []
        )
        setAllProducts(computed.availableProds)
        setCategoryTabs(computed.categoryTabs)
      }
    } catch (err) {
      console.error('Error fetching creations data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'Tout') return allProducts
    if (selectedCategory === 'Pièces uniques') {
      return allProducts.filter((p) => p.type === 'PIECE_UNIQUE')
    }
    return allProducts.filter(
      (p) =>
        p.category?.name?.trim().toLowerCase() ===
        selectedCategory.trim().toLowerCase()
    )
  }, [allProducts, selectedCategory])

  return (
    <section
      id="creations-disponibles"
      className="relative bg-transparent text-[#F7F4EE] py-10 md:py-16 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <Reveal className="flex flex-col items-center text-center max-w-3xl mx-auto mb-8 md:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#3B271C]/90 backdrop-blur-md border border-[#E6A635]/40 text-[#F2BD52] text-[10.5px] font-bold uppercase tracking-[0.2em] mb-3 shadow-md">
            <Sparkles className="size-3 text-[#E6A635] animate-pulse" />
            <span>Pièces Disponibles • Prêtes à Commander</span>
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-light text-gold-gradient leading-[1.08] mb-3 drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]">
            Pièces &amp; Mobilier Disponibles
          </h1>

          <p className="text-[#EAE4D9]/90 text-xs sm:text-sm md:text-base font-light leading-relaxed max-w-2xl drop-shadow-md">
            Découvrez nos œuvres d&apos;art sculptées en noyer massif disponibles immédiatement à l&apos;achat. Chaque pièce est unique, façonnée à la main dans notre atelier historique en Tunisie.
          </p>
        </Reveal>

        {/* ─── BARRE DE CATÉGORIES CHIC, MODERNE & ORDONNÉE (Style Signature Atelier Aschi) ─── */}
        {!loading && categoryTabs.length > 1 && (
          <Reveal delay={80} className="mb-8 sm:mb-10">
            <div className="relative mx-auto max-w-5xl rounded-[2rem] bg-[#2B1B13]/80 border border-[#E6A635]/30 backdrop-blur-xl shadow-[0_18px_45px_rgba(0,0,0,0.65)] px-3 sm:px-5 py-3.5 sm:py-4">
              {/* Filet doré décoratif supérieur */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#F3C45E]/70 to-transparent" />

              {/* Flèche gauche (Desktop si débordement) */}
              {canScrollLeft && (
                <div className="absolute left-1 inset-y-1 z-20 hidden md:flex items-center pl-1 pr-6 rounded-l-[1.8rem] bg-gradient-to-r from-[#2B1B13] via-[#2B1B13]/90 to-transparent pointer-events-none">
                  <button
                    type="button"
                    onClick={() => scrollCategories('left')}
                    aria-label="Catégories précédentes"
                    className="pointer-events-auto size-9 rounded-full bg-[#1F130D]/95 hover:bg-[#3B271C] text-[#F2BD52] hover:text-white border border-[#E6A635]/55 shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <ChevronLeft className="size-4.5" />
                  </button>
                </div>
              )}

              {/* Flèche droite (Desktop si débordement) */}
              {canScrollRight && (
                <div className="absolute right-1 inset-y-1 z-20 hidden md:flex items-center pr-1 pl-6 rounded-r-[1.8rem] bg-gradient-to-l from-[#2B1B13] via-[#2B1B13]/90 to-transparent pointer-events-none">
                  <button
                    type="button"
                    onClick={() => scrollCategories('right')}
                    aria-label="Catégories suivantes"
                    className="pointer-events-auto size-9 rounded-full bg-[#1F130D]/95 hover:bg-[#3B271C] text-[#F2BD52] hover:text-white border border-[#E6A635]/55 shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <ChevronRight className="size-4.5" />
                  </button>
                </div>
              )}

              {/* Piste horizontale fluide avec médaillons photos + badges de quantité */}
              <div
                ref={catTrackRef}
                onScroll={updateScrollArrows}
                className={cn(
                  'w-full overflow-x-auto py-1 px-1 scroll-smooth overscroll-x-contain touch-pan-x snap-x snap-proximity [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden flex items-center gap-2.5 sm:gap-3.5',
                  categoryTabs.length <= 6 && 'md:justify-center'
                )}
              >
                {categoryTabs.map((cat) => {
                  const isActive = selectedCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={(e) => handleSelectCategory(cat.id, e)}
                      className={cn(
                        'group relative flex items-center gap-2.5 sm:gap-3 rounded-full pl-1.5 pr-3.5 sm:pr-4 py-1.5 shrink-0 snap-center transition-all duration-300 cursor-pointer select-none active:scale-95',
                        isActive
                          ? 'bg-gradient-to-r from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] shadow-[0_6px_22px_rgba(230,166,53,0.4)] ring-1 ring-[#F9DE96]'
                          : 'bg-[#1D120C]/85 hover:bg-[#3B271C] text-[#EAE4D9] border border-[#E6A635]/25 hover:border-[#E6A635]/70 shadow-sm'
                      )}
                    >
                      {/* Médaillon miniature photo de la catégorie */}
                      <div
                        className={cn(
                          'relative size-8 sm:size-9 rounded-full overflow-hidden shrink-0 border transition-transform duration-300 group-hover:scale-105',
                          isActive
                            ? 'border-[#1A110B]/30 bg-[#1A110B]'
                            : 'border-[#E6A635]/40 bg-[#150D09]'
                        )}
                      >
                        <img
                          src={cat.previewImage}
                          alt={cat.label}
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover"
                          onError={(e) => {
                            ;(e.target as HTMLImageElement).src = '/placeholder.png'
                          }}
                        />
                        {cat.isUniqueTab && (
                          <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                            <Flame className="size-3.5 text-[#F3C45E] drop-shadow" />
                          </span>
                        )}
                      </div>

                      {/* Nom + compteur élégant */}
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] whitespace-nowrap transition-colors',
                            isActive
                              ? 'text-[#1A110B]'
                              : 'text-[#F7F4EE]/90 group-hover:text-[#F2BD52]'
                          )}
                        >
                          {cat.label}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold transition-colors',
                            isActive
                              ? 'bg-[#1A110B]/18 text-[#1A110B]'
                              : 'bg-[#E6A635]/15 text-[#F2BD52] border border-[#E6A635]/30'
                          )}
                        >
                          {cat.count}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Barre discrète de contexte sous les catégories */}
              <div className="mt-3 pt-2.5 border-t border-[#E6A635]/15 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px]">
                <div className="flex items-center gap-2 text-[#EAE4D9]/80">
                  <span className="text-[#F2BD52]">✦</span>
                  <span className="font-heading text-sm text-[#F7F4EE] tracking-wide">
                    {selectedCategory === 'Tout'
                      ? 'Collection Complète Disponible'
                      : selectedCategory}
                  </span>
                  <span className="text-[#EAE4D9]/45">•</span>
                  <span className="text-[#F2BD52] font-semibold">
                    {filteredProducts.length}{' '}
                    {filteredProducts.length > 1 ? 'pièces prêtes' : 'pièce prête'}
                  </span>
                </div>

                {selectedCategory !== 'Tout' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('Tout')}
                    className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider font-bold text-[#F2BD52]/85 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="size-3" />
                    <span>Voir tout</span>
                  </button>
                )}
              </div>
            </div>
          </Reveal>
        )}

        {/* Product Grid */}
        <div className="mt-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="size-8 animate-spin rounded-full border-2 border-[#E6A635] border-t-transparent" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center text-[#EAE4D9]/70 bg-[#3B271C]/60 rounded-3xl border border-[#E6A635]/25 p-8">
              <p className="text-base font-light mb-3">
                Aucune pièce disponible dans cette catégorie pour le moment.
              </p>
              <Link
                href="/contact"
                className="btn-sheen px-6 py-2.5 rounded-full bg-gradient-to-r from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] text-xs font-bold uppercase tracking-wider"
              >
                Commander sur-mesure
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((item, i) => {
                const name = item.name
                const image = getProductPrimaryImage(item)
                const meta = `${item.materials || 'Noyer noble massif'} · ${
                  item.dimensions || 'Dimensions sur-mesure'
                }`
                const price = item.price
                  ? `${item.price.toLocaleString('fr-FR')} DT`
                  : 'Sur demande'
                const link = `/produits/${item.id}`
                const isUnique = item.type === 'PIECE_UNIQUE'

                return (
                  <Reveal key={item.id} delay={i * 60}>
                    <article className="group relative overflow-hidden rounded-2xl bg-[#3B271C]/90 border border-[#E6A635]/35 backdrop-blur-xl shadow-[0_15px_35px_rgba(0,0,0,0.6)] hover:border-[#E6A635]/80 hover:bg-[#442E20]/95 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between">
                      {/* Photo Frame */}
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#241812]">
                        <Image
                          src={image}
                          alt={name}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#3B271C] via-transparent to-transparent opacity-80" />

                        {/* Badges */}
                        {isUnique ? (
                          <span className="absolute left-3.5 top-3.5 flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-600 to-amber-700 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-white shadow-md ring-1 ring-amber-400/40">
                            <Flame className="size-2.5 text-yellow-300" />
                            Pièce unique
                          </span>
                        ) : (
                          <span className="absolute left-3.5 top-3.5 rounded-full bg-[#241812]/90 border border-[#E6A635]/40 px-2.5 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#F2BD52]">
                            Disponible
                          </span>
                        )}
                      </div>

                      {/* Card Content */}
                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between text-left">
                        <div>
                          <span className="text-[9.5px] uppercase tracking-[0.18em] text-[#F2BD52] font-semibold block mb-1">
                            {item.category?.name || "Mobilier d'art"}
                          </span>

                          <h3 className="font-heading text-lg sm:text-xl font-normal text-[#F7F4EE] group-hover:text-white transition-colors leading-tight mb-1">
                            {name}
                          </h3>

                          <p className="text-[11.5px] font-light text-[#EAE4D9]/85 line-clamp-1 mb-3">
                            {meta}
                          </p>
                        </div>

                        {/* Price & Action Row */}
                        <div className="pt-3 border-t border-[#E6A635]/25 flex items-center justify-between gap-2">
                          <span className="font-heading text-base sm:text-lg text-gold-gradient font-medium">
                            {price}
                          </span>

                          <div className="flex items-center gap-2">
                            <Link
                              href={link}
                              className="text-[11px] font-semibold uppercase tracking-wider text-[#EAE4D9] hover:text-[#F2BD52] transition-colors"
                            >
                              Détails
                            </Link>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                addToCart(item)
                              }}
                              className="btn-sheen rounded-full bg-gradient-to-r from-[#F3C45E] via-[#E6A635] to-[#C78318] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#1A110B] transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                            >
                              <ShoppingCart className="size-3" />
                              <span>Commander</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
