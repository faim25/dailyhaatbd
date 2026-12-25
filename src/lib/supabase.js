import { createClient } from '@supabase/supabase-js'

// Supabase Dashboard -> Project Settings -> API থেকে Project URL বসান
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://xqxyzmnkfvcqscvlgzjg.supabase.co'

// Supabase Dashboard -> Project Settings -> API থেকে anon public key বসান
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_tQDqlsJ-UCWl9-o_m4Rsvw_qMakr5FE'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)