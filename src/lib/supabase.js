import { createClient } from "@supabase/supabase-js";

const clean = (v) => String(v ?? "").trim();
let url = clean(import.meta.env.VITE_SUPABASE_URL);
const key = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);
if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;

export const configured = Boolean(url && key && !url.includes("VOTRE"));
export let configError = "";
export let sb = null;
if (configured) {
  try { sb = createClient(url, key); }
  catch (e) { configError = e.message || String(e); }
}
