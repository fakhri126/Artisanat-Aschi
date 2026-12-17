'use client'

import { useState, useEffect } from 'react'
import { Briefcase, InboxIcon } from 'lucide-react'
import DemandesTab from './DemandesTab'
import ProjectsTab from './ProjectsTab'

type Tab = 'projets' | 'demandes'

export default function AdminEspacesDExceptionPage() {
  const [activeTab, setActiveTab] = useState<Tab>('demandes')
  const [pendingCount, setPendingCount] = useState<number>(0)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      const tab = urlParams.get('tab')
      if (tab === 'projets' || tab === 'projects') {
        setActiveTab('projets')
      } else if (tab === 'demandes' || tab === 'quotes') {
        setActiveTab('demandes')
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
              <Briefcase className="size-3 text-[#C8960C]" /> Architecture Monumentale &amp; Projets Clés en Main
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1510] font-bold tracking-tight">
              Espaces d&apos;Exception
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
              Gérez séparément les demandes d&apos;études personnalisées des clients et votre portfolio de prestige.
            </p>
          </div>

          {/* ─── Switcher des Onglets Unifié ─── */}
          <div className="inline-flex bg-[#EFECE6] p-1.5 rounded-2xl border border-[#E2DBD0] gap-1.5 self-start md:self-auto shrink-0">
            <button
              onClick={() => setActiveTab('demandes')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'demandes'
                  ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
                  : 'text-[#64748B] hover:text-[#1E1510]'
              }`}
            >
              <InboxIcon className="size-3.5 text-[#C17D59]" />
              <span>Demandes Reçues</span>
              {pendingCount > 0 && (
                <span className="ml-0.5 bg-[#FDF8EE] text-[#996515] border border-[#E8D7B0] text-[10px] font-extrabold rounded-full px-1.5 py-0.2">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('projets')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'projets'
                  ? 'bg-white text-[#1E1510] shadow-xs border border-[#E2DBD0]'
                  : 'text-[#64748B] hover:text-[#1E1510]'
              }`}
            >
              <Briefcase className="size-3.5 text-[#C8960C]" />
              <span>Mes Projets Clés en Main</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Contenu des Onglets ─── */}
      <div>
        {activeTab === 'demandes' && <DemandesTab onPendingCountChange={setPendingCount} />}
        {activeTab === 'projets' && <ProjectsTab />}
      </div>
    </div>
  )
}
