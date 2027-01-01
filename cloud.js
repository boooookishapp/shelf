import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

export const cloudOn = !!(SUPABASE_URL && SUPABASE_KEY);
let client;
/** The Supabase client, loaded only when the app is connected to a database. */
export const getClient = () => (client ??= import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm")
  .then((m) => m.createClient(SUPABASE_URL, SUPABASE_KEY))
  .catch((e) => { client = null; throw e; }));
