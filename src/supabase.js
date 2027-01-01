import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

const storageKey = 'renaissance-douce-2027'

function readLocal(table) {
  try {
    return JSON.parse(localStorage.getItem(`${storageKey}:${table}`) || '[]')
  } catch {
    return []
  }
}

function writeLocal(table, rows) {
  localStorage.setItem(`${storageKey}:${table}`, JSON.stringify(rows))
}

function matchesConflict(item, row, conflict) {
  return conflict.split(',').every((key) => item[key] === row[key])
}

export async function listRows(table, userId, options = {}) {
  if (!isSupabaseConfigured) {
    return readLocal(table).filter((row) => !userId || row.user_id === userId)
  }
  try {
    let query = supabase.from(table).select('*').order(options.orderBy || 'created_at', {
      ascending: options.ascending ?? false,
    })
    if (userId) query = query.eq('user_id', userId)
    if (options.limit) query = query.limit(options.limit)
    const { data, error } = await query
    if (error) throw error
    const rows = data || []
    writeLocal(table, rows)
    return rows
  } catch {
    return readLocal(table).filter((row) => !userId || row.user_id === userId)
  }
}

export async function saveRow(table, row, conflict = 'id') {
  if (!isSupabaseConfigured) {
    const rows = readLocal(table)
    const index = rows.findIndex((item) => matchesConflict(item, row, conflict))
    if (index >= 0) rows[index] = { ...rows[index], ...row }
    else rows.unshift({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row })
    writeLocal(table, rows)
    return rows[index >= 0 ? index : 0]
  }
  try {
    const { data, error } = await supabase.from(table).upsert(row, { onConflict: conflict }).select().single()
    if (error) throw error
    cacheRow(table, data, conflict)
    return data
  } catch {
    return cacheRow(table, row, conflict)
  }
}

export async function insertRow(table, row) {
  if (!isSupabaseConfigured) {
    const rows = readLocal(table)
    const saved = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }
    writeLocal(table, [saved, ...rows])
    return saved
  }
  try {
    const { data, error } = await supabase.from(table).insert(row).select().single()
    if (error) throw error
    writeLocal(table, [data, ...readLocal(table)])
    return data
  } catch {
    const saved = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }
    writeLocal(table, [saved, ...readLocal(table)])
    return saved
  }
}

export async function deleteRow(table, id) {
  if (!isSupabaseConfigured) {
    writeLocal(table, readLocal(table).filter((row) => row.id !== id))
    return
  }
  try {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw error
  } finally {
    writeLocal(table, readLocal(table).filter((row) => row.id !== id))
  }
}

function cacheRow(table, row, conflict) {
  const rows = readLocal(table)
  const index = rows.findIndex((item) => matchesConflict(item, row, conflict))
  const saved = {
    ...(index >= 0 ? rows[index] : {}),
    id: row.id || (index >= 0 ? rows[index].id : crypto.randomUUID()),
    created_at: row.created_at || (index >= 0 ? rows[index].created_at : new Date().toISOString()),
    ...row,
  }
  if (index >= 0) rows[index] = saved
  else rows.unshift(saved)
  writeLocal(table, rows)
  return saved
}
