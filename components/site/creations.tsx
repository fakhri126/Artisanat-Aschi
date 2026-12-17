'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import {
  cn,
  formatImageUrl,
  isBijouxOrHandleProduct,
} from '@/lib/utils'
import { Reveal } from './reveal'
import { publicApi, Product, Category } from '@/lib/api'
import Link from 'next/link'
import {
  ShoppingCart,
  Sparkles,
  Flame,
  RotateCcw,
  BookOpen,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import Image from 'next/image'

interface CategoryTabItem {
  id: string
  label: string
  count: number
  previewImage: string | null
}

// Ordre showroom curaté pour un affichage harmonieux et parfaitement ordonné
const CATEGORY_ORDER_PRIORITY = [
  'buffet',
  'table',
  'meuble tv',
  'tv',
  'commode',
  'console',
  'bureau',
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

// Catégories de référence de la Maison (affichées même si aucun produit n'est encore en stock)
const DEFAULT_SHOWROOM_CATEGORIES = [
  'Buffets',
  'Tables',
  'Meubles TV',
  'Commodes',
  'Bureau',
  'Chaise',
  'Portes',
  'Miroirs',
  'Coffres',
  'Lustres',
  'Lampes',
  'Appliques',
  'Porte Bijoux',
  'Décoration',
]

function isExcludedDoorHandleCategory(name: string | null | undefined): boolean {
  if (!name) return true
  const n = name.toLowerCase().trim()
  // Toujours conserver "Porte Bijoux" / "Porte-Bijoux"
  if (n.includes('porte bijou') || n.includes('porte-bijou')) return false
  return (
    n.includes('bijoux de porte') ||
    n.includes('bijou de porte') ||
    n.includes('poignée') ||
    n.includes('poignee') ||
    n.includes('bouton') ||
    n.includes('ronds') ||
    n.includes('ovales') ||
    n === 'cuivre'
  )
}

function getCategorySortWeight(name: string): number {
  const norm = name.trim().toLowerCase()
  if (norm.includes('porte bijou') || norm.includes('porte-bijou')) {
    return CATEGORY_ORDER_PRIORITY.indexOf('porte bijou')
  }
  for (let i = 0; i < CATEGORY_ORDER_PRIORITY.length; i++) {
    if (norm.includes(CATEGORY_ORDER_PRIORITY[i])) {
      return i
    }
  }
  return CATEGORY_ORDER_PRIORITY.length + 1
}

function getProductPrimaryImage(p?: Product | null): string | null {
  if (!p || !Array.isArray(p.images) || p.images.length === 0) return null
  const primary = p.images.find((img) => img.isPrimary) || p.images[0]
  const url = formatImageUrl(primary?.imageUrl, '')
  return url && url !== '/placeholder.png' ? url : null
}

function CategoryGlyph({
  name,
  isActive,
}: {
  name: string
  isActive: boolean
}) {
  const norm = name.toLowerCase()
  const cls = cn(
    'size-4.5 transition-colors',
    isActive ? 'text-[#1A110B]' : 'text-[#F2BD52]'
  )

  if (norm.includes('buffet')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="12" rx="1.5" />
        <line x1="3" y1="9" x2="21" y2="9" />
        <line x1="12" y1="9" x2="12" y2="17" />
        <line x1="6" y1="17" x2="5" y2="20" />
        <line x1="18" y1="17" x2="19" y2="20" />
      </svg>
    )
  }
  if (norm.includes('table')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7h18v2.5H3z" />
        <path d="M6 9.5v9M18 9.5v9M12 9.5v6" />
      </svg>
    )
  }
  if (norm.includes('tv')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="11" rx="2" />
        <path d="M8 20l2-4h4l2 4" />
      </svg>
    )
  }
  if (norm.includes('commode') || norm.includes('coffre')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="14" rx="1.5" />
        <line x1="4" y1="10" x2="20" y2="10" />
        <line x1="9" y1="7" x2="15" y2="7" />
        <line x1="9" y1="14" x2="15" y2="14" />
        <line x1="6" y1="18" x2="5" y2="21" />
        <line x1="18" y1="18" x2="19" y2="21" />
      </svg>
    )
  }
  if (norm.includes('bureau')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="6" width="18" height="5" rx="1" />
        <path d="M5 11v8M19 11v8M14 11v8M14 15h5" />
      </svg>
    )
  }
  if (norm.includes('chaise')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 3h10v9H7z" />
        <path d="M5 12h14v2.5H5z" />
        <path d="M7 14.5v6.5M17 14.5v6.5" />
      </svg>
    )
  }
  if (norm.includes('porte bijou') || norm.includes('porte-bijou')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
        <path d="M2 9h20" />
      </svg>
    )
  }
  if (norm.includes('porte')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="3" width="16" height="18" rx="1.5" />
        <line x1="12" y1="3" x2="12" y2="21" />
        <circle cx="9.2" cy="12" r="0.8" fill="currentColor" />
        <circle cx="14.8" cy="12" r="0.8" fill="currentColor" />
      </svg>
    )
  }
  if (norm.includes('miroir')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="10" rx="5.5" ry="7.5" />
        <path d="M12 17.5V21M8.5 21h7" />
      </svg>
    )
  }
  if (norm.includes('lustre')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v19" />
        <path d="M7 7c0 2 2 3 5 3s5-1 5-3" />
        <path d="M5.5 13c0 2 2.8 3 6.5 3s6.5-1 6.5-3" />
        <path d="M9 21h6" />
      </svg>
    )
  }
  if (norm.includes('lampe') || norm.includes('applique')) {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 12l2.5-7h5L17 12H7z" />
        <path d="M12 12v8M8.5 20h7" />
      </svg>
    )
  }
  return <Sparkles className={cls} />
}

function buildAvailableCreations(validProds: Product[], catData: Category[]) {
  const availableProds = validProds.filter((p) => {
    return p.type !== 'CATALOGUE' && !isBijouxOrHandleProduct(p)
  })

  // 1. Collecter TOUTES les catégories (BDD + catégories produits + fallback de référence) même si 0 produit disponible
  const catMap = new Map<
    string,
    { label: string; count: number; previewImage: string | null }
  >()

  const registerCategory = (rawName?: string | null) => {
    const clean = rawName?.trim()
    if (!clean || isExcludedDoorHandleCategory(clean)) return
    const key = clean.toLowerCase()
    if (!catMap.has(key)) {
      catMap.set(key, { label: clean, count: 0, previewImage: null })
    }
  }

  if (Array.isArray(catData) && catData.length > 0) {
    catData.forEach((c) => registerCategory(c.name))
  } else {
    DEFAULT_SHOWROOM_CATEGORIES.forEach((name) => registerCategory(name))
  }

  // Enregistrer également toute catégorie rattachée aux produits disponibles
  availableProds.forEach((p) => registerCategory(p.category?.name))

  // 2. Compter les pièces disponibles et récupérer leur photo réelle
  availableProds.forEach((p) => {
    const clean = p.category?.name?.trim()
    if (!clean || isExcludedDoorHandleCategory(clean)) return
    const key = clean.toLowerCase()
    const entry = catMap.get(key)
    if (entry) {
      entry.count += 1
      if (!entry.previewImage) {
        entry.previewImage = getProductPrimaryImage(p)
      }
    }
  })

  // 3. Pour les catégories qui n'ont pas encore de pièce disponible, utiliser une photo d'illustration
  // issue du catalogue (si présente) pour un rendu médaillon ultra-chic au lieu d'un emplacement vide
  validProds.forEach((p) => {
    const clean = p.category?.name?.trim()
    if (!clean || isExcludedDoorHandleCategory(clean)) return
    const key = clean.toLowerCase()
    const entry = catMap.get(key)
    if (entry && !entry.previewImage) {
      entry.previewImage = getProductPrimaryImage(p)
    }
  })

  // 4. Trier proprement selon l'ordre showroom curaté, puis alphabétique français
  const categoryItems: CategoryTabItem[] = Array.from(catMap.values())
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

  const uniqueCount = availableProds.filter((p) => p.type === 'PIECE_UNIQUE').length

  return {
    availableProds,
    categoryItems,
    uniqueCount,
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
  const [categoryItems, setCategoryItems] = useState<CategoryTabItem[]>(
    initialComputed.categoryItems
  )
  const [uniqueCount, setUniqueCount] = useState<number>(initialComputed.uniqueCount)
  const [selectedCategory, setSelectedCategory] = useState<string>('Tout')
  const [loading, setLoading] = useState(
    initialProducts.length === 0 && initialCategories.length === 0
  )

  // Scroll fluide sur mobile pour la barre des catégories
  const mobileTrackRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkMobileScroll = () => {
    const el = mobileTrackRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 8)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8)
  }

  useEffect(() => {
    checkMobileScroll()
    window.addEventListener('resize', checkMobileScroll)
    return () => window.removeEventListener('resize', checkMobileScroll)
  }, [categoryItems])

  const scrollMobileTrack = (dir: 'left' | 'right') => {
    const el = mobileTrackRef.current
    if (!el) return
    el.scrollBy({ left: dir === 'left' ? -220 : 220, behavior: 'smooth' })
    setTimeout(checkMobileScroll, 300)
  }

  async function fetchData() {
    try {
      const [prodData, catData] = await Promise.all([
        publicApi.getProducts().catch(() => []),
        publicApi.getCategories().catch(() => []),
      ])

      const validProds = Array.isArray(prodData) ? prodData : []
      const validCats = Array.isArray(catData) ? catData : []
      if (validProds.length > 0 || validCats.length > 0 || allProducts.length === 0) {
        const computed = buildAvailableCreations(validProds, validCats)
        setAllProducts(computed.availableProds)
        setCategoryItems(computed.categoryItems)
        setUniqueCount(computed.uniqueCount)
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

        {/* ─── GALERIE DE CATÉGORIES CHIC, MODERNE & ORDONNÉE (Toutes les catégories visibles) ─── */}
        {!loading && categoryItems.length > 0 && (
          <Reveal delay={80} className="mb-10">
            <div className="relative mx-auto max-w-6xl rounded-[2rem] bg-[#261810]/85 border border-[#E6A635]/30 backdrop-blur-2xl shadow-[0_22px_55px_rgba(0,0,0,0.72)] p-4 sm:p-6">
              {/* Filet doré lumineux en haut de l'écrin */}
              <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#F3C45E]/80 to-transparent" />

              {/* 1. Barre supérieure : Filtres principaux + Résumé de sélection */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-4 mb-4 border-b border-[#E6A635]/18">
                <div className="inline-flex items-center p-1 rounded-full bg-[#180F0A]/90 border border-[#E6A635]/25 shadow-inner gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('Tout')}
                    className={cn(
                      'inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-300 cursor-pointer',
                      selectedCategory === 'Tout'
                        ? 'bg-gradient-to-r from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] shadow-[0_4px_18px_rgba(230,166,53,0.4)]'
                        : 'text-[#EAE4D9]/80 hover:text-[#F2BD52]'
                    )}
                  >
                    <LayoutGrid className="size-3.5" />
                    <span>Toutes</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.2 rounded-full text-[10px] font-extrabold',
                        selectedCategory === 'Tout'
                          ? 'bg-[#1A110B]/18 text-[#1A110B]'
                          : 'bg-[#E6A635]/15 text-[#F2BD52]'
                      )}
                    >
                      {allProducts.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedCategory('Pièces uniques')}
                    className={cn(
                      'inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-300 cursor-pointer',
                      selectedCategory === 'Pièces uniques'
                        ? 'bg-gradient-to-r from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] shadow-[0_4px_18px_rgba(230,166,53,0.4)]'
                        : 'text-[#EAE4D9]/80 hover:text-[#F2BD52]'
                    )}
                  >
                    <Flame className="size-3.5" />
                    <span>Pièces uniques</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.2 rounded-full text-[10px] font-extrabold',
                        selectedCategory === 'Pièces uniques'
                          ? 'bg-[#1A110B]/18 text-[#1A110B]'
                          : 'bg-[#E6A635]/15 text-[#F2BD52]'
                      )}
                    >
                      {uniqueCount}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <span className="text-[#F2BD52]">✦</span>
                  <span className="font-heading text-base text-[#F7F4EE] tracking-wide">
                    {selectedCategory === 'Tout'
                      ? 'Toutes nos catégories'
                      : selectedCategory}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#180F0A]/90 border border-[#E6A635]/30 text-[10.5px] font-bold text-[#F2BD52]">
                    {filteredProducts.length}{' '}
                    {filteredProducts.length > 1 ? 'disponibles' : 'disponible'}
                  </span>
                  {selectedCategory !== 'Tout' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('Tout')}
                      className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-wider font-bold text-[#EAE4D9]/75 hover:text-[#F2BD52] transition-colors cursor-pointer ml-1"
                      title="Réinitialiser le filtre"
                    >
                      <RotateCcw className="size-3" />
                      <span className="hidden sm:inline">Tout voir</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 2A. Grille symétrique et ordonnée sur Tablette & PC (2 lignes parfaites de 7 sur grand écran) */}
              <div className="hidden sm:grid sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2.5">
                {categoryItems.map((cat) => {
                  const isActive =
                    selectedCategory.toLowerCase() === cat.id.toLowerCase()
                  const hasStock = cat.count > 0

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={cn(
                        'group relative flex flex-col items-center justify-center gap-2 rounded-2xl px-2.5 py-3 transition-all duration-300 cursor-pointer select-none',
                        isActive
                          ? 'bg-gradient-to-b from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] shadow-[0_8px_26px_rgba(230,166,53,0.42)] ring-1 ring-[#F9DE96] -translate-y-0.5'
                          : hasStock
                            ? 'bg-[#1B110B]/85 hover:bg-[#362318] text-[#F7F4EE] border border-[#E6A635]/30 hover:border-[#E6A635]/80 hover:-translate-y-0.5 shadow-sm'
                            : 'bg-[#180F0A]/60 hover:bg-[#2E1E15]/85 text-[#EAE4D9]/70 hover:text-[#F7F4EE] border border-[#E6A635]/15 hover:border-[#E6A635]/50'
                      )}
                    >
                      {/* Badge compteur discret en haut à droite */}
                      <span
                        className={cn(
                          'absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full text-[9.5px] font-extrabold flex items-center justify-center transition-colors',
                          isActive
                            ? 'bg-[#1A110B]/20 text-[#1A110B]'
                            : hasStock
                              ? 'bg-[#E6A635]/20 text-[#F2BD52] border border-[#E6A635]/40'
                              : 'bg-white/5 text-[#EAE4D9]/45 border border-white/10'
                        )}
                      >
                        {cat.count}
                      </span>

                      {/* Médaillon photo réelle ou icône dorée sur-mesure */}
                      <div
                        className={cn(
                          'relative size-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105',
                          isActive
                            ? 'ring-2 ring-[#1A110B]/30 bg-[#1A110B]/15 shadow-md'
                            : hasStock
                              ? 'ring-1 ring-[#E6A635]/55 bg-[#2A1B12] shadow-inner'
                              : 'ring-1 ring-[#E6A635]/25 bg-[#22150E]'
                        )}
                      >
                        {cat.previewImage ? (
                          <img
                            src={cat.previewImage}
                            alt={cat.label}
                            loading="lazy"
                            decoding="async"
                            className={cn(
                              'size-full object-cover transition-all duration-500 group-hover:scale-110',
                              !hasStock && !isActive && 'opacity-70 group-hover:opacity-100'
                            )}
                            onError={(e) => {
                              ;(e.target as HTMLImageElement).style.display = 'none'
                            }}
                          />
                        ) : (
                          <CategoryGlyph name={cat.label} isActive={isActive} />
                        )}
                      </div>

                      {/* Libellé catégorie proprement centré */}
                      <span
                        className={cn(
                          'text-[10.5px] font-bold uppercase tracking-[0.11em] text-center line-clamp-1 max-w-full transition-colors',
                          isActive
                            ? 'text-[#1A110B]'
                            : hasStock
                              ? 'text-[#F7F4EE] group-hover:text-[#F2BD52]'
                              : 'text-[#EAE4D9]/70 group-hover:text-[#F2BD52]'
                        )}
                      >
                        {cat.label}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* 2B. Carrousel horizontal tactile fluide sur Mobile (< sm) */}
              <div className="relative sm:hidden">
                {canScrollLeft && (
                  <button
                    type="button"
                    onClick={() => scrollMobileTrack('left')}
                    aria-label="Défiler à gauche"
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-20 size-7 rounded-full bg-[#1A110B]/90 border border-[#E6A635]/50 text-[#F2BD52] flex items-center justify-center shadow-md"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                )}
                {canScrollRight && (
                  <button
                    type="button"
                    onClick={() => scrollMobileTrack('right')}
                    aria-label="Défiler à droite"
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-20 size-7 rounded-full bg-[#1A110B]/90 border border-[#E6A635]/50 text-[#F2BD52] flex items-center justify-center shadow-md"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                )}

                <div
                  ref={mobileTrackRef}
                  onScroll={checkMobileScroll}
                  className="flex gap-2.5 overflow-x-auto py-1 px-1 snap-x snap-proximity scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {categoryItems.map((cat) => {
                    const isActive =
                      selectedCategory.toLowerCase() === cat.id.toLowerCase()
                    const hasStock = cat.count > 0

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                          'relative flex flex-col items-center justify-center gap-1.5 rounded-2xl w-[86px] px-2 py-2.5 shrink-0 snap-center transition-all cursor-pointer active:scale-95',
                          isActive
                            ? 'bg-gradient-to-b from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] shadow-[0_6px_18px_rgba(230,166,53,0.4)] ring-1 ring-[#F9DE96]'
                            : hasStock
                              ? 'bg-[#1B110B]/90 text-[#F7F4EE] border border-[#E6A635]/30'
                              : 'bg-[#180F0A]/65 text-[#EAE4D9]/70 border border-[#E6A635]/15'
                        )}
                      >
                        <span
                          className={cn(
                            'absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center',
                            isActive
                              ? 'bg-[#1A110B]/20 text-[#1A110B]'
                              : hasStock
                                ? 'bg-[#E6A635]/20 text-[#F2BD52]'
                                : 'bg-white/5 text-[#EAE4D9]/45'
                          )}
                        >
                          {cat.count}
                        </span>

                        <div
                          className={cn(
                            'size-10 rounded-full overflow-hidden flex items-center justify-center shrink-0',
                            isActive
                              ? 'ring-2 ring-[#1A110B]/30 bg-[#1A110B]/15'
                              : 'ring-1 ring-[#E6A635]/40 bg-[#2A1B12]'
                          )}
                        >
                          {cat.previewImage ? (
                            <img
                              src={cat.previewImage}
                              alt={cat.label}
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover"
                            />
                          ) : (
                            <CategoryGlyph name={cat.label} isActive={isActive} />
                          )}
                        </div>

                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-center line-clamp-1 max-w-full">
                          {cat.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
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
            <div className="mx-auto max-w-2xl flex flex-col items-center justify-center py-16 px-6 sm:px-10 text-center bg-[#2B1B13]/85 backdrop-blur-xl rounded-3xl border border-[#E6A635]/30 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
              <div className="size-14 rounded-2xl bg-[#1A110B] border border-[#E6A635]/40 flex items-center justify-center mb-4 shadow-inner">
                <CategoryGlyph name={selectedCategory} isActive={false} />
              </div>

              <h3 className="font-heading text-2xl sm:text-3xl text-gold-gradient font-light mb-2">
                {selectedCategory === 'Tout'
                  ? 'Nouvelles pièces en cours de sculpture'
                  : `Aucune pièce disponible en « ${selectedCategory} » pour le moment`}
              </h3>

              <p className="text-xs sm:text-sm text-[#EAE4D9]/80 font-light leading-relaxed max-w-lg mb-6">
                Aucune création de cette catégorie n&apos;est actuellement exposée en stock immédiat. Nos maîtres ébénistes peuvent façonner votre pièce sur-mesure en noyer massif selon vos dimensions et teintes.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/contact?message=${encodeURIComponent(
                    `Bonjour, je souhaite commander un modèle sur-mesure dans la catégorie ${selectedCategory}.`
                  )}`}
                  className="btn-sheen inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#F3C45E] via-[#E6A635] to-[#C78318] text-[#1A110B] text-xs font-bold uppercase tracking-[0.14em] shadow-lg"
                >
                  <Sparkles className="size-3.5" />
                  <span>Commander sur-mesure</span>
                </Link>

                <Link
                  href="/catalogue"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1A110B]/90 hover:bg-[#3B271C] border border-[#E6A635]/45 text-[#F2BD52] text-xs font-bold uppercase tracking-[0.14em] transition-all"
                >
                  <BookOpen className="size-3.5" />
                  <span>Voir le catalogue d&apos;inspiration</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((item, i) => {
                const name = item.name
                const image = getProductPrimaryImage(item) || '/placeholder.png'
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
