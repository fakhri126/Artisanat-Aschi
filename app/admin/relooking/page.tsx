'use client'

import { useEffect, useState } from 'react'
import { ArrowLeftRight, Plus, InboxIcon } from 'lucide-react'
import { adminApi, Relooking } from '@/lib/api'
import RelookingsTab from './RelookingsTab'
import RelookingQuotesTab from './RelookingQuotesTab'
import RelookingModal from './RelookingModal'

export default function AdminRelookingPage() {
  const [activeTab, setActiveTab] = useState<'RELOOKINGS' | 'QUOTES'>('RELOOKINGS')
  const [relookings, setRelookings] = useState<Relooking[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingQuotesCount, setPendingQuotesCount] = useState(0)

  // Modal states
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRelooking, setEditingRelooking] = useState<Relooking | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      if (urlParams.get('tab') === 'quotes' || urlParams.get('tab') === 'devis') {
        setActiveTab('QUOTES')
      }
    }
    loadRelookings()
  }, [])

  const loadRelookings = async () => {
    try {
      setLoading(true)
      const data = await adminApi.getRelookings()
      setRelookings(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Erreur chargement relookings:', err)
      setRelookings([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette restauration ?')) return
    try {
      await adminApi.deleteRelooking(id)
      setRelookings(prev => prev.filter(r => r.id !== id))
    } catch (err: any) {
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
              <ArrowLeftRight className="size-3 text-[#C8960C]" /> Ébénisterie &amp; Restauration d&apos;Art
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1510] font-bold tracking-tight">
              Gestion des Relookings
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
              Gérez les projets Avant / Après et le traitement commercial des demandes de devis de restauration.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingRelooking(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#2B1D14] via-[#3A2A1E] to-[#523828] hover:from-[#C17D59] hover:to-[#C8960C] text-white px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md self-start md:self-auto cursor-pointer"
          >
            <Plus className="size-4 text-[#F3C45E]" /> Nouveau Relooking
          </button>
        </div>
      </div>

      {/* ─── Switcher des Onglets Unifié ─── */}
      <div className="inline-flex gap-1.5 p-1.5 bg-[#EFECE6] border border-[#E2DBD0] rounded-2xl">
        <button
          onClick={() => setActiveTab('RELOOKINGS')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'RELOOKINGS'
              ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
              : 'text-[#64748B] hover:text-[#1E1510]'
          }`}
        >
          <ArrowLeftRight className="size-3.5 text-[#C8960C]" />
          <span>Mes Restaurations (Avant / Après)</span>
          <span className="ml-0.5 bg-[#FDF8EE] text-[#996515] text-[10px] font-bold rounded-full px-2 py-0.5 border border-[#E8D7B0]">
            {relookings.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('QUOTES')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'QUOTES'
              ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
              : 'text-[#64748B] hover:text-[#1E1510]'
          }`}
        >
          <InboxIcon className="size-3.5 text-[#C17D59]" />
          <span>Demandes de Devis Relooking</span>
          {pendingQuotesCount > 0 && (
            <span className="ml-0.5 bg-[#FDF8EE] text-[#996515] border border-[#E8D7B0] text-[10px] font-extrabold rounded-full px-1.5 py-0.2">
              {pendingQuotesCount}
            </span>
          )}
        </button>
      </div>

      {/* ─── Contenu des Onglets ─── */}
      <div>
        {activeTab === 'RELOOKINGS' && (
          <RelookingsTab
            relookings={relookings}
            loading={loading}
            onRefresh={loadRelookings}
            onEdit={(r) => {
              setEditingRelooking(r)
              setModalOpen(true)
            }}
            onDelete={handleDelete}
            onCreate={() => {
              setEditingRelooking(null)
              setModalOpen(true)
            }}
          />
        )}

        {activeTab === 'QUOTES' && (
          <RelookingQuotesTab onPendingCountChange={setPendingQuotesCount} />
        )}
      </div>

      {/* ─── Modale Création / Édition ─── */}
      <RelookingModal
        isOpen={modalOpen}
        relooking={editingRelooking}
        onClose={() => {
          setModalOpen(false)
          setEditingRelooking(null)
        }}
        onSaved={loadRelookings}
      />
    </div>
  )
}
