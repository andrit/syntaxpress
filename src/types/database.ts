// ──────────────────────────────────────────────
// Database Types — Supabase Schema
// ──────────────────────────────────────────────
// Aligned with design/bounded-contexts.md and migration 004.
// Regenerate with:
//   npx supabase gen types typescript --project-id YOUR_PROJECT > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type DesignStatus = 'intake' | 'assets' | 'copy' | 'stage' | 'complete' | 'discarded';
export type WizardStep   = 'intake' | 'assets' | 'copy' | 'stage' | 'verify';
export type AssetStatus  = 'none' | 'processing' | 'processed' | 'error';
export type Platform     = 'printful' | 'printify' | 'redbubble' | 'teepublic' | 'society6' | 'zazzle';
export type RunStatus    = 'draft' | 'in_progress' | 'complete';
export type AdminRole    = 'owner' | 'editor' | 'viewer';
export type ExportType   = 'zip' | 'png';

// ──────────────────────────────────────────────
// JSONB value object shapes
// ──────────────────────────────────────────────

export type SourceFile = {
  storagePath:    string;
  format:         'tiff' | 'png' | 'jpg';
  originalWidth:  number;
  originalHeight: number;
  fileSizeBytes:  number;
  uploadedAt:     string;
};

export type QualityFlags = {
  dimensionWarning: boolean;
  platformsBelow:   Platform[];
  warningMessage?:  string;
};

export type ProcessedAssets = {
  status:       AssetStatus;
  paths?:       Partial<Record<Platform, { mainPng: string; detailPng?: string }>>;
  processedAt?: string;
  errorMessage?: string;
};

export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: {
          id:         string;
          email:      string;
          role:       AdminRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id:          string;
          email:       string;
          role?:       AdminRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?:      string;
          role?:       AdminRole;
          updated_at?: string;
        };
      };

      runs: {
        Row: {
          id:         string;
          name:       string;
          notes:      string | null;
          status:     RunStatus;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?:         string;
          name:        string;
          notes?:      string | null;
          status?:     RunStatus;
          created_by:  string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?:       string;
          notes?:      string | null;
          status?:     RunStatus;
          updated_at?: string;
        };
      };

      designs: {
        Row: {
          id:                 string;
          run_id:             string;
          title:              string;
          niche:              string;
          description:        string;
          tags:               string[];
          status:             DesignStatus;
          wizard_step:        WizardStep;
          source_file:        Json | null;
          asset_status:       AssetStatus;
          quality_flags:      Json;
          processed_assets:   Json;
          shopify_product_id: string | null;
          created_by:         string;
          created_at:         string;
          updated_at:         string;
        };
        Insert: {
          id?:                 string;
          run_id:              string;
          title:               string;
          niche?:              string;
          description?:        string;
          tags?:               string[];
          status?:             DesignStatus;
          wizard_step?:        WizardStep;
          source_file?:        Json | null;
          asset_status?:       AssetStatus;
          quality_flags?:      Json;
          processed_assets?:   Json;
          shopify_product_id?: string | null;
          created_by:          string;
          created_at?:         string;
          updated_at?:         string;
        };
        Update: {
          title?:              string;
          niche?:              string;
          description?:        string;
          tags?:               string[];
          status?:             DesignStatus;
          wizard_step?:        WizardStep;
          source_file?:        Json | null;
          asset_status?:       AssetStatus;
          quality_flags?:      Json;
          processed_assets?:   Json;
          shopify_product_id?: string | null;
          updated_at?:         string;
        };
      };

      run_designs: {
        Row: {
          run_id:    string;
          design_id: string;
          added_at:  string;
        };
        Insert: {
          run_id:    string;
          design_id: string;
          added_at?: string;
        };
        Update: {
          added_at?: string;
        };
      };

      platform_copies: {
        Row: {
          id:                        string;
          design_id:                 string;
          platform:                  Platform;
          listing_title:             string;
          listing_description:       string;
          tags:                      string[];
          has_unfilled_placeholders: boolean;
          saved_at:                  string;
        };
        Insert: {
          id?:                        string;
          design_id:                  string;
          platform:                   Platform;
          listing_title?:             string;
          listing_description?:       string;
          tags?:                      string[];
          has_unfilled_placeholders?: boolean;
          saved_at?:                  string;
        };
        Update: {
          listing_title?:             string;
          listing_description?:       string;
          tags?:                      string[];
          has_unfilled_placeholders?: boolean;
          saved_at?:                  string;
        };
      };

      platform_exports: {
        Row: {
          id:             string;
          design_id:      string;
          platform:       Platform;
          storage_path:   string;
          export_type:    ExportType;
          generated_at:   string;
          download_count: number;
        };
        Insert: {
          id?:             string;
          design_id:       string;
          platform:        Platform;
          storage_path:    string;
          export_type?:    ExportType;
          generated_at?:   string;
          download_count?: number;
        };
        Update: {
          storage_path?:   string;
          export_type?:    ExportType;
          download_count?: number;
        };
      };

      printful_variant_maps: {
        Row: {
          id:                  string;
          product_type:        string;
          size:                string;
          color:               string;
          printful_variant_id: string;
          shopify_variant_id:  string | null;
          created_at:          string;
        };
        Insert: {
          id?:                  string;
          product_type:         string;
          size:                 string;
          color:                string;
          printful_variant_id:  string;
          shopify_variant_id?:  string | null;
          created_at?:          string;
        };
        Update: {
          printful_variant_id?: string;
          shopify_variant_id?:  string | null;
        };
      };

      copy_templates: {
        Row: {
          id:                   string;
          name:                 string;
          niche:                string | null;
          platform:             Platform | null;
          title_template:       string;
          description_template: string;
          tags_template:        string;
          created_by:           string;
          created_at:           string;
          updated_at:           string;
        };
        Insert: {
          id?:                   string;
          name:                  string;
          niche?:                string | null;
          platform?:             Platform | null;
          title_template?:       string;
          description_template?: string;
          tags_template?:        string;
          created_by:            string;
          created_at?:           string;
          updated_at?:           string;
        };
        Update: {
          name?:                 string;
          niche?:                string | null;
          platform?:             Platform | null;
          title_template?:       string;
          description_template?: string;
          tags_template?:        string;
          updated_at?:           string;
        };
      };

      export_specs: {
        Row: {
          id:           string;
          platform:     Platform;
          product_type: string;
          width:        number;
          height:       number;
          format:       string;
          label:        string;
          is_active:    boolean;
          created_at:   string;
        };
        Insert: {
          id?:           string;
          platform:      Platform;
          product_type:  string;
          width:         number;
          height:        number;
          format?:       string;
          label:         string;
          is_active?:    boolean;
          created_at?:   string;
        };
        Update: {
          width?:     number;
          height?:    number;
          format?:    string;
          label?:     string;
          is_active?: boolean;
        };
      };
    };
    Views: {};
    Functions: {};
    Enums: {
      admin_role:    AdminRole;
      design_status: DesignStatus;
      platform:      Platform;
      run_status:    RunStatus;
    };
  };
}

// ──────────────────────────────────────────────
// Convenience type aliases
// ──────────────────────────────────────────────

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type InsertDto<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type UpdateDto<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
