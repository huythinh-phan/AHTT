
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "created_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"announcements": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"pinned": boolean,"tournament_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"pinned"?: boolean,"tournament_id"?: string | null
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"pinned"?: boolean,"tournament_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity": string,"entity_id": string | null,"id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity": string,"entity_id"?: string | null,"id"?: string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity"?: string,"entity_id"?: string | null,"id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"comments": {
                  Row: {
                    "body": string,"client_hash": string,"created_at": string,"hidden": boolean,"id": string,"match_id": string | null,"nickname": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"client_hash": string,"created_at"?: string,"hidden"?: boolean,"id"?: string,"match_id"?: string | null,"nickname": string,"tournament_id": string
                  }
                  Update: {
                    "body"?: string,"client_hash"?: string,"created_at"?: string,"hidden"?: boolean,"id"?: string,"match_id"?: string | null,"nickname"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"draw_logs": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"input": NonNullable<Json>,"kind": string,"mode": string | null,"output": NonNullable<Json>,"seed": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"input": NonNullable<Json>,"kind": string,"mode"?: string | null,"output": NonNullable<Json>,"seed": string,"tournament_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"input"?: NonNullable<Json>,"kind"?: string,"mode"?: string | null,"output"?: NonNullable<Json>,"seed"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "draw_logs_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"group_members": {
                  Row: {
                    "draw_order": number,"group_id": string,"registration_id": string,"tiebreak_order": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "draw_order": number,"group_id": string,"registration_id": string,"tiebreak_order"?: number | null
                  }
                  Update: {
                    "draw_order"?: number,"group_id"?: string,"registration_id"?: string,"tiebreak_order"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_members_registration_id_fkey"
      columns: ["registration_id"]
isOneToOne: false
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "id": string,"name": string,"position": number,"table_no": number | null,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"position": number,"table_no"?: number | null,"tournament_id": string
                  }
                  Update: {
                    "id"?: string,"name"?: string,"position"?: number,"table_no"?: number | null,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "groups_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "best_of": number,"completed_at": string | null,"created_at": string,"group_id": string | null,"handicap": Json | null,"id": string,"note": string | null,"p1_registration_id": string | null,"p1_source": string | null,"p2_registration_id": string | null,"p2_source": string | null,"play_order": number,"result_type": Database["public"]['Enums']["result_type"],"slot": string | null,"stage": Database["public"]['Enums']["match_stage"],"status": Database["public"]['Enums']["match_status"],"table_no": number | null,"tournament_id": string,"winner_registration_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "best_of": number,"completed_at"?: string | null,"created_at"?: string,"group_id"?: string | null,"handicap"?: Json | null,"id"?: string,"note"?: string | null,"p1_registration_id"?: string | null,"p1_source"?: string | null,"p2_registration_id"?: string | null,"p2_source"?: string | null,"play_order"?: number,"result_type"?: Database["public"]['Enums']["result_type"],"slot"?: string | null,"stage": Database["public"]['Enums']["match_stage"],"status"?: Database["public"]['Enums']["match_status"],"table_no"?: number | null,"tournament_id": string,"winner_registration_id"?: string | null
                  }
                  Update: {
                    "best_of"?: number,"completed_at"?: string | null,"created_at"?: string,"group_id"?: string | null,"handicap"?: Json | null,"id"?: string,"note"?: string | null,"p1_registration_id"?: string | null,"p1_source"?: string | null,"p2_registration_id"?: string | null,"p2_source"?: string | null,"play_order"?: number,"result_type"?: Database["public"]['Enums']["result_type"],"slot"?: string | null,"stage"?: Database["public"]['Enums']["match_stage"],"status"?: Database["public"]['Enums']["match_status"],"table_no"?: number | null,"tournament_id"?: string,"winner_registration_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_p1_registration_id_fkey"
      columns: ["p1_registration_id"]
isOneToOne: false
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_p2_registration_id_fkey"
      columns: ["p2_registration_id"]
isOneToOne: false
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_winner_registration_id_fkey"
      columns: ["winner_registration_id"]
isOneToOne: false
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    }
                  ]
                },"media_items": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"sort_order": number,"title": string | null,"tournament_id": string | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"sort_order"?: number,"title"?: string | null,"tournament_id"?: string | null,"url": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"sort_order"?: number,"title"?: string | null,"tournament_id"?: string | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_items_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"placements": {
                  Row: {
                    "label": string,"place": number,"registration_id": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "label": string,"place": number,"registration_id": string,"tournament_id": string
                  }
                  Update: {
                    "label"?: string,"place"?: number,"registration_id"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "placements_registration_id_fkey"
      columns: ["registration_id"]
isOneToOne: false
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "placements_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"player_rank_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"id": string,"note": string | null,"player_id": string,"rank": Database["public"]['Enums']["rank_level"]
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"player_id": string,"rank": Database["public"]['Enums']["rank_level"]
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"player_id"?: string,"rank"?: Database["public"]['Enums']["rank_level"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_rank_history_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                },"players": {
                  Row: {
                    "created_at": string,"display_name": string,"elo": number,"full_name": string,"id": string,"nickname": string | null,"rank": Database["public"]['Enums']["rank_level"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"elo"?: number,"full_name": string,"id"?: string,"nickname"?: string | null,"rank"?: Database["public"]['Enums']["rank_level"] | null
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"elo"?: number,"full_name"?: string,"id"?: string,"nickname"?: string | null,"rank"?: Database["public"]['Enums']["rank_level"] | null
                  }
                  Relationships: [
                    
                  ]
                },"predictions": {
                  Row: {
                    "client_hash": string,"created_at": string,"id": string,"match_id": string | null,"nickname": string,"predicted_registration_id": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_hash": string,"created_at"?: string,"id"?: string,"match_id"?: string | null,"nickname": string,"predicted_registration_id": string,"tournament_id": string
                  }
                  Update: {
                    "client_hash"?: string,"created_at"?: string,"id"?: string,"match_id"?: string | null,"nickname"?: string,"predicted_registration_id"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "predictions_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "predictions_predicted_registration_id_fkey"
      columns: ["predicted_registration_id"]
isOneToOne: false
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "predictions_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"rating_events": {
                  Row: {
                    "created_at": string,"delta": number,"id": string,"player_id": string,"rating_after": number,"reason": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"delta": number,"id"?: string,"player_id": string,"rating_after": number,"reason": string,"tournament_id": string
                  }
                  Update: {
                    "created_at"?: string,"delta"?: number,"id"?: string,"player_id"?: string,"rating_after"?: number,"reason"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rating_events_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rating_events_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"registration_private": {
                  Row: {
                    "cluster": string | null,"phone": string | null,"purge_after": string | null,"registration_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cluster"?: string | null,"phone"?: string | null,"purge_after"?: string | null,"registration_id": string
                  }
                  Update: {
                    "cluster"?: string | null,"phone"?: string | null,"purge_after"?: string | null,"registration_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "registration_private_registration_id_fkey"
      columns: ["registration_id"]
isOneToOne: true
      referencedRelation: "registrations"
      referencedColumns: ["id"]
    }
                  ]
                },"registrations": {
                  Row: {
                    "created_at": string,"fee_paid": boolean,"id": string,"player_id": string,"rank_at_entry": Database["public"]['Enums']["rank_level"] | null,"status": Database["public"]['Enums']["registration_status"],"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"fee_paid"?: boolean,"id"?: string,"player_id": string,"rank_at_entry"?: Database["public"]['Enums']["rank_level"] | null,"status"?: Database["public"]['Enums']["registration_status"],"tournament_id": string
                  }
                  Update: {
                    "created_at"?: string,"fee_paid"?: boolean,"id"?: string,"player_id"?: string,"rank_at_entry"?: Database["public"]['Enums']["rank_level"] | null,"status"?: Database["public"]['Enums']["registration_status"],"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "registrations_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "registrations_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"set_scores": {
                  Row: {
                    "match_id": string,"p1_points": number,"p2_points": number,"set_no": number
                  }
                  ComputedFields: never
                  Insert: {
                    "match_id": string,"p1_points": number,"p2_points": number,"set_no": number
                  }
                  Update: {
                    "match_id"?: string,"p1_points"?: number,"p2_points"?: number,"set_no"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "set_scores_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"tournaments": {
                  Row: {
                    "completed_at": string | null,"config": NonNullable<Json>,"created_at": string,"description": string | null,"edition": number | null,"id": string,"name": string,"registration_fee": number,"results_public": boolean,"revision": number,"slug": string,"starts_at": string,"status": Database["public"]['Enums']["tournament_status"],"venue": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"config": NonNullable<Json>,"created_at"?: string,"description"?: string | null,"edition"?: number | null,"id"?: string,"name": string,"registration_fee"?: number,"results_public"?: boolean,"revision"?: number,"slug": string,"starts_at": string,"status"?: Database["public"]['Enums']["tournament_status"],"venue"?: string | null
                  }
                  Update: {
                    "completed_at"?: string | null,"config"?: NonNullable<Json>,"created_at"?: string,"description"?: string | null,"edition"?: number | null,"id"?: string,"name"?: string,"registration_fee"?: number,"results_public"?: boolean,"revision"?: number,"slug"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["tournament_status"],"venue"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "apply_tournament_changes":
{ Args: { "p_actor": string,"p_expected_revision": number,"p_log": Json,"p_ops": Json,"p_tournament_id": string }; Returns: undefined
                           },
"create_tournament":
{ Args: { "p_actor": string,"p_data": Json }; Returns: string
                           },
"delete_tournament":
{ Args: { "p_actor": string,"p_id": string }; Returns: undefined
                           },
"purge_expired_contacts":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"update_tournament":
{ Args: { "p_action": string,"p_actor": string,"p_expected_status": Database["public"]['Enums']["tournament_status"],"p_id": string,"p_patch": Json,"p_reason"?: string }; Returns: undefined
                           }
          }
          Enums: {
            "match_stage": "group"|"tiebreak"|"quarterfinal"|"semifinal"|"third_place"|"final","match_status": "pending"|"completed","rank_level": "A"|"B"|"C","registration_status": "registered"|"confirmed"|"withdrawn","result_type": "normal"|"forfeit","tournament_status": "draft"|"registration"|"locked"|"drawn"|"ongoing"|"completed"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "match_stage": ["group", "tiebreak", "quarterfinal", "semifinal", "third_place", "final"],"match_status": ["pending", "completed"],"rank_level": ["A", "B", "C"],"registration_status": ["registered", "confirmed", "withdrawn"],"result_type": ["normal", "forfeit"],"tournament_status": ["draft", "registration", "locked", "drawn", "ongoing", "completed"]
          }
        }
} as const
