'use client'

import { useEffect, useState } from 'react'
import {
  ShieldCheck,
  User,
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
} from 'lucide-react'
import { getAuthToken, setAuthToken } from '@/lib/api'
import { toast } from 'sonner'

export default function AdminSettingsPage() {
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [currentUsername, setCurrentUsername] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showCurrentPwd, setShowCurrentPwd] = useState(false)
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [showConfirmPwd, setShowConfirmPwd] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    async function loadAccount() {
      try {
        setLoadingProfile(true)
        const token = getAuthToken()
        const res = await fetch('/api/auth/credentials', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        })
        if (res.ok) {
          const data = await res.json()
          setCurrentUsername(data.username || '')
          setNewUsername(data.username || '')
          setEmail(data.email || '')
        }
      } catch (err) {
        console.error('Erreur chargement profil admin:', err)
      } finally {
        setLoadingProfile(false)
      }
    }
    loadAccount()
  }, [])

  const passwordStrength = (() => {
    if (!newPassword) return { label: '', color: '', width: '0%' }
    let score = 0
    if (newPassword.length >= 6) score++
    if (newPassword.length >= 10) score++
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score++
    if (/[0-9]/.test(newPassword)) score++
    if (/[^a-zA-Z0-9]/.test(newPassword)) score++

    if (score <= 2) return { label: 'Faible', color: 'bg-red-500', width: '33%' }
    if (score <= 3) return { label: 'Moyen', color: 'bg-amber-500', width: '66%' }
    return { label: 'Fort', color: 'bg-emerald-500', width: '100%' }
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (!currentPassword) {
      setError('Veuillez entrer votre mot de passe actuel pour confirmer.')
      return
    }

    if (newUsername.trim().length < 3) {
      setError("L'identifiant doit contenir au moins 3 caractères.")
      return
    }

    if (newPassword && newPassword.length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      return
    }

    if (newPassword && newPassword !== confirmPassword) {
      setError('La confirmation du nouveau mot de passe ne correspond pas.')
      return
    }

    try {
      setSaving(true)
      const token = getAuthToken()
      const res = await fetch('/api/auth/credentials', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim(),
          email: email.trim(),
          ...(newPassword ? { newPassword } : {}),
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la mise à jour des identifiants.')
      }

      if (data.token) {
        setAuthToken(data.token)
      }
      setCurrentUsername(data.username || newUsername.trim())
      setNewUsername(data.username || newUsername.trim())
      setEmail(data.email || email.trim())
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      const msg = data.message || 'Vos identifiants ont été mis à jour avec succès.'
      setSuccessMsg(msg)
      toast.success(msg)

      // Informer le layout (sidebar / header) du nouvel identifiant
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('aschi-admin-profile-updated'))
      }
    } catch (err: any) {
      const msg = err.message || 'Impossible de modifier les identifiants.'
      setError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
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
              <ShieldCheck className="size-3.5 text-[#C8960C]" />
              <span>Sécurité &amp; Gestion du Compte</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1510] font-bold tracking-tight">
              Identifiant &amp; Mot de Passe
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
              Modifiez votre nom d&apos;utilisateur, votre adresse e-mail et votre mot de passe administrateur en toute autonomie.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 bg-[#FAF8F5] border border-[#E8DFD4] rounded-2xl px-4 py-3 shrink-0">
            <div className="size-10 rounded-full bg-gradient-to-br from-[#3A2A1E] to-[#C8960C] text-white font-bold text-sm flex items-center justify-center shadow-xs">
              {(currentUsername || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-bold text-[#1E1510]">
                {loadingProfile ? 'Chargement...' : currentUsername || 'Administrateur'}
              </p>
              <p className="text-[10.5px] text-emerald-700 font-semibold flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Session authentifiée
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Formulaire Sécurisé ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-[#E8DFD4] rounded-2xl p-6 sm:p-7 shadow-xs space-y-6"
        >
          <div className="border-b border-[#E8DFD4] pb-4">
            <h2 className="font-serif text-xl font-bold text-[#1E1510] flex items-center gap-2">
              <KeyRound className="size-5 text-[#C8960C]" />
              Modifier mes accès administrateur
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Laissez les champs « Nouveau mot de passe » vides si vous souhaitez modifier uniquement votre identifiant ou votre e-mail.
            </p>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-red-700">
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-500" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-800">
              <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="font-semibold">{successMsg}</span>
            </div>
          )}

          {/* Identifiant + Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-[#475569] block">
                Identifiant de connexion
              </label>
              <div className="relative">
                <User className="size-4 text-[#8C7A6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={50}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Votre nouvel identifiant"
                  className="w-full bg-[#FAF8F5] border border-[#E2DBD0] focus:border-[#C8960C] focus:bg-white rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#0F172A] outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-[#475569] block">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="size-4 text-[#8C7A6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@artisanataschi.com"
                  className="w-full bg-[#FAF8F5] border border-[#E2DBD0] focus:border-[#C8960C] focus:bg-white rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#0F172A] outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Nouveau mot de passe */}
          <div className="pt-2 border-t border-[#E8DFD4] space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#996515]">
              Changement de mot de passe (optionnel)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-bold text-[#475569] block">
                  Nouveau mot de passe
                </label>
                <div className="relative">
                  <Lock className="size-4 text-[#8C7A6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 caractères"
                    autoComplete="new-password"
                    className="w-full bg-[#FAF8F5] border border-[#E2DBD0] focus:border-[#C8960C] focus:bg-white rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#0F172A] outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7A6B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>

                {newPassword && (
                  <div className="pt-1 space-y-1">
                    <div className="h-1.5 w-full bg-[#EFECE6] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                        style={{ width: passwordStrength.width }}
                      />
                    </div>
                    <p className="text-[10.5px] text-[#64748B]">
                      Niveau de sécurité : <strong className="text-[#0F172A]">{passwordStrength.label}</strong>
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-bold text-[#475569] block">
                  Confirmer le nouveau mot de passe
                </label>
                <div className="relative">
                  <Lock className="size-4 text-[#8C7A6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Répétez le mot de passe"
                    autoComplete="new-password"
                    className="w-full bg-[#FAF8F5] border border-[#E2DBD0] focus:border-[#C8960C] focus:bg-white rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#0F172A] outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7A6B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showConfirmPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {confirmPassword && newPassword && (
                  <p
                    className={`text-[10.5px] font-semibold ${
                      confirmPassword === newPassword ? 'text-emerald-600' : 'text-red-500'
                    }`}
                  >
                    {confirmPassword === newPassword
                      ? '✓ Les mots de passe correspondent'
                      : '✗ Les mots de passe ne correspondent pas'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Mot de passe actuel pour confirmation */}
          <div className="p-4 rounded-2xl bg-[#FDF8EE] border border-[#E8D7B0] space-y-2">
            <label className="text-[11px] uppercase tracking-wider font-bold text-[#996515] block">
              Mot de passe actuel (obligatoire pour enregistrer) *
            </label>
            <div className="relative">
              <ShieldCheck className="size-4 text-[#C8960C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showCurrentPwd ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Saisissez votre mot de passe actuel"
                autoComplete="current-password"
                className="w-full bg-white border border-[#E2DBD0] focus:border-[#C8960C] rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#0F172A] outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7A6B] hover:text-[#0F172A] cursor-pointer"
              >
                {showCurrentPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#2B1D14] via-[#3A2A1E] to-[#523828] hover:from-[#C17D59] hover:to-[#C8960C] text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="size-4 animate-spin text-[#F3C45E]" />
                  <span>Mise à jour...</span>
                </>
              ) : (
                <>
                  <Save className="size-4 text-[#F3C45E]" />
                  <span>Enregistrer mes identifiants</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Carte conseils sécurité */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#E8DFD4] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="size-11 rounded-xl bg-[#FDF8EE] border border-[#E8D7B0] flex items-center justify-center text-[#C8960C]">
              <ShieldCheck className="size-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#1E1510]">
              Bonnes pratiques de sécurité
            </h3>
            <ul className="space-y-3 text-xs text-[#475569] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-[#C8960C] mt-1.5 shrink-0" />
                <span>Choisissez un identifiant personnel unique plutôt que « admin ».</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-[#C8960C] mt-1.5 shrink-0" />
                <span>Utilisez un mot de passe d&apos;au moins 8 caractères combinant lettres, chiffres et symboles.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-[#C8960C] mt-1.5 shrink-0" />
                <span>Vos identifiants sont chiffrés en base de données (BCrypt) et ne sont jamais affichés sur la page de connexion.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="size-1.5 rounded-full bg-[#C8960C] mt-1.5 shrink-0" />
                <span>La modification est immédiate : votre session reste active automatiquement.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
