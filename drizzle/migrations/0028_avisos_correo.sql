-- Avisos por correo de solicitudes nuevas (29-dic-2026, pedido de Mafe).
-- Al entrar una solicitud se guarda un aviso y se llama a la app que envía los
-- correos (repo ferova-ia-companion, /api/public/aviso) con { sitio, id, token }.
-- La app lee el contenido con ese token y escribe a gerencia@. Si algo falla, la
-- solicitud se guarda igual. Para apagarlos: DROP TRIGGER aviso_correo ON la tabla.
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE IF NOT EXISTS public.avisos_correo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  datos jsonb NOT NULL,
  intentos int NOT NULL DEFAULT 0,
  creado_at timestamptz NOT NULL DEFAULT now(),
  enviado_at timestamptz,
  ultimo_error text
);
CREATE INDEX IF NOT EXISTS idx_avisos_correo_creado ON public.avisos_correo (creado_at DESC);
ALTER TABLE public.avisos_correo ENABLE ROW LEVEL SECURITY; -- sin políticas a propósito: solo por funciones
REVOKE ALL ON public.avisos_correo FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.avisos_correo TO service_role;

CREATE OR REPLACE FUNCTION public.aviso_correo_crear(p_datos jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE r record;
BEGIN
  INSERT INTO public.avisos_correo (datos) VALUES (p_datos);
  -- Freno contra envíos en masa: queda guardado, pero no sale correo.
  IF (SELECT count(*) FROM public.avisos_correo WHERE creado_at > now() - interval '1 hour') > 20 THEN
    RETURN;
  END IF;
  -- El nuevo y, de paso, hasta cuatro que no hayan salido.
  FOR r IN
    SELECT a.id, a.token FROM public.avisos_correo a
    WHERE a.enviado_at IS NULL AND a.intentos < 3 AND a.creado_at > now() - interval '3 days'
    ORDER BY a.creado_at DESC LIMIT 5
  LOOP
    PERFORM net.http_post(
      url := 'https://librero-ia.ferova.com.co/api/public/aviso',
      body := jsonb_build_object('sitio', 'koa', 'id', r.id, 'token', r.token),
      timeout_milliseconds := 15000
    );
  END LOOP;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'aviso_correo_crear: %', SQLERRM;
END $$;
REVOKE ALL ON FUNCTION public.aviso_correo_crear(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.aviso_correo_tomar(p_id uuid, p_token text)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.avisos_correo SET intentos = intentos + 1
  WHERE id = p_id AND token = p_token AND enviado_at IS NULL AND intentos < 5
  RETURNING datos;
$$;
REVOKE ALL ON FUNCTION public.aviso_correo_tomar(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.aviso_correo_tomar(uuid, text) TO anon, authenticated, service_role;

-- Al salir el correo se borra la copia de los datos: la solicitud ya vive en su tabla.
CREATE OR REPLACE FUNCTION public.aviso_correo_marcar(p_id uuid, p_token text, p_error text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.avisos_correo
  SET enviado_at = CASE WHEN p_error IS NULL THEN now() END,
      datos = CASE WHEN p_error IS NULL THEN '{}'::jsonb ELSE datos END,
      ultimo_error = left(p_error, 300)
  WHERE id = p_id AND token = p_token AND enviado_at IS NULL AND intentos > 0;
$$;
REVOKE ALL ON FUNCTION public.aviso_correo_marcar(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.aviso_correo_marcar(uuid, text, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.aviso_correo_feedback()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.aviso_correo_crear(
    jsonb_build_object(
      'tipo', CASE NEW.type WHEN 'suggestion' THEN 'Sugerencia' WHEN 'bug' THEN 'Reporte de error' ELSE 'Consulta' END,
      'correo', coalesce(NEW.email, (SELECT u.email FROM auth.users u WHERE u.id = NEW.user_id)),
      'mensaje', NEW.message
    )
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'aviso_correo_feedback: %', SQLERRM;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.aviso_correo_feedback() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS aviso_correo ON public.feedback;
CREATE TRIGGER aviso_correo AFTER INSERT ON public.feedback
  FOR EACH ROW EXECUTE FUNCTION public.aviso_correo_feedback();

CREATE OR REPLACE FUNCTION public.aviso_correo_reader_reports()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.aviso_correo_crear(
    jsonb_build_object('tipo', 'Reporte de un perfil', 'mensaje', NEW.reason)
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'aviso_correo_reader_reports: %', SQLERRM;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.aviso_correo_reader_reports() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS aviso_correo ON public.reader_reports;
CREATE TRIGGER aviso_correo AFTER INSERT ON public.reader_reports
  FOR EACH ROW EXECUTE FUNCTION public.aviso_correo_reader_reports();
