import { Navbar } from '@/components/site/navbar'
import { Footer } from '@/components/site/footer'
import { CatalogPage } from '@/components/site/catalog-page'
import { CustomProcess } from '@/components/site/custom-process'
import { Product, Category } from '@/lib/api'
import { getPublicProductsFromSupabase, getPublicCategoriesFromSupabase } from '@/lib/supabase-public'
import type { Metadata } from 'next'

export const revalidate = 60

export const metadata: Metadata = {
  title: "Catalogue d'Inspiration • Création Sur-Mesure — Artisanat Aschi",
  description: "Parcourez notre catalogue d'inspiration pour vos projets sur-mesure. Filtrez par essence de bois, teintes et dimensions pour concevoir votre meuble unique avec l'Atelier Aschi.",
}

async function getInitialCatalogData(): Promise<{ products: Product[]; categories: Category[] }> {
  try {
    const [products, categories] = await Promise.all([
      getPublicProductsFromSupabase({ type: 'CATALOGUE' }).catch(() => [] as Product[]),
      getPublicCategoriesFromSupabase().catch(() => [] as Category[]),
    ])
    return { products, categories }
  } catch {
    return { products: [], categories: [] }
  }
}

export default async function CataloguePage() {
  const { products: initialProducts, categories: initialCategories } = await getInitialCatalogData()

  return (
    <main className="relative w-full bg-[#241812] min-h-screen overflow-x-hidden font-sans text-[#F7F4EE]">
      {/* 🌟 FOND MAÎTRE SCROLLABLE UNIFORME (Luminosité constante sur toute la page, sans dégradé) */}
      <div className="absolute inset-0 z-0 opacity-75 brightness-80 pointer-events-none bg-[url('/images/bg-brass-cabinet-catalogue.jpg')] bg-[length:100%_auto] md:bg-[length:50%_auto] bg-top bg-repeat bg-performance-layer transform-gpu" />
      {/* Voile d'ombrage plat et uniforme (100% même luminosité de haut en bas, aucun dégradé) */}
      <div className="absolute inset-0 bg-[#241812]/65 pointer-events-none z-0" />

      <div className="relative z-10 w-full">
        <Navbar />
        
        <div className="pt-20">
          <CatalogPage initialProducts={initialProducts} initialCategories={initialCategories} />
        </div>
        
        <CustomProcess />
        
        <Footer />
      </div>
    </main>
  )
}
