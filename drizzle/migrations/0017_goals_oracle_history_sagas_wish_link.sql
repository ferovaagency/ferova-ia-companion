-- Idempotente y aditiva. Meta de lectura por año, historial del Oráculo, sagas buscadas
-- y enlace de lista de deseos. No toca libros, sesiones ni lecturas terminadas.

-- 1. Meta por año -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reader_goals (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  year integer NOT NULL CHECK (year BETWEEN 2000 AND 2200),
  goal integer NOT NULL CHECK (goal BETWEEN 1 AND 999),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, year)
);
ALTER TABLE public.reader_goals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_goals FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.reader_goals TO authenticated;
GRANT ALL ON public.reader_goals TO service_role;
DROP POLICY IF EXISTS own_goals ON public.reader_goals;
CREATE POLICY own_goals ON public.reader_goals FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
-- La meta que existía hasta hoy era la de 2026.
INSERT INTO public.reader_goals(user_id, year, goal)
SELECT id, 2026, least(greatest(reading_goal, 1), 999) FROM public.profiles
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.set_reading_goal(p_year integer, p_goal integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No autorizado'; END IF;
  IF p_goal IS NULL OR p_goal NOT BETWEEN 1 AND 999 THEN RAISE EXCEPTION 'Elige una meta entre 1 y 999 libros.'; END IF;
  IF p_year IS NULL OR abs(p_year - extract(year FROM now())::integer) > 1 THEN RAISE EXCEPTION 'Revisa el año de la meta.'; END IF;
  INSERT INTO public.reader_goals(user_id, year, goal) VALUES (auth.uid(), p_year, p_goal)
  ON CONFLICT (user_id, year) DO UPDATE SET goal = excluded.goal, updated_at = now();
  -- Las apps instaladas antes de este cambio leen la meta del perfil.
  PERFORM set_config('koa.goal_sync', '1', true);
  UPDATE public.profiles SET reading_goal = p_goal WHERE id = auth.uid();
  PERFORM set_config('koa.goal_sync', '', true);
END $$;
REVOKE ALL ON FUNCTION public.set_reading_goal(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_reading_goal(integer, integer) TO authenticated;

-- Y si una app anterior cambia la meta del perfil, cuenta para el año en curso.
CREATE OR REPLACE FUNCTION public.sync_legacy_reading_goal() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF coalesce(current_setting('koa.goal_sync', true), '') <> '1' THEN
    INSERT INTO public.reader_goals(user_id, year, goal)
    VALUES (NEW.id, extract(year FROM now() AT TIME ZONE 'America/Bogota')::integer, least(greatest(NEW.reading_goal, 1), 999))
    ON CONFLICT (user_id, year) DO UPDATE SET goal = excluded.goal, updated_at = now();
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sync_legacy_reading_goal() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS profiles_sync_reading_goal ON public.profiles;
CREATE TRIGGER profiles_sync_reading_goal AFTER UPDATE OF reading_goal ON public.profiles
  FOR EACH ROW WHEN (OLD.reading_goal IS DISTINCT FROM NEW.reading_goal) EXECUTE FUNCTION public.sync_legacy_reading_goal();

-- 2. Qué propuso el Oráculo --------------------------------------------------------
-- Solo títulos: lo que la persona escribe sobre cómo se siente nunca se guarda.
CREATE TABLE IF NOT EXISTS public.reader_oracle_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 1 AND 3 AND length(options::text) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reader_oracle_suggestions_owner ON public.reader_oracle_suggestions(user_id, created_at DESC);
ALTER TABLE public.reader_oracle_suggestions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_oracle_suggestions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.reader_oracle_suggestions TO authenticated;
GRANT ALL ON public.reader_oracle_suggestions TO service_role;
DROP POLICY IF EXISTS own_oracle_suggestions ON public.reader_oracle_suggestions;
CREATE POLICY own_oracle_suggestions ON public.reader_oracle_suggestions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 3. Sagas que la persona buscó ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reader_sagas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 160),
  author text NOT NULL DEFAULT '' CHECK (length(author) <= 200),
  books jsonb NOT NULL CHECK (jsonb_typeof(books) = 'array' AND jsonb_array_length(books) BETWEEN 1 AND 40 AND length(books::text) <= 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS reader_sagas_identity ON public.reader_sagas(user_id, lower(btrim(name)));
ALTER TABLE public.reader_sagas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_sagas FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reader_sagas TO authenticated;
GRANT ALL ON public.reader_sagas TO service_role;
DROP POLICY IF EXISTS own_sagas ON public.reader_sagas;
CREATE POLICY own_sagas ON public.reader_sagas FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 4. Enlace de lista de deseos -----------------------------------------------------
-- Apagado hasta que la persona lo crea. Quien tenga el enlace ve solo lo que ella eligió:
-- el nombre escrito aquí, su mensaje y título/autor/portada de sus deseos.
CREATE TABLE IF NOT EXISTS public.reader_wish_links (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE CHECK (token ~ '^[0-9a-f]{32}$'),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  message text NOT NULL DEFAULT '' CHECK (length(message) <= 400),
  show_reading boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.reader_wish_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_wish_links FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.reader_wish_links TO authenticated;
GRANT ALL ON public.reader_wish_links TO service_role;
DROP POLICY IF EXISTS own_wish_link ON public.reader_wish_links;
CREATE POLICY own_wish_link ON public.reader_wish_links FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.reader_wish_link_save(p_name text, p_message text, p_show_reading boolean, p_rotate boolean DEFAULT false) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t text := replace(gen_random_uuid()::text, '-', ''); BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No autorizado'; END IF;
  INSERT INTO public.reader_wish_links(user_id, token, name, message, show_reading)
  VALUES (auth.uid(), t, btrim(p_name), btrim(coalesce(p_message, '')), coalesce(p_show_reading, false))
  ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, message = excluded.message, show_reading = excluded.show_reading,
    token = CASE WHEN p_rotate THEN excluded.token ELSE public.reader_wish_links.token END
  RETURNING token INTO t;
  RETURN t;
END $$;
CREATE OR REPLACE FUNCTION public.reader_wish_link_off() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ DELETE FROM public.reader_wish_links WHERE user_id = auth.uid() $$;

CREATE OR REPLACE FUNCTION public.reader_wish_link_public(p_token text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT jsonb_build_object(
    'name', l.name, 'message', l.message,
    'reading', CASE WHEN l.show_reading THEN jsonb_build_object(
      'year', extract(year FROM now())::integer,
      'finished', (SELECT count(*) FROM public.completed_readings c JOIN public.books b ON b.id = c.book_id
                    WHERE b.user_id = l.user_id AND extract(year FROM c.finished_at) = extract(year FROM now())),
      'current', coalesce((SELECT jsonb_agg(jsonb_build_object('title', b.title, 'author', b.author) ORDER BY b.title)
                    FROM public.books b WHERE b.user_id = l.user_id AND b.status = 'READING'), '[]'::jsonb)) END,
    'wishes', coalesce((SELECT jsonb_agg(jsonb_build_object('title', w.title, 'author', w.author, 'cover_url', w.cover_url) ORDER BY w.created_at DESC)
                    FROM (SELECT * FROM public.reader_wishes x WHERE x.user_id = l.user_id ORDER BY x.created_at DESC LIMIT 300) w), '[]'::jsonb))
  FROM public.reader_wish_links l WHERE l.token = p_token
$$;
REVOKE ALL ON FUNCTION public.reader_wish_link_save(text, text, boolean, boolean), public.reader_wish_link_off(), public.reader_wish_link_public(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reader_wish_link_save(text, text, boolean, boolean), public.reader_wish_link_off() TO authenticated;
GRANT EXECUTE ON FUNCTION public.reader_wish_link_public(text) TO anon, authenticated;

-- 5. Límite propio para completar datos de libros: no gasta las consultas del Oráculo.
ALTER TABLE public.reader_ai_usage
  ADD COLUMN IF NOT EXISTS enrich_start timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS enrich_requests integer NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION public.claim_koa_enrich() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer; BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'No autorizado'; END IF;
  INSERT INTO public.reader_ai_usage AS u (user_id, enrich_requests) VALUES (auth.uid(), 1)
  ON CONFLICT (user_id) DO UPDATE SET
    enrich_requests = CASE WHEN u.enrich_start < now() - interval '1 hour' THEN 1 ELSE u.enrich_requests + 1 END,
    enrich_start = CASE WHEN u.enrich_start < now() - interval '1 hour' THEN now() ELSE u.enrich_start END
  RETURNING enrich_requests INTO n;
  RETURN n <= 60;
END $$;
REVOKE ALL ON FUNCTION public.claim_koa_enrich() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_koa_enrich() TO authenticated;
