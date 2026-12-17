import { parseProduct, Product, Category, Project, News, Delivery, Relooking } from '@/lib/api'

const SUPABASE_URL = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://uerbqswgxsinayfyntsm.supabase.co'
).replace(/\/+$/, '')

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVlcmJxc3dneHNpbmF5ZnludHNtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgzMDcyMTcsImV4cCI6MjEwMzg4MzIxN30.xoxyBPIb5ZOxM5ggsIsgPxyMF2K8BjO9_JwE8mtKygI'

const supabaseHeaders = () => ({
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  Accept: 'application/json',
})

// Simple warm-lambda memory cache to avoid hitting Supabase repeatedly on concurrent requests
const serverCache = new Map<string, { ts: number; data: any }>()
const SERVER_CACHE_TTL_MS = 60 * 1000

async function supabaseGet<T>(pathWithQuery: string, revalidateSec = 60, timeoutMs = 10000): Promise<T | null> {
  const cached = serverCache.get(pathWithQuery)
  if (cached && Date.now() - cached.ts < SERVER_CACHE_TTL_MS) {
    return cached.data as T
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathWithQuery}`, {
      headers: supabaseHeaders(),
      next: { revalidate: revalidateSec },
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!res.ok) {
      console.warn(`[SupabasePublic] GET ${pathWithQuery} failed: ${res.status}`)
      return cached ? (cached.data as T) : null
    }

    const data = (await res.json()) as T
    serverCache.set(pathWithQuery, { ts: Date.now(), data })
    return data
  } catch (err) {
    console.warn(`[SupabasePublic] GET ${pathWithQuery} error:`, err)
    return cached ? (cached.data as T) : null
  }
}

function mapSupabaseProduct(row: any): Product {
  const rawImages = Array.isArray(row.images) ? row.images : []
  const sortedImages = [...rawImages]
    .sort((a: any, b: any) => {
      if (Boolean(b.is_primary) !== Boolean(a.is_primary)) {
        return b.is_primary ? 1 : -1
      }
      return (Number(a.id) || 0) - (Number(b.id) || 0)
    })
    .map((img: any) => ({
      id: Number(img.id) || 0,
      imageUrl: img.image_url || img.imageUrl || '',
      isPrimary: Boolean(img.is_primary ?? img.isPrimary),
      colorLabel: img.color_label ?? img.colorLabel ?? null,
    }))

  const mapped: Product = {
    id: Number(row.id),
    name: row.name || '',
    description: row.description || '',
    dimensions: row.dimensions || '',
    materials: row.materials || '',
    color: row.color || '',
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    availability: row.availability || '',
    type: row.type || 'CATALOGUE',
    isFeatured: Boolean(row.is_featured ?? row.isFeatured),
    category: row.category
      ? {
          id: Number(row.category.id),
          name: row.category.name || '',
          type: row.category.type || '',
        }
      : { id: 0, name: '', type: '' },
    images: sortedImages,
    createdAt: row.created_at || row.createdAt,
    createdDate: row.created_at || row.createdDate,
  }

  return parseProduct(mapped)
}

const PRODUCT_SELECT =
  'id,name,description,dimensions,materials,color,price,availability,type,is_featured,created_at,category:categories(id,name,type),images:product_images(id,image_url,is_primary,color_label)'

export async function getPublicProductsFromSupabase(params?: {
  type?: string | null
  category?: string | null
  color?: string | null
  dimensions?: string | null
  featured?: boolean
  limit?: number
}): Promise<Product[]> {
  const query = new URLSearchParams()
  query.set('select', PRODUCT_SELECT)
  query.set('order', 'id.desc')
  query.set('limit', String(params?.limit || 250))

  if (params?.type) {
    query.set('type', `eq.${params.type}`)
  }
  if (params?.featured) {
    query.set('is_featured', 'eq.true')
  }
  if (params?.color) {
    query.set('color', `ilike.*${params.color}*`)
  }
  if (params?.dimensions) {
    query.set('dimensions', `ilike.*${params.dimensions}*`)
  }

  const rows = await supabaseGet<any[]>(`products?${query.toString()}`, 60)
  if (!Array.isArray(rows)) return []

  let products = rows.map(mapSupabaseProduct)

  if (params?.category) {
    const targetCat = params.category.trim().toLowerCase()
    products = products.filter(
      (p) => p.category?.name?.trim().toLowerCase() === targetCat
    )
  }

  return products
}

export async function getPublicProductByIdFromSupabase(id: number): Promise<Product | null> {
  const query = new URLSearchParams()
  query.set('select', PRODUCT_SELECT)
  query.set('id', `eq.${id}`)
  query.set('limit', '1')

  const rows = await supabaseGet<any[]>(`products?${query.toString()}`, 120)
  if (!Array.isArray(rows) || rows.length === 0) return null
  return mapSupabaseProduct(rows[0])
}

export async function getPublicLatestProductsFromSupabase(): Promise<Product[]> {
  const all = await getPublicProductsFromSupabase({ limit: 100 })
  return all
    .filter((p) => {
      if (p.type === 'CATALOGUE') return false
      const cat = (p.category?.name || '').toLowerCase()
      const name = (p.name || '').toLowerCase()
      if (
        cat.includes('poignée') ||
        cat.includes('poignee') ||
        cat.includes('bijou') ||
        cat.includes('bouton') ||
        name.includes('poignée') ||
        name.includes('poignee') ||
        name.includes('bouton')
      ) {
        return false
      }
      return true
    })
    .slice(0, 5)
}

export async function getPublicCategoriesFromSupabase(): Promise<Category[]> {
  const rows = await supabaseGet<any[]>('categories?select=id,name,type&order=id.asc', 300)
  if (!Array.isArray(rows)) return []
  return rows.map((r) => ({
    id: Number(r.id),
    name: r.name || '',
    type: r.type || '',
  }))
}

export async function getPublicProjectsFromSupabase(category?: string | null): Promise<Project[]> {
  const query = new URLSearchParams()
  query.set('select', '*')
  query.set('order', 'id.desc')
  if (category) {
    query.set('category', `ilike.${category}`)
  }

  const rows = await supabaseGet<any[]>(`projects?${query.toString()}`, 120)
  if (!Array.isArray(rows)) return []
  return rows.map((r) => ({
    id: Number(r.id),
    title: r.title || '',
    description: r.description || '',
    category: r.category || '',
    location: r.location || '',
    details: r.details || '',
    imageUrl: r.image_url || r.imageUrl || '',
    videoUrl: r.video_url || r.videoUrl || null,
  }))
}

export async function getPublicProjectByIdFromSupabase(id: number): Promise<Project | null> {
  const rows = await supabaseGet<any[]>(`projects?select=*&id=eq.${id}&limit=1`, 120)
  if (!Array.isArray(rows) || rows.length === 0) return null
  const r = rows[0]
  return {
    id: Number(r.id),
    title: r.title || '',
    description: r.description || '',
    category: r.category || '',
    location: r.location || '',
    details: r.details || '',
    imageUrl: r.image_url || r.imageUrl || '',
    videoUrl: r.video_url || r.videoUrl || null,
  }
}

export async function getPublicNewsFromSupabase(): Promise<News[]> {
  const rows = await supabaseGet<any[]>('news?select=*&order=id.desc', 120)
  if (!Array.isArray(rows)) return []
  return rows.map((r) => ({
    id: Number(r.id),
    title: r.title || '',
    content: r.content || '',
    imageUrl: r.image_url || r.imageUrl || '',
    createdDate: r.created_date || r.createdDate || new Date().toISOString(),
  }))
}

export async function getPublicNewsByIdFromSupabase(id: number): Promise<News | null> {
  const rows = await supabaseGet<any[]>(`news?select=*&id=eq.${id}&limit=1`, 120)
  if (!Array.isArray(rows) || rows.length === 0) return null
  const r = rows[0]
  return {
    id: Number(r.id),
    title: r.title || '',
    content: r.content || '',
    imageUrl: r.image_url || r.imageUrl || '',
    createdDate: r.created_date || r.createdDate || new Date().toISOString(),
  }
}

export async function getPublicDeliveriesFromSupabase(): Promise<Delivery[]> {
  const rows = await supabaseGet<any[]>('deliveries?select=*&order=id.desc', 120)
  if (!Array.isArray(rows)) return []
  return rows.map((r) => ({
    id: Number(r.id),
    title: r.title || '',
    description: r.description || '',
    imageUrl: r.image_url || r.imageUrl || '',
    deliveryDate: r.delivery_date || r.deliveryDate || '',
    location: r.location || undefined,
    clientReview: r.client_review || r.clientReview || undefined,
  }))
}

export async function getPublicRelookingsFromSupabase(): Promise<Relooking[]> {
  const rows = await supabaseGet<any[]>('relookings?select=*&order=id.desc', 120)
  if (!Array.isArray(rows)) return []
  return rows.map((r) => ({
    id: Number(r.id),
    title: r.title || '',
    description: r.description || '',
    imageAvantUrl: r.image_avant_url || r.imageAvantUrl || '',
    imageApresUrl: r.image_apres_url || r.imageApresUrl || '',
    category: r.category || 'Général',
    createdDate: r.created_date || r.createdDate || new Date().toISOString(),
  }))
}

export async function createQuoteRequestInSupabase(payload: {
  fullName: string
  phoneNumber: string
  email: string
  productId?: number
  personalizationDetails?: string
  message: string
}) {
  const row = {
    full_name: payload.fullName,
    phone_number: payload.phoneNumber,
    email: payload.email,
    product_id: payload.productId ?? null,
    personalization_details: payload.personalizationDetails ?? null,
    message: payload.message,
    status: 'PENDING',
    created_date: new Date().toISOString(),
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/quote_requests`, {
    method: 'POST',
    headers: {
      ...supabaseHeaders(),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(10000),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(errText || `Erreur Supabase (${res.status})`)
  }

  const inserted = await res.json()
  const r = Array.isArray(inserted) ? inserted[0] : inserted
  return {
    id: Number(r?.id) || 0,
    fullName: r?.full_name || payload.fullName,
    phoneNumber: r?.phone_number || payload.phoneNumber,
    email: r?.email || payload.email,
    product: null,
    personalizationDetails: r?.personalization_details || payload.personalizationDetails || null,
    message: r?.message || payload.message,
    createdDate: r?.created_date || new Date().toISOString(),
    status: (r?.status || 'PENDING') as 'PENDING' | 'CONTACTED' | 'COMPLETED',
  }
}
