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
      users: {
        Row: {
          id: string
          auth_id: string
          email: string
          name: string | null
          avatar: string | null
          stripe_customer_id: string | null
          subscription_id: string | null
          subscription_plan: string
          subscription_status: string
          message_quota: number
          used_messages: number
          quota_reset_date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          auth_id: string
          email: string
          name?: string | null
          avatar?: string | null
          stripe_customer_id?: string | null
          subscription_id?: string | null
          subscription_plan?: string
          subscription_status?: string
          message_quota?: number
          used_messages?: number
          quota_reset_date?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          auth_id?: string
          email?: string
          name?: string | null
          avatar?: string | null
          stripe_customer_id?: string | null
          subscription_id?: string | null
          subscription_plan?: string
          subscription_status?: string
          message_quota?: number
          used_messages?: number
          quota_reset_date?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      chats: {
        Row: {
          id: string
          title: string
          user_id: string
          n8n_workflow_id: string | null
          agent_config: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title?: string
          user_id: string
          n8n_workflow_id?: string | null
          agent_config?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          user_id?: string
          n8n_workflow_id?: string | null
          agent_config?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      messages: {
        Row: {
          id: string
          content: string
          role: "user" | "assistant" | "system"
          chat_id: string
          user_id: string
          n8n_execution_id: string | null
          metadata: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          content: string
          role: "user" | "assistant" | "system"
          chat_id: string
          user_id: string
          n8n_execution_id?: string | null
          metadata?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          content?: string
          role?: "user" | "assistant" | "system"
          chat_id?: string
          user_id?: string
          n8n_execution_id?: string | null
          metadata?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      subscription_plans: {
        Row: {
          id: string
          name: string
          stripe_id: string
          price: number
          message_quota: number
          features: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          stripe_id: string
          price: number
          message_quota: number
          features: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          stripe_id?: string
          price?: number
          message_quota?: number
          features?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      usage_logs: {
        Row: {
          id: string
          user_id: string
          chat_id: string | null
          action: string
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          chat_id?: string | null
          action: string
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          chat_id?: string | null
          action?: string
          metadata?: Json | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      message_role: "user" | "assistant" | "system"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}