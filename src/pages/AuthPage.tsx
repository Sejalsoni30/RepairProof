import { Cloud, CloudOff, Database, Lock, LogOut, ShieldCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { TextField } from '../components/ui/Input'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'

export function AuthPage() {
  const { lang } = useLanguage()
  const { showToast } = useToast()
  const { isConfigured, user, signIn, signUp, signOut } = useAuth()

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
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
    setBusy(true)
    try {
      const res =
        mode === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp(email.trim(), password, fullName.trim() || email.split('@')[0])

      if (res.error) {
        setError(res.error)
      } else {
        showToast(
          mode === 'signin'
            ? lang === 'hi'
              ? 'सफलतापूर्वक लॉग इन हुआ!'
              : 'Signed in successfully!'
            : lang === 'hi'
              ? 'खाता बन गया! ईमेल पुष्टि जांचें।'
              : 'Account created! Check your email if confirmation is enabled.',
          'success',
        )
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111827] text-[#34D399] dark:bg-[var(--surface)]">
          {isConfigured ? <Cloud className="h-6 w-6" /> : <Database className="h-6 w-6" />}
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          {lang === 'hi' ? 'RepairProof खाता और क्लाउड सिंक' : 'RepairProof Account & Cloud Sync'}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {lang === 'hi'
            ? 'Supabase Auth, PostgreSQL, Storage और Realtime के लिए तैयार।'
            : 'Powered by Supabase Auth, PostgreSQL, Storage, and Realtime.'}
        </p>
      </div>

      {!isConfigured ? (
        <Card className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4 text-sm text-[var(--warning)]">
            <CloudOff className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">
                {lang === 'hi'
                  ? 'अभी Local-First Mode (IndexedDB) सक्रिय है'
                  : 'Currently running in Local-First Mode (IndexedDB)'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {lang === 'hi'
                  ? 'Supabase अभी कनेक्ट नहीं है, इसलिए सभी रिकॉर्ड और फोटो सुरक्षित रूप से आपके ब्राउज़र में काम कर रहे हैं। क्लाउड लॉगिन और क्रॉस-डिवाइस शॉप पोर्टल चालू करने के लिए ये चरण पूरे करें:'
                  : 'Supabase environment variables are not configured yet, so every feature currently runs cleanly inside your browser’s IndexedDB. To enable cloud authentication, PostgreSQL persistence, private photo storage, and cross-device realtime updates:'}
              </p>
            </div>
          </div>

          <ol className="list-decimal space-y-2.5 pl-5 text-sm text-[var(--text-secondary)]">
            <li>
              {lang === 'hi'
                ? 'एक नया Supabase प्रोजेक्ट बनाएं।'
                : 'Create a new project at Supabase.'}
            </li>
            <li>
              {lang === 'hi'
                ? 'Supabase SQL Editor में इस रिपो की फाइल '
                : 'Run the SQL migration file '}
              <code className="rounded bg-[var(--surface-secondary)] px-1.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                supabase/schema.sql
              </code>
              {lang === 'hi'
                ? ' चलाएं (इससे सभी टेबल, RLS, Storage और RPC बन जाएंगे)।'
                : ' in your Supabase SQL Editor (creates all tables, RLS policies, Storage bucket, Realtime, and invite-token RPCs).'}
            </li>
            <li>
              {lang === 'hi'
                ? 'प्रोजेक्ट रूट में .env फाइल बनाएं और भरें:'
                : 'Copy .env.example to .env and set:'}
              <pre className="mt-2 overflow-x-auto rounded-xl border border-[var(--border)] bg-[#111827] p-3 text-xs text-[#34D399]">
                {`VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co\nVITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY`}
              </pre>
            </li>
            <li>
              {lang === 'hi' ? 'डेव सर्वर रीस्टार्ट करें।' : 'Restart the Vite dev server.'}
            </li>
          </ol>

          <div className="flex flex-wrap justify-between gap-3 border-t border-[var(--border)] pt-4">
            <Link to="/dashboard">
              <Button variant="primary">
                {lang === 'hi' ? 'डैशबोर्ड पर जारी रखें' : 'Continue to Dashboard'}
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="secondary" icon={<ShieldCheck className="h-4 w-4" />}>
                {lang === 'hi' ? 'प्राइवेसी देखें' : 'Privacy & Security'}
              </Button>
            </Link>
          </div>
        </Card>
      ) : user ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Badge tone="emerald">
                <Cloud className="h-3.5 w-3.5" />
                Supabase Connected
              </Badge>
              <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)]">{user.email}</h2>
              <p className="text-xs text-[var(--text-muted)]">User ID: {user.id}</p>
            </div>
            <Button
              variant="secondary"
              icon={<LogOut className="h-4 w-4" />}
              onClick={() => void signOut()}
            >
              {lang === 'hi' ? 'लॉग आउट' : 'Sign Out'}
            </Button>
          </div>
          <Link to="/dashboard">
            <Button variant="primary" className="w-full sm:w-auto">
              {lang === 'hi' ? 'डैशबोर्ड खोलें' : 'Go to Dashboard'}
            </Button>
          </Link>
        </Card>
      ) : (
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
              {lang === 'hi' ? 'नया खाता बनाएं' : 'Create Account'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <TextField
                label={lang === 'hi' ? 'पूरा नाम' : 'Full name'}
                placeholder="e.g. Amit Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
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
                : lang === 'hi'
                  ? 'खाता बनाएं'
                  : 'Create Account'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  )
}
