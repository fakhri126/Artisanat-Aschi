'use client'

import { useState, useEffect } from 'react'
import { Sparkles, ShoppingBag, BookOpen } from 'lucide-react'
import CatalogTab from './CatalogTab'
import OrdersTab from './OrdersTab'

export default function AdminCataloguePage() {
  const [activeTab, setActiveTab] = useState<'MODELS' | 'ORDERS'>('MODELS')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      const tab = urlParams.get('tab')
      if (tab === 'orders' || tab === 'quotes') {
        setActiveTab('ORDERS')
      }
    }
  }, [])

  return (
    <div className="space-y-6 pb-10 text-left text-[#0F172A]">
      {/* ─── Header Unifié ─── */}
      <div className="relative bg-white border border-[#E8DFD4] rounded-2xl p-6 shadow-xs overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#C17D59] via-[#C8960C] to-[#E5D7C5]" />

        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF8EE] border border-[#E8D7B0] text-[#996515] text-[10.5px] uppercase tracking-widest mb-2 font-bold">
              <Sparkles className="size-3 text-[#C8960C]" /> Catalogue d&apos;inspiration
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1E1510] tracking-tight">
              Nos créations artisanales
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B] max-w-2xl leading-relaxed">
              Gérez votre collection de meubles d&apos;inspiration sur-mesure, vos variantes de teintes et vos fiches devis clients.
            </p>
          </div>

          {/* ─── Switcher des Onglets Unifié ─── */}
          <div className="inline-flex bg-[#EFECE6] p-1.5 rounded-2xl border border-[#E2DBD0] gap-1.5 self-start md:self-auto shrink-0">
            <button
              onClick={() => setActiveTab('MODELS')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'MODELS'
                  ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
                  : 'text-[#64748B] hover:text-[#1E1510]'
              }`}
            >
              <BookOpen className="size-3.5 text-[#C8960C]" />
              <span>Catalogue &amp; Modèles</span>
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
              <span>Demandes &amp; Sur-Mesure</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Tab Content ─── */}
      <div>
        {activeTab === 'MODELS' && <CatalogTab />}
        {activeTab === 'ORDERS' && <OrdersTab />}
      </div>
    </div>
  )
}
