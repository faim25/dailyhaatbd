import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  async function fetchUserProfile(userId) {
    if (!userId) {
      setProfile(null)
      setRole(null)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, full_name')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Profile fetch error:', error.message)
      setProfile(null)
      setRole(null)
      return
    }

    setProfile(data ?? null)
    setRole(data?.role ?? null)
  }

  useEffect(() => {
    let isMounted = true

    async function initAuth() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      if (!isMounted) return

      if (error) {
        console.error('Session error:', error.message)
        setUser(null)
        setProfile(null)
        setRole(null)
        setLoading(false)
        return
      }

      const currentUser = session?.user ?? null
      setUser(currentUser)
      await fetchUserProfile(currentUser?.id)

      if (isMounted) {
        setLoading(false)
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return

      const currentUser = session?.user ?? null
      setUser(currentUser)
      await fetchUserProfile(currentUser?.id)

      if (isMounted) {
        setLoading(false)
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
    setRole(null)
  }

  return (
    <AuthContext.Provider value={{ user, profile, role, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}