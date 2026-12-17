'use client'

import { useState, useEffect } from 'react'
import { adminApi, isLoggedIn } from '@/lib/api'
import { Gem, Lock, User, AlertCircle, Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isLoggedIn()) {
      window.location.replace('/admin/dashboard')
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await adminApi.login({ username: username.trim(), password })
      window.location.replace('/admin/dashboard')
    } catch (err: any) {
      setError(err.message || 'Identifiants invalides. Veuillez vérifier votre nom d’utilisateur et mot de passe.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#0F172A] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle luxury radial ambiance */}
      <div className="pointer-events-none absolute -top-40 -left-40 size-[480px] rounded-full bg-[#C8960C]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 size-[480px] rounded-full bg-[#C17D59]/12 blur-3xl" />

      <div className="relative w-full max-w-md bg-white border border-[#E8DFD4] rounded-3xl shadow-[0_24px_64px_rgba(58,42,30,0.10)] overflow-hidden">
        {/* Signature Maison Aschi gold accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#3A2A1E] via-[#C8960C] to-[#C17D59]" />

        <div className="p-8 sm:p-10">
          {/* Header */}
          <div className="flex flex-col items-center text-center">
            <div className="size-14 rounded-2xl bg-gradient-to-br from-[#3A2A1E] via-[#5C3D28] to-[#C8960C] flex items-center justify-center text-white shadow-[0_10px_25px_rgba(58,42,30,0.22)] mb-4">
              <Gem className="size-7" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF0E6] border border-[#E8DFD4] text-[#996515] text-[10px] font-bold uppercase tracking-[0.2em] mb-2">
              <ShieldCheck className="size-3 text-[#C8960C]" />
              Accès Sécurisé
            </span>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1E1510]">
              Artisanat Aschi
            </h1>
            <p className="mt-1.5 text-xs text-[#64748B]">
              Connectez-vous pour accéder à votre espace d&apos;administration
            </p>
          </div>

          {/* Error alert */}
          {error && (
            <div className="mt-6 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-500" />
              <p className="leading-relaxed font-medium">{error}</p>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" autoComplete="on">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-username"
                className="text-[11px] uppercase tracking-wider text-[#475569] font-bold block"
              >
                Identifiant
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#8C7A6B]">
                  <User className="size-4" />
                </span>
                <input
                  id="admin-username"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Entrez votre identifiant"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#FAF8F5] border border-[#E2DBD0] focus:border-[#C8960C] focus:bg-white focus:ring-4 focus:ring-[#C8960C]/10 rounded-xl py-3 pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="text-[11px] uppercase tracking-wider text-[#475569] font-bold block"
              >
                Mot de passe
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#8C7A6B]">
                  <Lock className="size-4" />
                </span>
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#FAF8F5] border border-[#E2DBD0] focus:border-[#C8960C] focus:bg-white focus:ring-4 focus:ring-[#C8960C]/10 rounded-xl py-3 pl-10 pr-11 text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#8C7A6B] hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 rounded-xl bg-gradient-to-r from-[#2B1D14] via-[#3A2A1E] to-[#523828] hover:from-[#C17D59] hover:via-[#C8960C] hover:to-[#B8860B] py-3.5 px-5 text-xs font-bold uppercase tracking-[0.16em] text-white transition-all duration-300 disabled:opacity-50 cursor-pointer shadow-[0_8px_22px_rgba(58,42,30,0.22)] hover:shadow-[0_10px_28px_rgba(200,150,12,0.32)] flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <span className="size-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  <span>Connexion en cours...</span>
                </>
              ) : (
                <>
                  <span>Se connecter</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E8DFD4] flex items-center justify-between text-[11px] text-[#78695C]">
            <span className="uppercase tracking-widest font-semibold text-[10px]">
              Maison Fondée en 1960
            </span>
            <Link
              href="/"
              className="font-semibold text-[#C17D59] hover:text-[#996515] transition-colors"
            >
              ← Retour au site
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
