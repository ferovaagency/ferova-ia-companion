-- Avance anónimo del club y opiniones atadas a la página (31-dic-2026, COLA-158 / tarea #152).
-- Posición del lector = (capítulo, permil dentro del capítulo 0-1000), independiente de la edición.
-- Se calcula en el servidor con chapter_ends y books.current_page del propio lector.

-- 1) Utilidades internas (no se exponen a authenticated).
CREATE FUNCTION koa_private.reader_chapter_pos(p_ends integer[], p_page integer) RETURNS TABLE(chapter integer, permille integer)
LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $$
DECLARE n integer; s integer; e integer;
BEGIN
  IF p_page IS NULL OR p_page <= 0 THEN RETURN QUERY SELECT 1, 0; RETURN; END IF;
  FOR n IN 1..cardinality(p_ends) LOOP
    e := p_ends[n]; s := coalesce(p_ends[n-1], 0);
    IF p_page <= e THEN
      RETURN QUERY SELECT n, least(1000, greatest(0, (p_page - s) * 1000 / greatest(e - s, 1)));
      RETURN;
    END IF;
  END LOOP;
  RETURN QUERY SELECT cardinality(p_ends), 1000;
END$$;

CREATE FUNCTION koa_private.reader_joint_position(p_reading uuid, p_user uuid) RETURNS TABLE(chapter integer, permille integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.reader_joint_readings; p public.reader_joint_participants; b public.books; x numeric; whole integer;
BEGIN
  SELECT * INTO r FROM public.reader_joint_readings WHERE id = p_reading;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT * INTO p FROM public.reader_joint_participants WHERE reading_id = p_reading AND user_id = p_user AND left_at IS NULL;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT * INTO b FROM public.books WHERE id = p.book_id AND user_id = p_user;
  IF NOT FOUND THEN RETURN; END IF;
  IF EXISTS(SELECT 1 FROM public.completed_readings c WHERE c.book_id = b.id AND c.cycle = b.reading_cycle AND c.streak_day IS NOT NULL) THEN
    RETURN QUERY SELECT r.chapters, 1000; RETURN;
  END IF;
  IF r.chapters > 0 AND cardinality(p.chapter_ends) = r.chapters THEN
    RETURN QUERY SELECT * FROM koa_private.reader_chapter_pos(p.chapter_ends, b.current_page); RETURN;
  END IF;
  -- Respaldo: porcentaje del libro mapeado a capítulos.
  IF b.pages > 0 AND r.chapters > 0 THEN
    x := least(greatest(b.current_page, 0)::numeric, b.pages) / b.pages * r.chapters;
  ELSE
    x := 0;
  END IF;
  IF x >= r.chapters THEN RETURN QUERY SELECT r.chapters, 1000; RETURN; END IF;
  whole := floor(x)::integer;
  RETURN QUERY SELECT whole + 1, floor((x - whole) * 1000)::integer;
END$$;
REVOKE ALL ON FUNCTION koa_private.reader_chapter_pos(integer[],integer), koa_private.reader_joint_position(uuid,uuid) FROM PUBLIC, anon, authenticated;

-- 2) Posición propia (solo la de quien llama; la de otros nunca sale del servidor).
CREATE FUNCTION public.reader_joint_position(p_reading uuid, p_user uuid) RETURNS TABLE(chapter integer, permille integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE club uuid;
BEGIN
  IF auth.uid() IS NULL OR p_user IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Solo puedes consultar tu propia posición.'; END IF;
  SELECT club_id INTO club FROM public.reader_joint_readings WHERE id = p_reading;
  IF club IS NULL OR NOT koa_private.reader_club_member(club, auth.uid()) THEN RAISE EXCEPTION 'No perteneces al club.'; END IF;
  RETURN QUERY SELECT * FROM koa_private.reader_joint_position(p_reading, p_user);
END$$;

-- 3) Avance anónimo del club: solo conteos, sin ids, handles ni porcentajes individuales.
CREATE FUNCTION public.reader_joint_pace(p_reading uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.reader_joint_readings; me record; a integer:=0; s integer:=0; z integer:=0;
BEGIN
  SELECT * INTO r FROM public.reader_joint_readings WHERE id = p_reading;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT koa_private.reader_club_member(r.club_id, auth.uid()) THEN RAISE EXCEPTION 'No perteneces al club.'; END IF;
  SELECT * INTO me FROM koa_private.reader_joint_position(p_reading, auth.uid());
  IF me.chapter IS NULL THEN RETURN jsonb_build_object('ahead',0,'same',0,'behind',0,'total',0); END IF;
  SELECT count(*) FILTER (WHERE o.chapter > me.chapter), count(*) FILTER (WHERE o.chapter = me.chapter), count(*) FILTER (WHERE o.chapter < me.chapter)
    INTO a, s, z
  FROM public.reader_joint_participants p
  CROSS JOIN LATERAL koa_private.reader_joint_position(p.reading_id, p.user_id) o
  WHERE p.reading_id = p_reading AND p.left_at IS NULL AND p.user_id <> auth.uid()
    AND koa_private.reader_club_member(r.club_id, p.user_id) AND NOT koa_private.reader_blocked(p.user_id, auth.uid());
  RETURN jsonb_build_object('ahead',a,'same',s,'behind',z,'total',a+s+z);
END$$;

-- 4) Opiniones atadas a página/capítulo.
ALTER TABLE public.reader_joint_comments
  ADD COLUMN permille integer NOT NULL DEFAULT 1000 CONSTRAINT reader_joint_comments_permille_check CHECK (permille BETWEEN 0 AND 1000),
  ADD COLUMN page integer CONSTRAINT reader_joint_comments_page_check CHECK (page IS NULL OR page > 0);

CREATE FUNCTION public.reader_joint_comment_position() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.reader_joint_readings; p public.reader_joint_participants; pos record; own record;
BEGIN
  IF NEW.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Solo puedes opinar con tu propia cuenta.'; END IF;
  SELECT * INTO r FROM public.reader_joint_readings WHERE id = NEW.reading_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lectura no disponible.'; END IF;
  SELECT * INTO p FROM public.reader_joint_participants WHERE reading_id = NEW.reading_id AND user_id = NEW.user_id AND left_at IS NULL;
  IF NOT FOUND OR NOT koa_private.reader_club_member(r.club_id, NEW.user_id) THEN RAISE EXCEPTION 'No participas en esta lectura.'; END IF;
  IF NEW.chapter NOT BETWEEN 1 AND r.chapters THEN RAISE EXCEPTION 'Capítulo inválido.'; END IF;
  IF NEW.page IS NOT NULL THEN
    IF cardinality(p.chapter_ends) <> r.chapters THEN RAISE EXCEPTION 'Guarda primero las páginas finales de tus capítulos.'; END IF;
    IF NEW.page > p.chapter_ends[r.chapters] THEN RAISE EXCEPTION 'Esa página no existe en tu edición.'; END IF;
    SELECT * INTO pos FROM koa_private.reader_chapter_pos(p.chapter_ends, NEW.page);
    NEW.chapter := pos.chapter; NEW.permille := pos.permille;
  ELSE
    NEW.permille := 1000;
  END IF;
  SELECT * INTO own FROM koa_private.reader_joint_position(NEW.reading_id, NEW.user_id);
  IF own.chapter IS NULL OR (NEW.chapter, NEW.permille) > (own.chapter, own.permille) THEN
    RAISE EXCEPTION 'Aún no llegas a ese punto de la lectura: no puedes opinar más allá de tu avance.';
  END IF;
  RETURN NEW;
END$$;
CREATE TRIGGER reader_joint_comment_position BEFORE INSERT ON public.reader_joint_comments
  FOR EACH ROW EXECUTE FUNCTION public.reader_joint_comment_position();
REVOKE ALL ON FUNCTION public.reader_joint_comment_position() FROM PUBLIC, anon, authenticated;

-- 5) Visibilidad sin spoilers: ve la opinión quien ya llegó a (capítulo, permil) o la escribió.
CREATE FUNCTION public.reader_comment_visible(p_reading uuid, p_chapter integer, p_permille integer) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT coalesce((SELECT (p_chapter, p_permille) <= (pos.chapter, pos.permille)
    FROM public.reader_joint_readings r
    CROSS JOIN LATERAL koa_private.reader_joint_position(r.id, auth.uid()) pos
    WHERE r.id = p_reading AND auth.uid() IS NOT NULL AND koa_private.reader_club_member(r.club_id, auth.uid())), false)
$$;
DROP POLICY spoiler_comments ON public.reader_joint_comments;
DROP POLICY write_spoiler_comments ON public.reader_joint_comments;
CREATE POLICY spoiler_comments ON public.reader_joint_comments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (NOT public.reader_blocked(user_id, auth.uid()) AND public.reader_comment_visible(reading_id, chapter, permille)));
CREATE POLICY write_spoiler_comments ON public.reader_joint_comments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.reader_comment_visible(reading_id, chapter, permille));

-- Cuántas opiniones siguen ocultas hasta avanzar (solo el número, nunca contenido).
CREATE FUNCTION public.reader_joint_hidden_count(p_reading uuid) RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.reader_joint_readings; me record; n integer;
BEGIN
  SELECT * INTO r FROM public.reader_joint_readings WHERE id = p_reading;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT koa_private.reader_club_member(r.club_id, auth.uid()) THEN RAISE EXCEPTION 'No perteneces al club.'; END IF;
  SELECT * INTO me FROM koa_private.reader_joint_position(p_reading, auth.uid());
  IF me.chapter IS NULL THEN RETURN 0; END IF;
  SELECT count(*) INTO n FROM public.reader_joint_comments c
  WHERE c.reading_id = p_reading AND c.user_id <> auth.uid() AND NOT koa_private.reader_blocked(c.user_id, auth.uid())
    AND (c.chapter, c.permille) > (me.chapter, me.permille);
  RETURN n;
END$$;

-- 6) Resumen sin datos por persona (conserva streak y my_percent; 'participants' queda vacío por compatibilidad con la app móvil).
CREATE OR REPLACE FUNCTION public.reader_joint_summary(p_reading uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.reader_joint_readings; zone text; days date[]; streak integer:=0; cursor_day date;
BEGIN
  SELECT * INTO STRICT r FROM public.reader_joint_readings WHERE id = p_reading;
  IF NOT public.reader_club_member(r.club_id, auth.uid()) THEN RAISE EXCEPTION 'No perteneces al club.'; END IF;
  SELECT timezone INTO zone FROM public.reader_clubs WHERE id = r.club_id;
  SELECT array_agg(DISTINCT day) INTO days FROM public.reader_joint_days(r.id);
  cursor_day := (now() AT TIME ZONE zone)::date;
  IF NOT cursor_day = ANY(coalesce(days,'{}'::date[])) THEN cursor_day := cursor_day - 1; END IF;
  WHILE cursor_day = ANY(coalesce(days,'{}'::date[])) LOOP streak := streak + 1; cursor_day := cursor_day - 1; END LOOP;
  RETURN jsonb_build_object('streak', streak, 'participants', '[]'::jsonb, 'my_percent', coalesce(public.reader_joint_percent(r.id, auth.uid()), 0));
END$$;

REVOKE ALL ON FUNCTION public.reader_joint_position(uuid,uuid), public.reader_joint_pace(uuid), public.reader_comment_visible(uuid,integer,integer), public.reader_joint_hidden_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reader_joint_position(uuid,uuid), public.reader_joint_pace(uuid), public.reader_comment_visible(uuid,integer,integer), public.reader_joint_hidden_count(uuid) TO authenticated;
