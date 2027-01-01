import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Info,
  Lock,
  LogOut,
  ShieldCheck,
  Store,
  Trash2,
  User,
  UserPlus,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { TextField } from '../components/ui/Input'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { cn } from '../lib/cn'
import type { AccountRole } from '../types/repair'

export function AuthPage() {
  const { lang } = useLanguage()
  const { showToast } = useToast()
  const {
    isConfigured,
    user,
    profile,
    localProfiles,
    signIn,
    signUp,
    createLocalProfile,
    switchLocalProfile,
    removeLocalProfile,
    signOut,
  } = useAuth()

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [role, setRole] = useState<AccountRole>('customer')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [shopName, setShopName] = useState('')
  const [shopAddress, setShopAddress] = useState('')
  const [shopCity, setShopCity] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSetupGuide, setShowSetupGuide] = useState(false)

  const handleSupabaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email.trim() || password.length < 6) {
      setError(
        lang === 'hi'
          ? 'सही ईमेल और कम से कम 6 अक्षरों का पासवर्ड दर्ज करें।'
          : 'Please enter a valid email and a password of at least 6 characters.',
      )
      return
    }
    if (mode === 'signup' && !fullName.trim()) {
      setError(lang === 'hi' ? 'कृपया पूरा नाम दर्ज करें।' : 'Please enter your full name.')
      return
    }
    if (mode === 'signup' && role === 'shop' && !shopName.trim()) {
      setError(lang === 'hi' ? 'कृपया रिपेयर शॉप का नाम दर्ज करें।' : 'Please enter your repair shop name.')
      return
    }

    setBusy(true)
    try {
      const res =
        mode === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp({
              email: email.trim(),
              password,
              fullName: fullName.trim() || email.split('@')[0],
              role,
              phone: phone.trim(),
              shopName: shopName.trim(),
              shopAddress: shopAddress.trim(),
            })

      if (res.error) {
        setError(res.error)
      } else {
        showToast(
          mode === 'signin'
            ? lang === 'hi'
              ? 'सफलतापूर्वक लॉग इन हुआ!'
              : 'Signed in successfully!'
            : lang === 'hi'
              ? 'खाता बन गया!'
              : `${role === 'shop' ? 'Repair Shop' : 'Customer'} account created!`,
          'success',
        )
      }
    } finally {
      setBusy(false)
    }
  }

  const handleCreateLocalProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!fullName.trim()) {
      setError(lang === 'hi' ? 'कृपया पूरा नाम दर्ज करें।' : 'Please enter a full name.')
      return
    }
    if (role === 'shop' && !shopName.trim()) {
      setError(lang === 'hi' ? 'कृपया शॉप का नाम दर्ज करें।' : 'Please enter the shop name.')
      return
    }
    createLocalProfile({
      fullName,
      email,
      role,
      phone,
      shopName,
      shopAddress,
      shopCity,
    })
    setFullName('')
    setEmail('')
    setPhone('')
    setShopName('')
    setShopAddress('')
    setShopCity('')
    showToast(
      lang === 'hi'
        ? `${role === 'shop' ? 'रिपेयर शॉप' : 'ग्राहक'} प्रोफ़ाइल सक्रिय हुई`
        : `${role === 'shop' ? 'Repair Shop' : 'Customer'} workspace profile activated`,
      'success',
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111827] text-[#34D399] dark:bg-[var(--surface)]">
          {isConfigured ? <Cloud className="h-6 w-6" /> : <Database className="h-6 w-6" />}
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          {lang === 'hi'
            ? 'RepairProof ग्राहक व शॉप खाता'
            : 'Customer & Repair Shop Accounts'}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {lang === 'hi'
            ? 'अलग-अलग भूमिकाओं (Customer / Repair Shop) के साथ Supabase Auth या Local-First प्रोफ़ाइल।'
            : 'Separate Customer and Repair Shop profiles backed by Supabase Auth or Local-First workspace mode.'}
        </p>
      </div>

      {/* Active Signed-In Profile Banner (Works in both Cloud & Local Modes) */}
      {profile && (
        <Card className="mb-6 border-[var(--success-border)] bg-[var(--success-bg)]/50">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#111827] text-[#34D399]">
                {profile.role === 'shop' ? (
                  <Store className="h-5 w-5" />
                ) : (
                  <User className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {profile.role === 'shop'
                      ? lang === 'hi'
                        ? 'रिपेयर शॉप भूमिका'
                        : 'Repair Shop Role'
                      : lang === 'hi'
                        ? 'ग्राहक भूमिका'
                        : 'Customer Role'}
                  </Badge>
                  <Badge tone={profile.isLocalProfile ? 'slate' : 'blue'}>
                    {profile.isLocalProfile ? 'Local Workspace' : 'Supabase Auth'}
                  </Badge>
                </div>
                <h2 className="mt-1.5 text-lg font-extrabold text-[var(--text-primary)]">
                  {profile.role === 'shop' && profile.shopName
                    ? `${profile.shopName} (${profile.fullName})`
                    : profile.fullName}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {[profile.email, profile.phone, profile.shopAddress].filter(Boolean).join(' · ') ||
                    (user ? user.id : 'Stored locally in browser')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link to={profile.role === 'shop' ? '/shop-dashboard' : '/dashboard'}>
                <Button size="sm" variant="primary">
                  {profile.role === 'shop'
                    ? lang === 'hi'
                      ? 'शॉप डैशबोर्ड'
                      : 'Shop Dashboard'
                    : lang === 'hi'
                      ? 'डैशबोर्ड'
                      : 'Dashboard'}
                </Button>
              </Link>
              <Button
                size="sm"
                variant="secondary"
                icon={<LogOut className="h-4 w-4" />}
                onClick={() => void signOut()}
              >
                {lang === 'hi' ? 'साइन आउट' : 'Sign Out'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {!isConfigured ? (
        <div className="space-y-6">
          {/* Honest Local-First Notice */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-4">
              <div className="flex items-start gap-3">
                <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary-ink)]" />
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {lang === 'hi'
                      ? 'Local-First प्रोफ़ाइल मोड सक्रिय है (बिना पासवर्ड / OTP)'
                      : 'Local-First Workspace Profile Mode (No Passwords or OTPs)'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {lang === 'hi'
                      ? 'Supabase .env सेट न होने पर आप बिना किसी पासवर्ड के ग्राहक या रिपेयर शॉप प्रोफ़ाइल बनाकर पूरे ऐप का उपयोग कर सकते हैं।'
                      : 'Supabase .env keys are not configured yet. Create or switch local Customer / Repair Shop workspace profiles below without storing passwords or OTPs.'}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowSetupGuide((v) => !v)}
              >
                {showSetupGuide
                  ? lang === 'hi'
                    ? 'गाइड छिपाएं'
                    : 'Hide Supabase Guide'
                  : lang === 'hi'
                    ? 'Supabase सेटअप गाइड'
                    : 'Supabase Setup Guide'}
              </Button>
            </div>

            {showSetupGuide && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                <ol className="list-decimal space-y-2 pl-5">
                  <li>Create a Supabase project and run <code className="font-mono font-bold">supabase/schema.sql</code> in the SQL Editor.</li>
                  <li>Add <code className="font-mono font-bold">VITE_SUPABASE_URL</code> and <code className="font-mono font-bold">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono">.env</code>.</li>
                </ol>
                <pre className="mt-2 overflow-x-auto rounded-xl border border-[var(--border)] bg-[#111827] p-3 text-xs text-[#34D399]">
                  {`VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co\nVITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY`}
                </pre>
              </div>
            )}

            {/* Quick Role Demo Presets */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-4">
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {lang === 'hi' ? 'त्वरित परीक्षण प्रोफ़ाइल:' : 'Quick test profiles:'}
              </span>
              <Button
                size="sm"
                variant="secondary"
                icon={<User className="h-3.5 w-3.5 text-[var(--primary-ink)]" />}
                onClick={() => {
                  createLocalProfile({
                    fullName: 'Amit Sharma',
                    email: 'amit.customer@example.local',
                    phone: '+91 98100 00001',
                    role: 'customer',
                  })
                  showToast('Demo Customer profile active', 'success')
                }}
              >
                {lang === 'hi' ? 'डेमो ग्राहक (Amit)' : 'Demo Customer'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<Store className="h-3.5 w-3.5 text-[var(--primary-ink)]" />}
                onClick={() => {
                  createLocalProfile({
                    fullName: 'Ramesh Verma',
                    shopName: 'Shree Mobile Care',
                    phone: '+91 98200 00002',
                    shopAddress: 'Nehru Place, New Delhi',
                    shopCity: 'New Delhi',
                    role: 'shop',
                  })
                  showToast('Demo Repair Shop profile active', 'success')
                }}
              >
                {lang === 'hi' ? 'डेमो शॉप (Shree Care)' : 'Demo Repair Shop'}
              </Button>
            </div>

            {/* Create Local Customer / Shop Form */}
            <form onSubmit={handleCreateLocalProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition',
                    role === 'customer'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-secondary)] hover:border-[var(--border-hover)]',
                  )}
                >
                  <User className="h-5 w-5 shrink-0 text-[var(--primary-ink)]" />
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {lang === 'hi' ? 'ग्राहक (Owner)' : 'Customer'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {lang === 'hi' ? 'फोन मालिक' : 'Phone owner account'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('shop')}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition',
                    role === 'shop'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-secondary)] hover:border-[var(--border-hover)]',
                  )}
                >
                  <Store className="h-5 w-5 shrink-0 text-[var(--primary-ink)]" />
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {lang === 'hi' ? 'रिपेयर शॉप' : 'Repair Shop'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {lang === 'hi' ? 'तकनीशियन व दुकान' : 'Shop & technician portal'}
                    </p>
                  </div>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={
                    role === 'shop'
                      ? lang === 'hi'
                        ? 'तकनीशियन / मालिक का नाम'
                        : 'Owner / Technician name'
                      : lang === 'hi'
                        ? 'पूरा नाम'
                        : 'Full name'
                  }
                  placeholder="e.g. Amit Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <TextField
                  label={lang === 'hi' ? 'संपर्क नंबर (वैकल्पिक)' : 'Phone (optional)'}
                  placeholder="+91 98XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {role === 'shop' && (
                  <>
                    <TextField
                      label={lang === 'hi' ? 'रिपेयर शॉप का नाम' : 'Repair shop name'}
                      placeholder="e.g. City Mobile Care"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      required
                    />
                    <TextField
                      label={lang === 'hi' ? 'शॉप का पता' : 'Shop address'}
                      placeholder="e.g. Shop 14, Main Market"
                      value={shopAddress}
                      onChange={(e) => setShopAddress(e.target.value)}
                    />
                  </>
                )}
                <div className="sm:col-span-2">
                  <TextField
                    label={lang === 'hi' ? 'ईमेल (वैकल्पिक)' : 'Email (optional)'}
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger)]">
                  {error}
                </p>
              )}

              <Button type="submit" variant="primary" size="lg" icon={<UserPlus className="h-4 w-4" />}>
                {role === 'shop'
                  ? lang === 'hi'
                    ? 'रिपेयर शॉप प्रोफ़ाइल बनाएं'
                    : 'Register Local Repair Shop Profile'
                  : lang === 'hi'
                    ? 'ग्राहक प्रोफ़ाइल बनाएं'
                    : 'Register Local Customer Profile'}
              </Button>
            </form>
          </Card>

          {/* Saved Local Profiles Switcher */}
          {localProfiles.length > 0 && (
            <Card className="space-y-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {lang === 'hi' ? 'सहेजी गई लोकल प्रोफ़ाइल' : 'Saved Workspace Profiles'}
              </h2>
              <div className="space-y-2">
                {localProfiles.map((p) => {
                  const isActive = profile?.id === p.id
                  return (
                    <div
                      key={p.id}
                      className={cn(
                        'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3',
                        isActive
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface-secondary)]',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {p.role === 'shop' ? (
                          <Store className="h-4 w-4 text-[var(--primary-ink)]" />
                        ) : (
                          <User className="h-4 w-4 text-[var(--primary-ink)]" />
                        )}
                        <div>
                          <p className="text-sm font-bold text-[var(--text-primary)]">
                            {p.role === 'shop' && p.shopName ? `${p.shopName} (${p.fullName})` : p.fullName}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {p.role === 'shop' ? 'Repair Shop' : 'Customer'}
                            {p.phone ? ` · ${p.phone}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isActive ? (
                          <Badge tone="emerald">Active</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => switchLocalProfile(p.id)}
                          >
                            Switch
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeLocalProfile(p.id)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                          aria-label="Remove profile"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </div>
      ) : (
        /* Cloud Supabase Mode */
        !user && (
          <Card className="space-y-5">
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setError(null)
                }}
                className={`flex-1 cursor-pointer rounded-lg py-2 text-sm font-bold transition ${
                  mode === 'signin'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lang === 'hi' ? 'साइन इन' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setError(null)
                }}
                className={`flex-1 cursor-pointer rounded-lg py-2 text-sm font-bold transition ${
                  mode === 'signup'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lang === 'hi' ? 'नया खाता बनाएं' : 'Register Account'}
              </button>
            </div>

            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl border-2 p-3 text-left transition',
                    role === 'customer'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-secondary)]',
                  )}
                >
                  <User className="h-4.5 w-4.5 text-[var(--primary-ink)]" />
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {lang === 'hi' ? 'ग्राहक खाता' : 'Customer Account'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('shop')}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl border-2 p-3 text-left transition',
                    role === 'shop'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--border)] bg-[var(--surface-secondary)]',
                  )}
                >
                  <Store className="h-4.5 w-4.5 text-[var(--primary-ink)]" />
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {lang === 'hi' ? 'रिपेयर शॉप खाता' : 'Repair Shop Account'}
                  </span>
                </button>
              </div>
            )}

            <form onSubmit={handleSupabaseSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <TextField
                    label={
                      role === 'shop'
                        ? lang === 'hi'
                          ? 'तकनीशियन / मालिक का नाम'
                          : 'Owner / Technician name'
                        : lang === 'hi'
                          ? 'पूरा नाम'
                          : 'Full name'
                    }
                    placeholder="e.g. Amit Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                  {role === 'shop' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        label={lang === 'hi' ? 'रिपेयर शॉप का नाम' : 'Repair shop name'}
                        placeholder="e.g. Shree Mobile Care"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        required
                      />
                      <TextField
                        label={lang === 'hi' ? 'शॉप पता' : 'Shop address'}
                        placeholder="e.g. Main Market, Delhi"
                        value={shopAddress}
                        onChange={(e) => setShopAddress(e.target.value)}
                      />
                    </div>
                  )}
                  <TextField
                    label={lang === 'hi' ? 'फ़ोन नंबर (वैकल्पिक)' : 'Phone (optional)'}
                    placeholder="+91 98XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </>
              )}
              <TextField
                label={lang === 'hi' ? 'ईमेल' : 'Email'}
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <TextField
                label={lang === 'hi' ? 'पासवर्ड' : 'Password'}
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <div className="flex items-start gap-2 rounded-xl bg-[var(--surface-secondary)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary-ink)]" />
                <span>
                  {lang === 'hi'
                    ? 'पासवर्ड केवल आपके Supabase प्रोजेक्ट द्वारा सुरक्षित रूप से संभाला जाता है।'
                    : 'Authentication is handled directly by Supabase Auth. RepairProof never asks for device unlock PINs, bank OTPs, or phone passwords.'}
                </span>
              </div>

              {error && (
                <p className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger)]">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={busy}
                className="w-full"
                icon={mode === 'signin' ? <Lock className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              >
                {mode === 'signin'
                  ? lang === 'hi'
                    ? 'साइन इन करें'
                    : 'Sign In'
                  : role === 'shop'
                    ? lang === 'hi'
                      ? 'रिपेयर शॉप खाता बनाएं'
                      : 'Create Repair Shop Account'
                    : lang === 'hi'
                      ? 'ग्राहक खाता बनाएं'
                      : 'Create Customer Account'}
              </Button>
            </form>
          </Card>
        )
      )}

      <div className="mt-6 flex justify-center">
        <Link to="/privacy">
          <Button variant="ghost" size="sm" icon={<ShieldCheck className="h-4 w-4" />}>
            {lang === 'hi' ? 'प्राइवेसी व सुरक्षा वादे देखें' : 'View Privacy & Security Promises'}
          </Button>
        </Link>
      </div>
    </div>
  )
}
