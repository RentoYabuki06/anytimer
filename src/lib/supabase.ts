import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Supabase の接続先が未設定なら null。
 * その場合アプリは「ローカルモード」で動き、記録は端末内だけに保存される。
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null
