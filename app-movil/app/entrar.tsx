import { useState } from "react";
import { Platform, View } from "react-native";
import { entrarCon } from "@/lib/acceso-externo";
import { APPLE_ACTIVO, SITIO, VERSION_POLITICA } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { mensajeAcceso } from "@/lib/textos";
import { Aviso, Boton, Campo, Koa, Pantalla, T, Tarjeta } from "@/ui/basicos";
import { CasillasPolitica } from "@/ui/politica";

type Modo = "entrar" | "crear" | "recuperar";
export default function Entrar() {
  const [modo, setModo] = useState<Modo>("entrar");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [politica, setPolitica] = useState(false);
  const [contacto, setContacto] = useState(false);
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const ir = (m: Modo) => { setModo(m); setError(""); setAviso(""); };
  const hacer = async (cual: string, fn: () => Promise<unknown>) => {
    setOcupado(cual); setError(""); setAviso("");
    try { await fn(); } catch (e) { setError(mensajeAcceso(e)); } finally { setOcupado(""); }
  };
  const enviar = () => hacer("correo", async () => {
    const email = correo.trim();
    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: clave });
      if (error) throw error;
    } else if (modo === "crear") {
      const { data, error } = await supabase.auth.signUp({ email, password: clave, options: { emailRedirectTo: `${SITIO}/auth/callback`, data: { privacy_version: VERSION_POLITICA, contact_consent: contacto } } });
      if (error) throw error;
      if (!data.session) { ir("entrar"); setAviso("Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve aquí para entrar."); }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${SITIO}/auth/callback` });
      if (error) throw error;
      setAviso("Si hay una cuenta con ese correo, te enviamos un enlace para elegir una contraseña nueva. Revisa también el correo no deseado.");
    }
  });
  const listo = correo.includes("@") && (modo === "recuperar" || (clave.length >= 6 && (modo === "entrar" || politica)));
  const externo = (p: "google" | "apple") => void hacer(p, () => entrarCon(p));
  return (
    <Pantalla>
      <View style={{ alignItems: "center", gap: 10, paddingTop: 12 }}>
        <Koa pose="bienvenida" s={120} />
        <T t="titulo" style={{ textAlign: "center" }}>{modo === "entrar" ? "Lee con Koa" : modo === "crear" ? "Crea tu estantería" : "Recupera tu acceso"}</T>
        <T t="tenue" style={{ textAlign: "center" }}>{modo === "recuperar" ? "Te enviaremos un enlace a tu correo para elegir una contraseña nueva." : "Tu biblioteca, tu ritmo y tu próxima lectura."}</T>
      </View>
      <Tarjeta style={{ gap: 14 }}>
        <Campo etiqueta="Correo" value={correo} onChangeText={setCorreo} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" />
        {modo !== "recuperar" && <Campo etiqueta="Contraseña" value={clave} onChangeText={setClave} secureTextEntry autoCapitalize="none" autoComplete={modo === "crear" ? "new-password" : "current-password"} textContentType={modo === "crear" ? "newPassword" : "password"} ayuda={modo === "crear" ? "Mínimo 6 caracteres." : undefined} onSubmitEditing={() => { if (listo && !ocupado) void enviar(); }} />}
        {modo === "crear" && <CasillasPolitica {...{ politica, contacto, setPolitica, setContacto }} />}
        <Aviso>{error}</Aviso><Aviso tipo="bien">{aviso}</Aviso>
        <Boton ocupado={ocupado === "correo"} disabled={!listo || Boolean(ocupado)} onPress={() => void enviar()}>{modo === "entrar" ? "Entrar" : modo === "crear" ? "Crear cuenta" : "Enviar enlace"}</Boton>
        {modo === "entrar" && <Boton tipo="enlace" onPress={() => ir("recuperar")}>¿Olvidaste tu contraseña?</Boton>}
      </Tarjeta>
      {modo !== "recuperar" && <>
        {APPLE_ACTIVO && Platform.OS === "ios" && <Boton tipo="segundo" icono="logo-apple" ocupado={ocupado === "apple"} disabled={Boolean(ocupado)} onPress={() => externo("apple")}>Continuar con Apple</Boton>}
        <Boton tipo="segundo" icono="logo-google" ocupado={ocupado === "google"} disabled={Boolean(ocupado)} onPress={() => externo("google")}>Continuar con Google</Boton>
      </>}
      <Boton tipo="enlace" onPress={() => ir(modo === "entrar" ? "crear" : "entrar")}>{modo === "entrar" ? "¿No tienes cuenta? Crear una" : modo === "crear" ? "¿Ya tienes cuenta? Entrar" : "Volver a entrar"}</Boton>
    </Pantalla>
  );
}
