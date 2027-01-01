import type { Session, User } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { generateId } from '../lib/format'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AccountRole, UserProfile } from '../types/repair'
import {
  AuthContext,
  type AuthContextValue,
  type LocalProfileInput,
  type SignUpInput,
} from './AuthContext'

const LOCAL_PROFILES_KEY = 'repairproof-local-profiles-v1'
const ACTIVE_PROFILE_KEY = 'repairproof-active-profile-v1'

function loadStoredLocalProfiles(): UserProfile[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as UserProfile[]) : []
  } catch {
    return []
  }
}

function saveStoredLocalProfiles(profiles: UserProfile[]) {
  try {
    window.localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles))
  } catch {
    // Ignore storage quota errors
  }
}

function loadActiveProfileId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_PROFILE_KEY)
  } catch {
    return null
  }
}

function saveActiveProfileId(id: string | null) {
  try {
    if (id) window.localStorage.setItem(ACTIVE_PROFILE_KEY, id)
    else window.localStorage.removeItem(ACTIVE_PROFILE_KEY)
  } catch {
    // Ignore storage errors
  }
}

function mapSupabaseUserToFallbackProfile(user: User): UserProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const role: AccountRole = meta.role === 'shop' ? 'shop' : 'customer'
  return {
    id: user.id,
    fullName: String(meta.full_name || user.email?.split('@')[0] || 'User'),
    email: user.email ?? '',
    phone: meta.phone ? String(meta.phone) : '',
    role,
    shopName: meta.shop_name ? String(meta.shop_name) : '',
    shopAddress: meta.shop_address ? String(meta.shop_address) : '',
    isLocalProfile: false,
    createdAt: user.created_at,
  }
}

async function fetchSupabaseProfile(user: User): Promise<UserProfile> {
  if (!supabase) return mapSupabaseUserToFallbackProfile(user)
  const fallback = mapSupabaseUserToFallbackProfile(user)

  try {
    const [{ data: prof }, { data: shop }] = await Promise.all([
      supabase.from('profiles').select('full_name, phone, role').eq('id', user.id).maybeSingle(),
      supabase
        .from('shops')
        .select('name, phone, address')
        .eq('owner_user_id', user.id)
        .maybeSingle(),
    ])

    return {
      ...fallback,
      fullName: prof?.full_name || fallback.fullName,
      phone: prof?.phone || shop?.phone || fallback.phone,
      role: prof?.role === 'shop' ? 'shop' : prof?.role === 'customer' ? 'customer' : fallback.role,
      shopName: shop?.name || fallback.shopName,
      shopAddress: shop?.address || fallback.shopAddress,
    }
  } catch {
    return fallback
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [supabaseProfile, setSupabaseProfile] = useState<UserProfile | null>(null)
  const [localProfiles, setLocalProfiles] = useState<UserProfile[]>(loadStoredLocalProfiles)
  const [activeLocalId, setActiveLocalId] = useState<string | null>(loadActiveProfileId)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return
    }
    let mounted = true
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const nextSession = data.session ?? null
      setSession(nextSession)
      if (nextSession?.user) {
        const prof = await fetchSupabaseProfile(nextSession.user)
        if (mounted) setSupabaseProfile(prof)
      } else {
        setSupabaseProfile(null)
      }
      if (mounted) setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) {
        void fetchSupabaseProfile(nextSession.user).then((prof) => {
          if (mounted) setSupabaseProfile(prof)
        })
      } else {
        setSupabaseProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase is not configured in .env yet.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signUp = useCallback(async (input: SignUpInput) => {
    if (!supabase) return { error: 'Supabase is not configured in .env yet.' }
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName,
          role: input.role,
          phone: input.phone ?? '',
          shop_name: input.role === 'shop' ? (input.shopName ?? '') : '',
          shop_address: input.role === 'shop' ? (input.shopAddress ?? '') : '',
        },
      },
    })
    if (error) return { error: error.message }

    // Also upsert shop profile if session is immediately active (email confirmation disabled)
    if (data.session?.user && input.role === 'shop' && input.shopName?.trim()) {
      await supabase.from('shops').insert({
        owner_user_id: data.session.user.id,
        name: input.shopName.trim(),
        technician_name: input.fullName.trim(),
        phone: input.phone?.trim() ?? '',
        email: input.email.trim(),
        address: input.shopAddress?.trim() ?? '',
      })
    }

    return { error: null }
  }, [])

  const createLocalProfile = useCallback((input: LocalProfileInput): UserProfile => {
    const next: UserProfile = {
      id: `local-${generateId()}`,
      fullName: input.fullName.trim(),
      email: input.email?.trim() ?? '',
      phone: input.phone?.trim() ?? '',
      role: input.role,
      shopName: input.role === 'shop' ? input.shopName?.trim() ?? '' : undefined,
      shopAddress: input.role === 'shop' ? input.shopAddress?.trim() ?? '' : undefined,
      shopCity: input.role === 'shop' ? input.shopCity?.trim() ?? '' : undefined,
      isLocalProfile: true,
      createdAt: new Date().toISOString(),
    }
    setLocalProfiles((prev) => {
      const updated = [next, ...prev]
      saveStoredLocalProfiles(updated)
      return updated
    })
    setActiveLocalId(next.id)
    saveActiveProfileId(next.id)
    return next
  }, [])

  const switchLocalProfile = useCallback((profileId: string) => {
    setActiveLocalId(profileId)
    saveActiveProfileId(profileId)
  }, [])

  const removeLocalProfile = useCallback((profileId: string) => {
    setLocalProfiles((prev) => {
      const updated = prev.filter((p) => p.id !== profileId)
      saveStoredLocalProfiles(updated)
      return updated
    })
    setActiveLocalId((curr) => {
      if (curr === profileId) {
        saveActiveProfileId(null)
        return null
      }
      return curr
    })
  }, [])

  const signOut = useCallback(async () => {
    if (supabase && session) {
      await supabase.auth.signOut()
      setSupabaseProfile(null)
    }
    setActiveLocalId(null)
    saveActiveProfileId(null)
  }, [session])

  const activeLocalProfile = useMemo(
    () => localProfiles.find((p) => p.id === activeLocalId) ?? null,
    [localProfiles, activeLocalId],
  )

  const profile = isSupabaseConfigured ? supabaseProfile : activeLocalProfile

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      session,
      user: session?.user ?? null,
      profile,
      localProfiles,
      loading,
      signIn,
      signUp,
      createLocalProfile,
      switchLocalProfile,
      removeLocalProfile,
      signOut,
    }),
    [
      session,
      profile,
      localProfiles,
      loading,
      signIn,
      signUp,
      createLocalProfile,
      switchLocalProfile,
      removeLocalProfile,
      signOut,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
