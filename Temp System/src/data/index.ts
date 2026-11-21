import { createMockSource } from './mock/mockSource'
import type { DataSource } from './source'
import { createSupabaseSource } from './supabase/supabaseSource'

const kind = (import.meta.env.VITE_DATA_SOURCE ?? 'mock') as 'mock' | 'supabase'

/** The app's single data source. Switch with VITE_DATA_SOURCE in .env. */
export const data: DataSource = kind === 'supabase' ? createSupabaseSource() : createMockSource()

export type { CompetitionBundle, DataSource, DemoAccount, SignedIn } from './source'
