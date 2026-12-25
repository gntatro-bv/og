/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Set for the private test copy, which can hold only a few hundred files. */
  readonly VITE_TEST_COPY?: string;
}
