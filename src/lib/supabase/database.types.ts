export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      tasks: {
        Row: {
          created_at: string
          description: string | null
          discipline: 'Art' | 'Audio' | 'Design' | 'Engineering' | 'QA'
          due_date: string | null
          id: string
          position: number
          priority: 'low' | 'normal' | 'high'
          status: 'todo' | 'in_progress' | 'in_review' | 'done'
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          discipline?: 'Art' | 'Audio' | 'Design' | 'Engineering' | 'QA'
          due_date?: string | null
          id?: string
          position?: number
          priority?: 'low' | 'normal' | 'high'
          status?: 'todo' | 'in_progress' | 'in_review' | 'done'
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          discipline?: 'Art' | 'Audio' | 'Design' | 'Engineering' | 'QA'
          due_date?: string | null
          id?: string
          position?: number
          priority?: 'low' | 'normal' | 'high'
          status?: 'todo' | 'in_progress' | 'in_review' | 'done'
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tasks_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: Record<never, never>
    Functions: Record<never, never>
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}

export type TaskRow = Database['public']['Tables']['tasks']['Row']
