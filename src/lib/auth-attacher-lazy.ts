import { createMiddleware } from "@tanstack/react-start";

// Igual que integrations/supabase/auth-attacher (archivo generado), pero el cliente de
// Supabase se importa al hacer la primera llamada a una función de servidor, no al
// arrancar: así no entra en el JS de la primera pintura de la portada.
export const attachSupabaseAuthLazy = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
