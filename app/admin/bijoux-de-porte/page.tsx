'use client'

import { useState, useEffect } from 'react'
import { Sparkles, ShoppingBag } from 'lucide-react'
import CatalogTab from './CatalogTab'
import OrdersTab from './OrdersTab'

export default function AdminBijouxDePorteContainer() {
  const [activeTab, setActiveTab] = useState<'CATALOG' | 'ORDERS'>('CATALOG')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      if (urlParams.get('tab') === 'orders') {
        setActiveTab('ORDERS')
      }
    }
  }, [])

  return (
    <div className="space-y-6 pb-10 text-left text-[#0F172A]">
      {/* ─── Header Unifié ─── */}
      <div className="relative bg-white border border-[#E8DFD4] rounded-2xl p-6 shadow-xs overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#C17D59] via-[#C8960C] to-[#E5D7C5]" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FDF8EE] border border-[#E8D7B0] text-[#996515] text-[10.5px] uppercase tracking-widest mb-2 font-bold">
              <Sparkles className="size-3 text-[#C8960C]" /> Quincaillerie Décorative d&apos;Art
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1510] font-bold tracking-tight">
              Gestion Bijoux de Porte &amp; Poignées d&apos;Art
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
              Gérez vos 2 univers : Poignées de Portes (Sur-Mesure) et Poignées de Meubles (Planches &amp; Modèles commandables).
            </p>
          </div>

          <div className="inline-flex bg-[#EFECE6] p-1.5 rounded-2xl border border-[#E2DBD0] gap-1.5 self-start md:self-auto shrink-0">
            <button
              onClick={() => setActiveTab('CATALOG')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'CATALOG'
                  ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
                  : 'text-[#64748B] hover:text-[#1E1510]'
              }`}
            >
              <Sparkles className="size-3.5 text-[#C8960C]" />
              <span>Catalogue &amp; Planches</span>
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
              <span>Demandes &amp; Commandes</span>
            </button>
          </div>
        </div>
      </div>

      <div>
        {activeTab === 'CATALOG' && <CatalogTab />}
        {activeTab === 'ORDERS' && <OrdersTab />}
      </div>
    </div>
  )
}
