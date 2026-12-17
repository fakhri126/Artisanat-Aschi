'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  Package,
  Newspaper,
  Video,
  LogOut,
  Menu,
  X,
  Gem,
  BookImage,
  ArrowLeftRight,
  Sparkles,
  Briefcase,
  Truck,
  ShieldCheck,
  ExternalLink,
  ChevronDown,
  KeyRound,
} from 'lucide-react'
import { getAuthToken, isLoggedIn, removeAuthToken } from '@/lib/api'
import { cn } from '@/lib/utils'

interface SidebarGroup {
  title: string
  items: {
    href: string
    label: string
    icon: any
  }[]
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    title: 'Vue d’ensemble',
    items: [
      { href: '/admin/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Collections & Projets',
    items: [
      { href: '/admin/catalogue', label: 'Catalogue inspiration', icon: BookImage },
      { href: '/admin/products', label: 'Pièces disponibles', icon: Package },
      { href: '/admin/bijoux-de-porte', label: 'Bijoux de Porte', icon: Sparkles },
      { href: '/admin/espaces-d-exception', label: 'Projets clés en main', icon: Briefcase },
      { href: '/admin/relooking', label: 'Relookings', icon: ArrowLeftRight },
    ],
  },
  {
    title: 'Contenu & Atelier',
    items: [
      { href: '/admin/news', label: 'Actualités', icon: Newspaper },
      { href: '/admin/deliveries', label: 'Livraisons', icon: Truck },
      { href: '/admin/videos', label: 'Gestion des Vidéos', icon: Video },
    ],
  },
  {
    title: 'Administration',
    items: [
      { href: '/admin/settings', label: 'Sécurité & Identifiants', icon: ShieldCheck },
    ],
  },
]

const PAGE_TITLES: Record<string, string> = {
  '/admin/dashboard': 'Tableau de Bord',
  '/admin/catalogue': 'Catalogue d’Inspiration',
  '/admin/products': 'Pièces Disponibles',
  '/admin/bijoux-de-porte': 'Bijoux de Porte',
  '/admin/espaces-d-exception': 'Projets Clés en Main',
  '/admin/relooking': 'Relookings & Restauration',
  '/admin/news': 'Actualités de l’Atelier',
  '/admin/deliveries': 'Livraisons',
  '/admin/videos': 'Gestion des Vidéos',
  '/admin/settings': 'Sécurité & Identifiants',
}

function getUsernameFromToken(): string {
  try {
    const token = getAuthToken()
    if (!token) return 'Admin'
    const parts = token.split('.')
    if (parts.length !== 3) return 'Admin'
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const payload = JSON.parse(atob(padded))
    return payload?.sub || 'Admin'
  } catch {
    return 'Admin'
  }
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [adminUsername, setAdminUsername] = useState('Admin')
  const profileMenuRef = useRef<HTMLDivElement>(null)

  const isLoginPage = pathname === '/admin/login'

  useEffect(() => {
    const checkAuth = () => {
      const logged = isLoggedIn()
      if (!logged && !isLoginPage) {
        setAuthenticated(false)
        router.push('/admin/login')
      } else {
        setAuthenticated(true)
        setAdminUsername(getUsernameFromToken())
      }
    }
    checkAuth()

    const handleProfileUpdated = () => {
      setAdminUsername(getUsernameFromToken())
    }
    window.addEventListener('aschi-admin-profile-updated', handleProfileUpdated)
    return () => window.removeEventListener('aschi-admin-profile-updated', handleProfileUpdated)
  }, [pathname, isLoginPage, router])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    removeAuthToken()
    window.location.href = '/admin/login'
  }

  if (isLoginPage) {
    return <>{children}</>
  }

  if (!authenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F7F4EE] text-[#1E1510]">
        <div className="text-center">
          <div className="size-10 animate-spin rounded-full border-3 border-[#C8960C] border-t-transparent mx-auto" />
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#78695C] font-semibold">
            Chargement de l&apos;administration...
          </p>
        </div>
      </div>
    )
  }

  const currentPageTitle = PAGE_TITLES[pathname] || 'Administration'
  const avatarLetter = (adminUsername || 'A').charAt(0).toUpperCase()

  const renderNavGroups = (onItemClick?: () => void) => (
    <nav className="flex-1 px-3.5 py-4 space-y-5 overflow-y-auto">
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.title} className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9A8A7B] mb-1.5">
            {group.title}
          </p>
          {group.items.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onItemClick}
                className={cn(
                  'group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200',
                  isActive
                    ? 'bg-white text-[#1E1510] font-bold shadow-[0_2px_10px_rgba(58,42,30,0.06)] border border-[#E8DFD4]'
                    : 'text-[#57493E] hover:bg-[#EFECE6]/70 hover:text-[#1E1510] border border-transparent'
                )}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-gradient-to-b from-[#C17D59] to-[#C8960C]" />
                )}
                <item.icon
                  className={cn(
                    'size-4 shrink-0 transition-colors',
                    isActive ? 'text-[#C8960C]' : 'text-[#8C7A6B] group-hover:text-[#C17D59]'
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )

  const renderSidebarFooter = (onItemClick?: () => void) => (
    <div className="p-3.5 border-t border-[#E8DFD4] mt-auto bg-[#FAF8F5] shrink-0">
      <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white border border-[#E8DFD4] shadow-2xs">
        <Link
          href="/admin/settings"
          onClick={onItemClick}
          className="flex items-center gap-2.5 min-w-0 flex-1 group"
          title="Modifier mes identifiants"
        >
          <div className="size-9 rounded-full bg-gradient-to-br from-[#3A2A1E] to-[#C8960C] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
            {avatarLetter}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1E1510] truncate group-hover:text-[#C17D59] transition-colors">
              {adminUsername}
            </p>
            <p className="text-[10px] text-[#78695C] font-medium truncate">
              Gérer mes accès
            </p>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          title="Déconnexion"
          className="p-2 text-[#78695C] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#0F172A] flex overflow-hidden">
      {/* Desktop Sidebar — Unified Ivory & Gold Luxury Theme */}
      <aside className="hidden lg:flex flex-col w-[276px] bg-[#FAF8F5] border-r border-[#E8DFD4] text-[#0F172A] shrink-0 h-screen select-none">
        {/* Brand Header */}
        <Link
          href="/admin/dashboard"
          className="pt-5 pb-5 px-5 border-b border-[#E8DFD4] flex items-center gap-3 shrink-0 hover:bg-white/60 transition-colors"
        >
          <div className="size-10 rounded-xl bg-gradient-to-br from-[#3A2A1E] via-[#5C3D28] to-[#C8960C] flex items-center justify-center text-white shadow-sm shrink-0">
            <Gem className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-lg font-bold tracking-tight text-[#1E1510] leading-tight truncate">
              Artisanat Aschi
            </h1>
            <p className="text-[9.5px] tracking-[0.18em] text-[#996515] uppercase font-sans font-bold truncate mt-0.5">
              Maison Fondée en 1960
            </p>
          </div>
        </Link>

        {renderNavGroups()}
        {renderSidebarFooter()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1E1510]/45 lg:hidden backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-50 w-[276px] bg-[#FAF8F5] border-r border-[#E8DFD4] text-[#0F172A] flex flex-col transition-transform duration-300 lg:hidden shadow-2xl',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-18 flex items-center justify-between px-5 border-b border-[#E8DFD4] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-gradient-to-br from-[#3A2A1E] to-[#C8960C] flex items-center justify-center text-white shadow-xs">
              <Gem className="size-4.5" />
            </div>
            <span className="font-serif text-base font-bold text-[#1E1510]">Artisanat Aschi</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Fermer le menu"
            className="p-1.5 rounded-xl hover:bg-[#EFECE6] text-[#1E1510] cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        {renderNavGroups(() => setSidebarOpen(false))}
        {renderSidebarFooter(() => setSidebarOpen(false))}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#F7F4EE]">
        {/* Top Header Bar — Unified Light Luxury */}
        <header className="h-16 px-4 sm:px-7 border-b border-[#E8DFD4] bg-white/90 backdrop-blur-md flex items-center justify-between gap-4 shrink-0 z-20 shadow-[0_1px_8px_rgba(58,42,30,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 border border-[#E2DBD0] rounded-xl text-[#1E1510] hover:bg-[#FAF8F5] lg:hidden cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="size-5" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="hidden sm:inline-block size-2 rounded-full bg-gradient-to-r from-[#C17D59] to-[#C8960C]" />
              <span className="font-serif text-base sm:text-lg font-bold text-[#1E1510] truncate">
                {currentPageTitle}
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EFECE6] border border-[#E2DBD0] text-xs font-semibold text-[#3A2A1E] transition-colors"
            >
              <span>Voir le site</span>
              <ExternalLink className="size-3.5 text-[#C8960C]" />
            </Link>

            <div className="relative pl-2.5 border-l border-[#E8DFD4]" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#FAF8F5] transition-colors cursor-pointer"
              >
                <div className="size-8 rounded-full bg-gradient-to-br from-[#3A2A1E] to-[#C8960C] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {avatarLetter}
                </div>
                <div className="hidden md:flex items-center gap-1.5 text-xs text-[#1E1510] font-bold">
                  <span className="max-w-[120px] truncate">{adminUsername}</span>
                  <ChevronDown
                    className={cn(
                      'size-3.5 text-[#78695C] transition-transform duration-200',
                      profileMenuOpen && 'rotate-180'
                    )}
                  />
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E8DFD4] rounded-2xl shadow-[0_14px_40px_rgba(58,42,30,0.14)] py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-[#E8DFD4]">
                    <p className="text-xs font-bold text-[#1E1510] truncate">{adminUsername}</p>
                    <p className="text-[10.5px] text-[#78695C]">Administrateur Atelier</p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#334155] hover:bg-[#FAF8F5] hover:text-[#1E1510] transition-colors"
                    >
                      <KeyRound className="size-3.5 text-[#C8960C]" />
                      <span>Identifiant &amp; Mot de passe</span>
                    </Link>
                    <Link
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex sm:hidden items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#334155] hover:bg-[#FAF8F5] hover:text-[#1E1510] transition-colors"
                    >
                      <ExternalLink className="size-3.5 text-[#C17D59]" />
                      <span>Voir le site public</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="size-3.5" />
                      <span>Se déconnecter</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic page content — Unified spacing across all pages */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto w-full">
          <div className="max-w-[1440px] mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  )
}
