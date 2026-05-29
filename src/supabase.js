import { createClient } from '@supabase/supabase-js'

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL
const supabaseKey  = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

// Drop-in replacement for window.storage used in the CRM
export const storage = {
  async get(key) {
    try {
      const { data, error } = await supabase
        .from('crm_storage')
        .select('value')
        .eq('key', key)
        .maybeSingle()
      if (error) throw error
      return data ? { value: data.value } : null
    } catch {
      return null
    }
  },

  async set(key, value) {
    try {
      const { error } = await supabase
        .from('crm_storage')
        .upsert({ key, value }, { onConflict: 'key' })
      if (error) throw error
      return { key, value }
    } catch {
      return null
    }
  },

  async delete(key) {
    try {
      const { error } = await supabase
        .from('crm_storage')
        .delete()
        .eq('key', key)
      if (error) throw error
      return { key, deleted: true }
    } catch {
      return null
    }
  }
}
