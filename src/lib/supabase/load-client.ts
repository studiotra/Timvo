/** Loads the browser Supabase client on demand so it stays out of the first-load bundle of public auth pages. */
export async function loadBrowserClient() {
  const { createClient } = await import("./client");
  return createClient();
}
