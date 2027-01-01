import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { DataBackendMode } from '../lib/dataService'
import type { AccountRole, UserProfile } from '../types/repair'

export interface AuthIdentity {
  id: string
  email: string
  provider: 'firebase' | 'supabase'
}

export interface SignUpInput {
  email: string
  password: string
  fullName: string
  role: AccountRole
  phone?: string
  shopName?: string
  shopAddress?: string
  shopCity?: string
}

export interface LocalProfileInput {
  fullName: string
  email?: string
  role: AccountRole
  phone?: string
  shopName?: string
  shopAddress?: string
  shopCity?: string
}

export interface AuthContextValue {
  isConfigured: boolean
  backendMode: DataBackendMode
  session: Session | null
  user: AuthIdentity | null
  profile: UserProfile | null
  localProfiles: UserProfile[]
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (input: SignUpInput) => Promise<{ error: string | null }>
  createLocalProfile: (input: LocalProfileInput) => UserProfile
  switchLocalProfile: (profileId: string) => void
  removeLocalProfile: (profileId: string) => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
