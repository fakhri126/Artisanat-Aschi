import { NextRequest, NextResponse } from 'next/server'
import {
  getPublicProductsFromSupabase,
  getPublicProductByIdFromSupabase,
  getPublicLatestProductsFromSupabase,
  getPublicCategoriesFromSupabase,
  getPublicProjectsFromSupabase,
  getPublicProjectByIdFromSupabase,
  getPublicNewsFromSupabase,
  getPublicNewsByIdFromSupabase,
  getPublicDeliveriesFromSupabase,
  getPublicRelookingsFromSupabase,
  createQuoteRequestInSupabase,
} from '@/lib/supabase-public'

function cachedJson(data: any, sMaxAge = 60, swr = 600) {
  return NextResponse.json(data, {
    status: 200,
    headers: {
      'Cache-Control': `public, max-age=30, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`,
    },
  })
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params
  const parts = Array.isArray(slug) ? slug : []
  const { searchParams } = req.nextUrl

  try {
    // /api/public/health
    if (parts[0] === 'health') {
      return cachedJson({ status: 'OK', source: 'supabase-edge' }, 30, 60)
    }

    // /api/public/products...
    if (parts[0] === 'products') {
      if (parts.length === 1) {
        const products = await getPublicProductsFromSupabase({
          type: searchParams.get('type'),
          category: searchParams.get('category'),
          color: searchParams.get('color'),
          dimensions: searchParams.get('dimensions'),
        })
        return cachedJson(products, 60, 600)
      }

      if (parts[1] === 'featured') {
        const featured = await getPublicProductsFromSupabase({ featured: true, limit: 6 })
        return cachedJson(featured, 120, 1200)
      }

      if (parts[1] === 'latest') {
        const latest = await getPublicLatestProductsFromSupabase()
        return cachedJson(latest, 120, 1200)
      }

      if (parts[1] === 'type' && parts[2]) {
        const byType = await getPublicProductsFromSupabase({ type: parts[2] })
        return cachedJson(byType, 60, 600)
      }

      const id = Number(parts[1])
      if (!Number.isNaN(id) && id > 0) {
        const product = await getPublicProductByIdFromSupabase(id)
        if (!product) {
          return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 })
        }
        return cachedJson(product, 120, 600)
      }
    }

    // /api/public/categories
    if (parts[0] === 'categories') {
      const categories = await getPublicCategoriesFromSupabase()
      return cachedJson(categories, 300, 3600)
    }

    // /api/public/projects...
    if (parts[0] === 'projects') {
      if (parts.length === 1) {
        const projects = await getPublicProjectsFromSupabase(searchParams.get('category'))
        return cachedJson(projects, 120, 600)
      }
      const id = Number(parts[1])
      if (!Number.isNaN(id) && id > 0) {
        const project = await getPublicProjectByIdFromSupabase(id)
        if (!project) return NextResponse.json({ error: 'Projet introuvable' }, { status: 404 })
        return cachedJson(project, 120, 600)
      }
    }

    // /api/public/news...
    if (parts[0] === 'news') {
      if (parts.length === 1) {
        const news = await getPublicNewsFromSupabase()
        return cachedJson(news, 120, 600)
      }
      const id = Number(parts[1])
      if (!Number.isNaN(id) && id > 0) {
        const item = await getPublicNewsByIdFromSupabase(id)
        if (!item) return NextResponse.json({ error: 'Actualité introuvable' }, { status: 404 })
        return cachedJson(item, 120, 600)
      }
    }

    // /api/public/deliveries
    if (parts[0] === 'deliveries') {
      const deliveries = await getPublicDeliveriesFromSupabase()
      return cachedJson(deliveries, 120, 600)
    }

    // /api/public/relookings
    if (parts[0] === 'relookings') {
      const relookings = await getPublicRelookingsFromSupabase()
      return cachedJson(relookings, 120, 600)
    }

    // /api/public/references or /api/public/testimonials (safe empty fallback if table not in Supabase)
    if (parts[0] === 'references' || parts[0] === 'testimonials') {
      return cachedJson([], 300, 3600)
    }

    return NextResponse.json({ error: 'Endpoint public introuvable' }, { status: 404 })
  } catch (err: any) {
    console.error(`[API /api/public/${parts.join('/')}] Error:`, err)
    return NextResponse.json(
      { error: err?.message || 'Erreur serveur lors de la lecture des données.' },
      { status: 500 }
    )
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params
  const parts = Array.isArray(slug) ? slug : []

  if (parts[0] === 'quotes') {
    try {
      const body = await req.json()
      const created = await createQuoteRequestInSupabase({
        fullName: body.fullName,
        phoneNumber: body.phoneNumber,
        email: body.email,
        productId: body.productId,
        personalizationDetails: body.personalizationDetails,
        message: body.message,
      })
      return NextResponse.json(created, { status: 201 })
    } catch (err: any) {
      console.error('[API /api/public/quotes] Error:', err)
      return NextResponse.json(
        { error: err?.message || "Impossible d'enregistrer votre demande de devis." },
        { status: 500 }
      )
    }
  }

  return NextResponse.json({ error: 'Méthode non autorisée' }, { status: 405 })
}
