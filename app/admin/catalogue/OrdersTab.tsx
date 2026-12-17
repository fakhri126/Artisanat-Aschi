'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Sparkles, 
  RefreshCw, 
  Bot, 
  Calendar, 
  MessageCircle, 
  Phone, 
  Mail, 
  ExternalLink, 
  SlidersHorizontal, 
  FileText, 
  Trash2, 
  X, 
  Printer 
} from 'lucide-react'
import Link from 'next/link'
import { adminApi, QuoteRequest } from '@/lib/api'

export default function OrdersTab() {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([])
  const [loadingQuotes, setLoadingQuotes] = useState(false)
  const [selectedQuoteForInspection, setSelectedQuoteForInspection] = useState<QuoteRequest | null>(null)

  useEffect(() => {
    loadQuotes()
  }, [])

  const loadQuotes = async () => {
    try {
      setLoadingQuotes(true)
      const data = await adminApi.getQuotes()
      setQuotes(data || [])
    } catch (err) {
      console.error("Failed to load quotes:", err)
      setQuotes([])
    } finally {
      setLoadingQuotes(false)
    }
  }

  // Filtrer uniquement les devis provenant du Catalogue (Sur-mesure / personnalisation)
  const catalogQuotes = useMemo(() => {
    return quotes.filter(q => {
      if (q.product?.type === 'CATALOGUE') return true
      const details = (q.personalizationDetails || q.message || '').toLowerCase()
      const pName = (q.product?.name || '').toLowerCase()
      const isShopOrder = details.includes('panier') || details.includes('commande produit') || details.includes('achat direct')
      const isBijoux = details.includes('bijoux de porte') || details.includes('accessoires') || details.includes('bouton majolique')
      const isEspace = details.includes('espace_exception') || details.includes('résidence')
      if (isShopOrder || isBijoux || isEspace) return false
      return pName.includes('modèle') || pName.includes('modele') || details.includes('finition') || details.includes('catalogue')
    })
  }, [quotes])

  const handleUpdateQuoteStatus = async (quoteId: number, newStatus: string) => {
    try {
      await adminApi.updateQuoteStatus(quoteId, newStatus)
      setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, status: newStatus as any } : q))
    } catch (err) {
      console.error("Failed to update quote status:", err)
      alert("Erreur lors de la mise à jour du statut.")
    }
  }

  const handleDeleteQuote = async (quoteId: number) => {
    if (!confirm("Voulez-vous vraiment supprimer définitivement cette fiche devis ?")) return
    try {
      await adminApi.deleteQuoteRequest(quoteId)
      setQuotes(prev => prev.filter(q => q.id !== quoteId))
      if (selectedQuoteForInspection?.id === quoteId) {
        setSelectedQuoteForInspection(null)
      }
    } catch (err) {
      console.error("Failed to delete quote:", err)
      alert("Erreur lors de la suppression de la fiche devis.")
    }
  }

  return (
    <div className="space-y-6 text-left">
      
      {/* Header & Stats Bar */}
      <div className="bg-white p-5 rounded-3xl border border-[#E8DFD4] shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8DFD4]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF8EE] border border-[#E8D7B0] text-[#996515] text-[10.5px] font-bold uppercase tracking-widest mb-1.5">
              <Sparkles className="size-3" />
              <span>Demandes Personnalisées d&apos;Atelier</span>
            </div>
            <h2 className="font-heading text-2xl text-[#1E1510] font-semibold">
              Fiches Devis &amp; Commandes Sur-Mesure
            </h2>
            <p className="text-xs text-[#475569] mt-1">
              Demandes spécifiques envoyées par les clients depuis le configurateur et le nuancier du catalogue en ligne.
            </p>
          </div>

          <button 
            onClick={loadQuotes} 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF8F5] border border-[#E8D7B0] text-[#996515] text-xs font-bold uppercase tracking-wider hover:bg-[#FDF8EE] transition-all cursor-pointer shrink-0 shadow-sm"
          >
            <RefreshCw className={`size-3.5 ${loadingQuotes ? 'animate-spin' : ''}`} /> Actualiser
          </button>
        </div>

        {/* Quick KPI stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 text-xs">
          <div className="bg-[#FAF8F5] p-3 rounded-2xl border border-[#E8DFD4] flex items-center justify-between">
            <span className="text-[#64748B]">Total Demandes :</span>
            <span className="font-bold text-[#996515] text-sm">{catalogQuotes.length}</span>
          </div>
          <div className="bg-[#FAF8F5] p-3 rounded-2xl border border-amber-500/30 flex items-center justify-between">
            <span className="text-amber-800">En attente :</span>
            <span className="font-bold text-amber-700 text-sm">
              {catalogQuotes.filter(q => q.status === 'PENDING').length}
            </span>
          </div>
          <div className="bg-[#FAF8F5] p-3 rounded-2xl border border-blue-500/30 flex items-center justify-between">
            <span className="text-sky-800">Contacté :</span>
            <span className="font-bold text-sky-700 text-sm">
              {catalogQuotes.filter(q => q.status === 'CONTACTED').length}
            </span>
          </div>
          <div className="bg-[#FAF8F5] p-3 rounded-2xl border border-emerald-500/30 flex items-center justify-between">
            <span className="text-emerald-800">Confirmé :</span>
            <span className="font-bold text-emerald-700 text-sm">
              {catalogQuotes.filter(q => q.status === 'COMPLETED').length}
            </span>
          </div>
        </div>
      </div>

      {/* Quotes List / Cards */}
      {loadingQuotes ? (
        <div className="p-16 text-center text-[#64748B] bg-white rounded-3xl border border-[#E8DFD4]">
          <div className="size-10 animate-spin rounded-full border-4 border-[#C8960C] border-t-transparent mx-auto mb-3" />
          <p className="text-xs uppercase tracking-widest text-[#996515] font-semibold">Chargement des fiches devis...</p>
        </div>
      ) : catalogQuotes.length === 0 ? (
        <div className="p-16 text-center text-[#64748B] bg-white rounded-3xl border border-dashed border-[#E8DFD4]">
          <Bot className="size-12 mx-auto mb-3 text-[#C8960C]/50" />
          <h3 className="font-heading text-lg text-[#1E1510] font-medium">Aucune demande de devis catalogue pour le moment</h3>
          <p className="text-xs text-[#64748B] max-w-sm mx-auto mt-1">
            Les demandes formulées par les visiteurs depuis les modèles du catalogue apparaîtront ici avec toutes leurs spécifications sur-mesure.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {catalogQuotes.map((q) => {
            const prod = q.product
            const prodImage = prod?.images?.[0]?.imageUrl || '/placeholder.png'
            const cleanPhone = (q.phoneNumber || '').replace(/[^0-9+]/g, '')
            const waGreeting = encodeURIComponent(`Bonjour ${q.fullName}, suite à votre demande sur notre catalogue Artisanat Aschi concernant le modèle « ${prod?.name || 'Mobilier sur-mesure'} », nos maîtres artisans ont examiné votre projet et nous serions ravis d'en discuter avec vous...`)
            const waLink = `https://wa.me/${cleanPhone.startsWith('+') ? cleanPhone.slice(1) : cleanPhone.startsWith('216') ? cleanPhone : '216' + cleanPhone}?text=${waGreeting}`

            return (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-[#E8DFD4] hover:border-[#C8960C]/60 rounded-3xl overflow-hidden shadow-xl flex flex-col justify-between transition-all"
              >
                {/* Top Identity Header */}
                <div className="p-4 sm:p-5 border-b border-[#E8DFD4] bg-[#FAF8F5] flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="size-11 rounded-2xl bg-gradient-to-tr from-[#C78318] to-[#F3C45E] text-[#1A110B] font-bold text-sm flex items-center justify-center shadow-md shrink-0">
                      {q.fullName ? q.fullName.slice(0, 2).toUpperCase() : 'CL'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-base font-bold text-[#1E1510]">{q.fullName}</h3>
                        <span className="font-mono text-[10px] text-[#996515] bg-[#FDF8EE] px-1.5 py-0.5 rounded border border-[#E8DFD4]">
                          #DEV-{q.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#64748B] mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3 text-[#C8960C]" />
                          {new Date(q.createdDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status pill */}
                  <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider border shadow-xs ${
                    q.status === 'PENDING' 
                      ? 'bg-amber-50 text-amber-800 border-amber-500/40' 
                      : q.status === 'CONTACTED' 
                        ? 'bg-sky-50 text-sky-800 border-blue-500/40' 
                        : 'bg-emerald-50 text-emerald-800 border-emerald-500/40'
                  }`}>
                    {q.status === 'PENDING' ? 'En attente' : q.status === 'CONTACTED' ? 'Contacté' : 'Confirmé / Confection'}
                  </span>
                </div>

                {/* Middle Card Content */}
                <div className="p-4 sm:p-5 space-y-4 flex-1">
                  
                  {/* Quick Communication Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {q.phoneNumber && (
                      <a 
                        href={waLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-500/40 text-emerald-800 text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        <MessageCircle className="size-3.5" /> WhatsApp direct
                      </a>
                    )}
                    {q.phoneNumber && (
                      <a 
                        href={`tel:${q.phoneNumber}`} 
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#FDF8EE] border border-[#E8DFD4] text-[#996515] text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Phone className="size-3.5" /> {q.phoneNumber}
                      </a>
                    )}
                    {q.email && (
                      <a 
                        href={`mailto:${q.email}?subject=Devis Artisanat Aschi - Modèle ${prod?.name || 'Catalogue'}`} 
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#FDF8EE] border border-[#E8DFD4] text-[#334155] text-xs transition-all cursor-pointer"
                      >
                        <Mail className="size-3.5 text-[#996515]" /> {q.email}
                      </a>
                    )}
                  </div>

                  {/* Product Card Highlight */}
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8DFD4]">
                    <div className="size-16 rounded-xl overflow-hidden bg-black/50 border border-[#E8DFD4] shrink-0">
                      <img 
                        src={prodImage} 
                        alt={prod?.name || 'Modèle catalogue'} 
                        className="size-full object-cover" 
                        onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.png' }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#996515]">
                          {prod?.category?.name || 'Modèle Catalogue'}
                        </span>
                        {prod?.id && (
                          <Link 
                            href={`/produits/${prod.id}`} 
                            target="_blank" 
                            className="text-[10.5px] text-[#996515] hover:underline flex items-center gap-0.5 font-medium"
                          >
                            Fiche public <ExternalLink className="size-3" />
                          </Link>
                        )}
                      </div>
                      <h4 className="font-heading text-sm font-bold text-[#1E1510] truncate mt-0.5">
                        {prod?.name || 'Modèle du Catalogue'}
                      </h4>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {prod?.materials || 'Bois noble & Faïence artisanale'}
                      </p>
                    </div>
                  </div>

                  {/* Customization Details Block */}
                  <div className="space-y-2 bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#E8DFD4] text-xs">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[#996515] flex items-center gap-1">
                      <SlidersHorizontal className="size-3" /> Spécifications Demandées :
                    </span>
                    
                    <div className="text-[#1E1510] leading-relaxed whitespace-pre-line font-sans text-xs bg-[#FAF8F5] p-2.5 rounded-xl border border-[#E8DFD4]">
                      {q.personalizationDetails || q.message || 'Aucune note complémentaire.'}
                    </div>
                  </div>

                </div>

                {/* Bottom Status & Management Actions */}
                <div className="p-4 border-t border-[#E8DFD4] bg-[#FAF8F5] flex items-center justify-between gap-2 flex-wrap">
                  {/* Status switcher */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-bold text-[#64748B] mr-1">Statut :</span>
                    <button
                      onClick={() => handleUpdateQuoteStatus(q.id, 'PENDING')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        q.status === 'PENDING' ? 'bg-amber-500 text-white' : 'bg-[#FAF8F5] text-[#64748B] hover:text-[#1E1510] border border-[#E2DBD0]'
                      }`}
                    >
                      En attente
                    </button>
                    <button
                      onClick={() => handleUpdateQuoteStatus(q.id, 'CONTACTED')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        q.status === 'CONTACTED' ? 'bg-blue-500 text-white' : 'bg-[#FAF8F5] text-[#64748B] hover:text-[#1E1510] border border-[#E2DBD0]'
                      }`}
                    >
                      Contacté
                    </button>
                    <button
                      onClick={() => handleUpdateQuoteStatus(q.id, 'COMPLETED')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        q.status === 'COMPLETED' ? 'bg-emerald-500 text-white' : 'bg-[#FAF8F5] text-[#64748B] hover:text-[#1E1510] border border-[#E2DBD0]'
                      }`}
                    >
                      Validé
                    </button>
                  </div>

                  {/* Modal view & Delete */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedQuoteForInspection(q)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FDF8EE] hover:bg-[#EFECE6] border border-[#E8D7B0] text-[#996515] text-xs font-semibold transition-all cursor-pointer shadow-sm"
                    >
                      <FileText className="size-3.5" /> Fiche complète
                    </button>
                    <button
                      onClick={() => handleDeleteQuote(q.id)}
                      className="p-1.5 rounded-xl text-red-600 hover:bg-red-500/20 transition-colors cursor-pointer"
                      title="Supprimer cette demande"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

              </motion.div>
            )
          })}
        </div>
      )}

      {/* Inspection Modal for Quote Details */}
      {selectedQuoteForInspection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white border border-[#E8DFD4] w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col text-[#1E1510] max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-5 border-b border-[#E8DFD4] bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-[#C8794D]/20 border border-[#C8794D]/30 text-[#C8794D] flex items-center justify-center font-bold">
                  <FileText className="size-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#1E1510]">
                    Fiche Complète de Devis Atelier #{selectedQuoteForInspection.id}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Date de réception : {new Date(selectedQuoteForInspection.createdDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedQuoteForInspection(null)}
                className="size-8 rounded-full bg-[#FAF8F5] hover:bg-[#EFECE6] text-[#334155] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Client Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8DFD4] text-xs">
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#C8794D]">Nom du client</p>
                  <p className="font-semibold text-[#1E1510] mt-0.5">{selectedQuoteForInspection.fullName}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#C8794D]">Téléphone</p>
                  <p className="font-semibold text-[#1E1510] mt-0.5">{selectedQuoteForInspection.phoneNumber}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-[#C8794D]">Email</p>
                  <p className="font-semibold text-[#1E1510] mt-0.5 truncate">{selectedQuoteForInspection.email}</p>
                </div>
              </div>

              {/* Product Highlight */}
              {selectedQuoteForInspection.product && (
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8DFD4]">
                  <div className="size-20 rounded-xl overflow-hidden bg-black/60 border border-[#E8DFD4] shrink-0">
                    <img 
                      src={selectedQuoteForInspection.product.images?.[0]?.imageUrl || '/placeholder.png'} 
                      alt={selectedQuoteForInspection.product.name} 
                      className="size-full object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[#C8794D]">
                      {selectedQuoteForInspection.product.category?.name || 'Catalogue'}
                    </span>
                    <h4 className="font-heading text-base font-bold text-[#1E1510]">
                      {selectedQuoteForInspection.product.name}
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {selectedQuoteForInspection.product.materials || 'Bois noble & Faïence d’art'}
                    </p>
                  </div>
                </div>
              )}

              {/* Full Specifications */}
              <div className="space-y-2">
                <h4 className="text-xs uppercase font-bold text-[#C8794D] tracking-wider">
                  Détails de Personnalisation &amp; Notes
                </h4>
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8DFD4] text-sm leading-relaxed text-[#1E1510] whitespace-pre-line">
                  {selectedQuoteForInspection.personalizationDetails || selectedQuoteForInspection.message}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#E8DFD4] bg-white flex items-center justify-between">
              <button 
                onClick={() => window.print()} 
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF8F5] hover:bg-[#EFECE6] text-xs font-semibold text-[#334155] cursor-pointer"
              >
                <Printer className="size-3.5" /> Imprimer la fiche
              </button>
              <button 
                onClick={() => setSelectedQuoteForInspection(null)} 
                className="px-5 py-2 rounded-full bg-[#C8794D] hover:bg-[#B5673C] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  )
}
