import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/restablecer")({
  ssr: false,
  // En la dirección y no en el estado: al cambiar la contraseña la web vuelve a montar la página.
  validateSearch: (s: Record<string, unknown>): { listo?: boolean } => (s.listo ? { listo: true } : {}),
  head: () => ({
    meta: [
      { title: "Elige tu contraseña — Lee con Koa" },
      { name: "description", content: "Elige una contraseña nueva para tu cuenta de Lee con Koa." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { listo } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [email, setEmail] = useState<string | null>();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(
      ({ data }) => { if (live) setEmail(data.session?.user.email ?? null); },
      () => { if (live) setEmail(null); },
    );
    return () => { live = false; };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password !== repeat) { setError("Las dos contraseñas no coinciden."); return; }
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) { await navigate({ search: { listo: true }, replace: true }); return; }
    setBusy(false);
    setError(
      /different from the old/i.test(error.message) ? "Elige una contraseña distinta a la anterior."
        : /weak|at least|pwned|leaked/i.test(error.message) ? "Esa contraseña es fácil de adivinar. Usa una más larga, con letras y números."
          : /session|expired|jwt/i.test(error.message) ? "El enlace venció. Pide uno nuevo desde Entrar."
            : "No pudimos guardar tu contraseña. Inténtalo de nuevo.",
    );
  }

  return (
    <div className="koa-auth min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="koa-brand mx-auto mb-8 w-fit">
          <img src="/koa/icon.webp" width={48} height={48} alt="" />
          <span>Lee con Koa</span>
        </Link>
        <main className="koa-card koa-auth-card p-8">
          {listo ? (
            <>
              <h1 className="text-4xl mb-2">Contraseña guardada</h1>
              <p role="status" className="text-sm text-muted-foreground mb-6">Ya puedes entrar con tu correo y tu contraseña nueva, aquí y en la app del teléfono.</p>
              <Link to="/discover" className="koa-button w-full py-3">Continuar en la web</Link>
            </>
          ) : email === undefined ? (
            <p role="status">Comprobando tu enlace…</p>
          ) : email === null ? (
            <>
              <h1 className="text-4xl mb-2">Pide un enlace nuevo</h1>
              <p className="text-sm text-muted-foreground mb-6">Este enlace venció, ya se usó o se abrió incompleto. En Entrar, toca «¿Olvidaste tu contraseña?».</p>
              <Link to="/auth" className="koa-button w-full py-3">Ir a Entrar</Link>
            </>
          ) : (
            <>
              <h1 className="text-4xl mb-2">Elige tu contraseña</h1>
              <p className="text-sm text-muted-foreground mb-6">Para la cuenta {email}.</p>
              <form className="space-y-3" onSubmit={(e) => void save(e)}>
                <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
                <div>
                  <label htmlFor="new-password" className="font-mono-label block mb-1">Contraseña nueva</label>
                  <input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="koa-field" />
                  <p className="text-xs text-muted-foreground mt-1">Mínimo 8 caracteres.</p>
                </div>
                <div>
                  <label htmlFor="repeat-password" className="font-mono-label block mb-1">Repítela</label>
                  <input id="repeat-password" type="password" autoComplete="new-password" required minLength={8} value={repeat} onChange={(e) => setRepeat(e.target.value)} className="koa-field" />
                </div>
                {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
                <button className="koa-button w-full py-3" disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</button>
              </form>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
