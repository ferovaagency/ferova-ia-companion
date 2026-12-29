import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Mail, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { appUrl, isNativeApp } from "@/lib/platform";
import { PRIVACY_VERSION } from "@/lib/legal";
import { ConsentFields } from "@/components/koa/ConsentGate";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Lee con Koa" },
      { name: "description", content: "Inicia sesión o crea tu cuenta en Lee con Koa para acceder a tu estantería personal con IA." },
      { property: "og:title", content: "Entrar a Lee con Koa" },
      { property: "og:description", content: "Accede a tu santuario lector: organiza tu TBR y consulta al Oráculo." },
      { property: "og:url", content: "https://librero-ia.ferova.com.co/auth" },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "canonical", href: "https://librero-ia.ferova.com.co/auth" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "recover">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [privacy, setPrivacy] = useState(false);
  const [contact, setContact] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/discover" });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: "/discover" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === "recover") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: appUrl("/auth/callback") });
        if (error) throw new Error(/rate|seconds/i.test(error.message) ? "Ya te enviamos un correo hace poco. Espera un minuto e inténtalo de nuevo." : "No pudimos enviar el correo. Inténtalo de nuevo.");
        // El mismo aviso exista o no la cuenta: no se revela quién está registrado.
        setNotice("Si hay una cuenta con ese correo, te enviamos un enlace para elegir una contraseña nueva. Revisa también el correo no deseado.");
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (/invalid login/i.test(error.message)) throw new Error("Correo o contraseña incorrectos.");
          if (/not confirmed/i.test(error.message)) throw new Error("Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.");
          throw error;
        }
        navigate({ to: "/discover" });
      } else {
        if (!privacy) throw new Error("Para crear tu cuenta acepta la Política de tratamiento de datos.");
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: appUrl("/auth/callback"),
            // El alta guarda la aceptación con la hora del servidor (migración 0020).
            data: { privacy_version: PRIVACY_VERSION, contact_consent: contact },
          },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/discover" });
        else { setError(null); setNotice("Cuenta creada. Revisa tu correo y confirma tu cuenta para entrar."); }
      }
    } catch (err: any) {
      setError(err?.message || "Algo salió mal");
    } finally {
      setLoading(false);
    }
  };

  // Google bloquea su inicio de sesión dentro de vistas web embebidas (app de tienda):
  // ahí solo se ofrece correo y contraseña hasta tener el inicio nativo.
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNativeApp()), []);

  const switchMode = (next: typeof mode) => { setMode(next); setError(null); setNotice(null); };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth/callback" });
      if (result.error) throw new Error(result.error.message);
      if (result.redirected) return;
      navigate({ to: "/discover" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos conectar con Google. Inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="koa-auth min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="koa-brand mx-auto mb-8 w-fit">
          <img src="/koa/icon.webp" width={48} height={48} alt=""/>
          <span>Lee con Koa</span>
        </Link>

        <div className="koa-card koa-auth-card p-8">
          <h1 className="text-4xl mb-2">
            {mode === "signin" ? "Bienvenido de vuelta" : mode === "signup" ? "Crea tu estantería" : "Recupera tu acceso"}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {mode === "signin" ? "Continúa con tu lectura." : mode === "signup" ? "Tu santuario personal te espera." : "Te enviaremos un enlace a tu correo para elegir una contraseña nueva."}
          </p>

          {!native && mode !== "recover" && <>
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 koa-button py-3 mb-4 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
            Continuar con Google
          </button>
          <p className="text-xs text-muted-foreground text-center -mt-2 mb-2">Si es tu primera vez, al entrar te pediremos aceptar la <Link to="/privacidad" className="underline">política de datos</Link>.</p>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center"><span className="koa-auth-or px-3 font-mono-label">o</span></div>
          </div>
          </>}

          <form onSubmit={handleEmail} className="space-y-3">
            <div>
              <label htmlFor="auth-email" className="font-mono-label block mb-1">Correo</label>
              <input id="auth-email" name="email" spellCheck={false} autoCapitalize="none" autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="koa-field" />
            </div>
            {mode !== "recover" && <div>
              <label htmlFor="auth-password" className="font-mono-label block mb-1">Contraseña</label>
              <input id="auth-password" autoComplete={mode === "signin" ? "current-password" : "new-password"} type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="koa-field" />
            </div>}
            {mode === "signup" && <ConsentFields privacy={privacy} contact={contact} onPrivacy={setPrivacy} onContact={setContact} />}
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            {notice && <p role="status" className="text-xs text-primary">{notice}</p>}
            <button type="submit" disabled={loading} className="koa-secondary w-full py-3">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              {mode === "signin" ? "Entrar" : mode === "signup" ? "Crear cuenta" : "Enviar enlace"}
            </button>
          </form>

          {mode === "signin" && <button type="button" onClick={() => switchMode("recover")} className="mt-5 text-xs text-muted-foreground hover:text-foreground transition-colors block mx-auto underline">¿Olvidaste tu contraseña?</button>}

          <button type="button" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")} className="mt-5 text-xs text-muted-foreground hover:text-foreground transition-colors block mx-auto">
            {mode === "signin" ? "¿No tienes cuenta? Crear una" : mode === "signup" ? "¿Ya tienes cuenta? Iniciar sesión" : "Volver a iniciar sesión"}
          </button>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.95S8.78 6.5 12 6.5c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.72 3.97 14.55 3 12 3 6.98 3 2.95 7.03 2.95 12s4.03 9 9.05 9c5.22 0 8.68-3.67 8.68-8.84 0-.6-.07-1.05-.16-1.46z"/></svg>
  );
}