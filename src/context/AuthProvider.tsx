import type { Session, User as SupabaseUser } from '@supabase/supabase-js'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as updateFirebaseProfile,
  type User as FirebaseUser,
} from 'firebase/auth'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getDataBackendMode, isCloudConfigured } from '../lib/dataService'
import { firebaseAuth, isFirebaseConfigured } from '../lib/firebase'
import { fetchFirestoreUserProfile, upsertFirestoreUserProfile } from '../lib/firestoreDb'
import { generateId } from '../lib/format'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AccountRole, UserProfile } from '../types/repair'
import {
  AuthContext,
  type AuthContextValue,
  type AuthIdentity,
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

function mapFirebaseUserFallback(fbUser: FirebaseUser): UserProfile {
  return {
    id: fbUser.uid,
    fullName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
    email: fbUser.email ?? '',
    phone: fbUser.phoneNumber ?? '',
    role: 'customer',
    isLocalProfile: false,
    createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
  }
}

function mapSupabaseUserToFallbackProfile(user: SupabaseUser): UserProfile {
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

async function fetchSupabaseProfile(user: SupabaseUser): Promise<UserProfile> {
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
  const backendMode = getDataBackendMode()
  const [session, setSession] = useState<Session | null>(null)
  const [authUser, setAuthUser] = useState<AuthIdentity | null>(null)
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null)
  const [localProfiles, setLocalProfiles] = useState<UserProfile[]>(loadStoredLocalProfiles)
  const [activeLocalId, setActiveLocalId] = useState<string | null>(loadActiveProfileId)
  const [loading, setLoading] = useState<boolean>(isCloudConfigured)

  useEffect(() => {
    if (isFirebaseConfigured && firebaseAuth) {
      let mounted = true
      const unsubscribe = onAuthStateChanged(firebaseAuth, (fbUser) => {
        if (!mounted) return
        if (fbUser) {
          setAuthUser({
            id: fbUser.uid,
            email: fbUser.email ?? '',
            provider: 'firebase',
          })
          void fetchFirestoreUserProfile(fbUser.uid).then((prof) => {
            if (!mounted) return
            if (prof) {
              setCloudProfile(prof)
            } else {
              const fallback = mapFirebaseUserFallback(fbUser)
              setCloudProfile(fallback)
              void upsertFirestoreUserProfile(fallback)
            }
            setLoading(false)
          })
        } else {
          setAuthUser(null)
          setCloudProfile(null)
          setLoading(false)
        }
      })

      return () => {
        mounted = false
        unsubscribe()
      }
    }

    if (!isSupabaseConfigured || !supabase) {
      return
    }

    let mounted = true
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const nextSession = data.session ?? null
      setSession(nextSession)
      if (nextSession?.user) {
        setAuthUser({
          id: nextSession.user.id,
          email: nextSession.user.email ?? '',
          provider: 'supabase',
        })
        const prof = await fetchSupabaseProfile(nextSession.user)
        if (mounted) setCloudProfile(prof)
      } else {
        setAuthUser(null)
        setCloudProfile(null)
      }
      if (mounted) setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) {
        setAuthUser({
          id: nextSession.user.id,
          email: nextSession.user.email ?? '',
          provider: 'supabase',
        })
        void fetchSupabaseProfile(nextSession.user).then((prof) => {
          if (mounted) setCloudProfile(prof)
        })
      } else {
        setAuthUser(null)
        setCloudProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (isFirebaseConfigured && firebaseAuth) {
      try {
        const cred = await signInWithEmailAndPassword(firebaseAuth, email, password)
        const existing = await fetchFirestoreUserProfile(cred.user.uid)
        const prof = existing ?? mapFirebaseUserFallback(cred.user)
        setCloudProfile(prof)
        return { error: null }
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Firebase sign-in failed.' }
      }
    }

    if (!supabase) return { error: 'Cloud authentication is not configured in .env yet.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signUp = useCallback(async (input: SignUpInput) => {
    if (isFirebaseConfigured && firebaseAuth) {
      try {
        const cred = await createUserWithEmailAndPassword(firebaseAuth, input.email, input.password)
        const trimmedName = input.fullName.trim()
        if (trimmedName) {
          await updateFirebaseProfile(cred.user, { displayName: trimmedName })
        }
        const prof: UserProfile = {
          id: cred.user.uid,
          fullName: trimmedName || input.email.split('@')[0],
          email: input.email.trim(),
          phone: input.phone?.trim() ?? '',
          role: input.role,
          shopName: input.role === 'shop' ? input.shopName?.trim() ?? '' : '',
          shopAddress: input.role === 'shop' ? input.shopAddress?.trim() ?? '' : '',
          shopCity: input.role === 'shop' ? input.shopCity?.trim() ?? '' : '',
          isLocalProfile: false,
          createdAt: new Date().toISOString(),
        }
        await upsertFirestoreUserProfile(prof)
        setCloudProfile(prof)
        return { error: null }
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Firebase sign-up failed.' }
      }
    }

    if (!supabase) return { error: 'Cloud authentication is not configured in .env yet.' }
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
    if (isFirebaseConfigured && firebaseAuth && firebaseAuth.currentUser) {
      await firebaseSignOut(firebaseAuth)
      setAuthUser(null)
      setCloudProfile(null)
    }
    if (supabase && session) {
      await supabase.auth.signOut()
      setAuthUser(null)
      setCloudProfile(null)
    }
    setActiveLocalId(null)
    saveActiveProfileId(null)
  }, [session])

  const activeLocalProfile = useMemo(
    () => localProfiles.find((p) => p.id === activeLocalId) ?? null,
    [localProfiles, activeLocalId],
  )

  const profile = cloudProfile ?? activeLocalProfile

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isCloudConfigured,
      backendMode,
      session,
      user: authUser,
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
      backendMode,
      session,
      authUser,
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
