-- Idempotente. Resena publica anonima: casilla APAGADA por defecto en el libro del lector.
-- Se publica solo estrellas + texto + emociones, sin nombre, @, usuario ni libro privado.
-- Moderacion con el sistema de reportes existente (reader_reports): ni Ferova ni la editorial
-- escriben ni borran resenas; solo se oculta de la vista publica (el texto sigue siendo de su autora).
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS review_public boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS public_review_id uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS review_spoiler boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS books_public_review_id_key ON public.books(public_review_id);
ALTER TABLE public.books DROP CONSTRAINT IF EXISTS books_review_public_needs_text;
ALTER TABLE public.books ADD CONSTRAINT books_review_public_needs_text
  CHECK (NOT review_public OR length(trim(coalesce(user_review,''))) > 0);
-- Un solo reporte por persona y resena (los reportes de perfil no se afectan: el indice evita duplicados exactos).
CREATE UNIQUE INDEX IF NOT EXISTS reader_reports_one_per_user_target ON public.reader_reports(user_id, target_id);

CREATE SCHEMA IF NOT EXISTS koa_private;
-- Oculta: 3 o mas personas distintas reportaron (sin contar reportes descartados) o un reporte quedo "done".
CREATE OR REPLACE FUNCTION koa_private.review_hidden(r uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT COALESCE((SELECT count(DISTINCT user_id) FILTER (WHERE status<>'wontfix') >= 3 OR bool_or(status='done')
                   FROM public.reader_reports WHERE target_id=r), false)
$$;
REVOKE ALL ON FUNCTION koa_private.review_hidden(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reader_public_reviews(p_title text, p_author text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT COALESCE(jsonb_agg(x ORDER BY x->>'sort' DESC), '[]'::jsonb) FROM (
    SELECT jsonb_build_object('id', b.public_review_id, 'stars', b.user_rating, 'review', b.user_review,
             'tags', COALESCE(f.tags,'{}'::text[]), 'spoiler', b.review_spoiler, 'sort', md5(b.public_review_id::text)) x
    FROM public.books b LEFT JOIN public.reader_feelings f ON f.book_id=b.id
    WHERE b.review_public AND lower(trim(b.title))=lower(trim(p_title)) AND lower(trim(b.author))=lower(trim(p_author))
      AND NOT koa_private.review_hidden(b.public_review_id)
    LIMIT 50) s
$$;
REVOKE ALL ON FUNCTION public.reader_public_reviews(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reader_public_reviews(text,text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.reader_review_report(p_id uuid, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Inicia sesión para reportar.'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.books WHERE public_review_id=p_id AND review_public AND user_id<>auth.uid()) THEN
    RAISE EXCEPTION 'Reseña no disponible.'; END IF;
  INSERT INTO public.reader_reports(user_id, target_id, reason) VALUES(auth.uid(), p_id, p_reason)
    ON CONFLICT (user_id, target_id) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.reader_review_report(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reader_review_report(uuid,text) TO authenticated;
