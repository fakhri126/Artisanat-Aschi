'use client'

import { useEffect, useState } from 'react'
import { Sparkles, Plus, Camera, ShoppingBag } from 'lucide-react'
import { adminApi, publicApi, Product, Category } from '@/lib/api'
import { isBijouxOrHandleCategory, isBijouxOrHandleProduct } from '@/lib/utils'
import ProductsTab from './ProductsTab'
import OrdersTab from './OrdersTab'
import ProductModal from './ProductModal'

const DEFAULT_FURNITURE_CATEGORIES: Category[] = [
  { id: 1, name: 'Buffets', type: 'MOBILIER' },
  { id: 2, name: 'Meubles TV', type: 'MOBILIER' },
  { id: 3, name: 'Miroirs', type: 'DECORATION' },
  { id: 4, name: 'Portes', type: 'PORTES' },
  { id: 5, name: 'Coffres', type: 'MOBILIER' },
  { id: 6, name: 'Décoration', type: 'DECORATION' },
  { id: 7, name: 'Tables', type: 'MOBILIER' },
]

export default function AdminProductsPage() {
  const [activeTab, setActiveTab] = useState<'PRODUCTS' | 'ORDERS'>('PRODUCTS')
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>(DEFAULT_FURNITURE_CATEGORIES)
  const [loading, setLoading] = useState(true)
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0)

  // Modal states
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      if (urlParams.get('tab') === 'orders') {
        setActiveTab('ORDERS')
      }
    }
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // 1. Charge les catégories
      try {
        const catData = await publicApi.getCategories()
        if (Array.isArray(catData)) {
          const pureCats = catData.filter(c => !isBijouxOrHandleCategory(c.name))
          if (pureCats.length > 0) {
            setCategories(pureCats)
          }
        }
      } catch (catErr) {
        console.warn('Erreur chargement catégories:', catErr)
      }

      // 2. Charge les pièces en stock
      try {
        const prodData = await adminApi.getProducts()
        if (Array.isArray(prodData)) {
          setProducts(prodData.filter(p => p.type !== 'CATALOGUE' && !isBijouxOrHandleProduct(p)))
        }
      } catch (prodErr) {
        console.warn('Erreur chargement produits:', prodErr)
        setProducts([])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette pièce disponible ?')) return
    try {
      await adminApi.deleteProduct(id)
      setProducts(prev => prev.filter(p => p.id !== id))
      try {
        const cached = localStorage.getItem('aschi_latest_available_product')
        if (cached) {
          const parsed = JSON.parse(cached)
          if (parsed && parsed.id === id) {
            localStorage.removeItem('aschi_latest_available_product')
          }
        }
      } catch (_) {}
    } catch (err: any) {
      if (err?.message?.includes('not found') || err?.message?.includes('404')) {
        setProducts(prev => prev.filter(p => p.id !== id))
        return
      }
      alert(err.message || 'Erreur lors de la suppression.')
    }
  }
  return (
    <div className="space-y-6 pb-10 text-left text-[#0F172A]">
      {/* ─── Header Unifié ─── */}
      <div className="relative bg-white border border-[#E8DFD4] rounded-2xl p-6 shadow-xs overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#C17D59] via-[#C8960C] to-[#E5D7C5]" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FDF8EE] border border-[#E8D7B0] text-[#996515] text-[10.5px] uppercase tracking-widest mb-2 font-bold">
              <Sparkles className="size-3 text-[#C8960C]" /> Stock Showroom &amp; Pièces Disponibles
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1510] font-bold tracking-tight">
              Pièces Disponibles
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
              Gérez les créations réelles en noyer massif prêtes à la vente en atelier et les réservations clients.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingProduct(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#2B1D14] via-[#3A2A1E] to-[#523828] hover:from-[#C17D59] hover:to-[#C8960C] text-white px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md self-start md:self-auto cursor-pointer"
          >
            <Plus className="size-4 text-[#F3C45E]" /> Nouvelle Pièce Disponible
          </button>
        </div>
      </div>

      {/* ─── Switcher des Onglets Unifié ─── */}
      <div className="inline-flex gap-1.5 p-1.5 bg-[#EFECE6] border border-[#E2DBD0] rounded-2xl">
        <button
          onClick={() => setActiveTab('PRODUCTS')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'PRODUCTS'
              ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
              : 'text-[#64748B] hover:text-[#1E1510]'
          }`}
        >
          <Camera className="size-3.5 text-[#C8960C]" />
          <span>Pièces en Stock</span>
          <span className="ml-0.5 bg-[#FDF8EE] text-[#996515] text-[10px] font-bold rounded-full px-2 py-0.5 border border-[#E8D7B0]">
            {products.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('ORDERS')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'ORDERS'
              ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
              : 'text-[#64748B] hover:text-[#1E1510]'
          }`}
        >
          <ShoppingBag className="size-3.5 text-[#C17D59]" />
          <span>Réservations &amp; Commandes</span>
          {pendingOrdersCount > 0 && (
            <span className="ml-0.5 bg-[#FDF8EE] text-[#996515] border border-[#E8D7B0] text-[10px] font-extrabold rounded-full px-1.5 py-0.2">
              {pendingOrdersCount}
            </span>
          )}
        </button>
      </div>

      {/* ─── Contenu des Onglets ─── */}
      <div>
        {activeTab === 'PRODUCTS' && (
          <ProductsTab
            products={products}
            categories={categories}
            loading={loading}
            onRefresh={loadData}
            onEdit={(prod) => {
              setEditingProduct(prod)
              setModalOpen(true)
            }}
            onDelete={handleDelete}
            onCreate={() => {
              setEditingProduct(null)
              setModalOpen(true)
            }}
          />
        )}

        {activeTab === 'ORDERS' && (
          <OrdersTab onPendingCountChange={setPendingOrdersCount} />
        )}
      </div>

      {/* ─── Modale Création / Édition ─── */}
      <ProductModal
        isOpen={modalOpen}
        product={editingProduct}
        categories={categories}
        products={products}
        onClose={() => {
          setModalOpen(false)
          setEditingProduct(null)
        }}
        onSaved={loadData}
        onCategoryCreated={(cat) => setCategories(prev => [...prev, cat])}
      />
    </div>
  )
}
