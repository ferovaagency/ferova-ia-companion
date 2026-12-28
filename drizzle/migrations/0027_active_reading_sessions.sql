-- Idempotente. El cronómetro en curso vive en la cuenta: se empieza en un equipo y se pausa en otro.
-- Aquí no hay historial: la lectura solo se registra al cerrar con close_reader_session, y el
-- recibo de ese cierre borra la sesión en curso.
CREATE TABLE IF NOT EXISTS public.reader_active_sessions(
 id uuid NOT NULL UNIQUE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
 cycle integer NOT NULL,
 from_page integer NOT NULL CHECK(from_page>=0),
 elapsed_ms bigint NOT NULL CHECK(elapsed_ms BETWEEN 0 AND 86400000),
 running_since timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,book_id)
);
CREATE INDEX IF NOT EXISTS reader_active_sessions_book ON public.reader_active_sessions(book_id);
ALTER TABLE public.reader_active_sessions ENABLE ROW LEVEL SECURITY;
-- Sin políticas ni permisos: solo se usa por las funciones de abajo, que validan al dueño.
REVOKE ALL ON public.reader_active_sessions FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.reader_session_list()
RETURNS TABLE(id uuid,book_id uuid,cycle integer,from_page integer,elapsed_ms bigint,running boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 -- El tiempo lo calcula el servidor: el reloj de cada equipo puede estar corrido.
 SELECT s.id,s.book_id,s.cycle,s.from_page,
  least(86400000,s.elapsed_ms+coalesce(greatest(0,extract(epoch FROM now()-s.running_since)*1000),0))::bigint,
  s.running_since IS NOT NULL
 FROM public.reader_active_sessions s JOIN public.books b ON b.id=s.book_id
 WHERE s.user_id=auth.uid() AND b.user_id=s.user_id AND b.status='READING' AND b.reading_cycle=s.cycle
 ORDER BY s.running_since IS NOT NULL DESC,s.updated_at DESC
$$;

-- Guarda el estado del cronómetro. Devuelve false si esa sesión ya se cerró en otro equipo.
CREATE OR REPLACE FUNCTION public.reader_session_put(p_id uuid,p_book uuid,p_cycle integer,p_from integer,p_elapsed bigint,p_running boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE b public.books;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Inicia sesión para guardar.'; END IF;
 IF p_id IS NULL OR p_running IS NULL OR p_from IS NULL OR p_from<0 OR p_elapsed IS NULL OR p_elapsed NOT BETWEEN 0 AND 86400000 THEN
  RAISE EXCEPTION 'Sesión inválida.';
 END IF;
 -- Mismo bloqueo que el cierre: guardar y cerrar a la vez no puede revivir una sesión.
 SELECT * INTO b FROM public.books WHERE id=p_book AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Libro no disponible.'; END IF;
 IF EXISTS(SELECT 1 FROM public.reader_timer_receipts r WHERE r.id=p_id) THEN RETURN false; END IF;
 IF b.status<>'READING' OR b.reading_cycle IS DISTINCT FROM p_cycle THEN RAISE EXCEPTION 'El libro ya no está en lectura.'; END IF;
 IF p_running THEN
  -- Se lee un libro a la vez: los demás quedan en pausa con su tiempo.
  UPDATE public.reader_active_sessions SET
   elapsed_ms=least(86400000,elapsed_ms+greatest(0,extract(epoch FROM now()-running_since)*1000))::bigint,
   running_since=NULL,updated_at=now()
  WHERE user_id=auth.uid() AND book_id<>p_book AND running_since IS NOT NULL;
 END IF;
 INSERT INTO public.reader_active_sessions(id,user_id,book_id,cycle,from_page,elapsed_ms,running_since)
 VALUES(p_id,auth.uid(),p_book,p_cycle,p_from,p_elapsed,CASE WHEN p_running THEN now() END)
 ON CONFLICT(user_id,book_id) DO UPDATE SET id=excluded.id,cycle=excluded.cycle,from_page=excluded.from_page,
  elapsed_ms=excluded.elapsed_ms,running_since=excluded.running_since,updated_at=now();
 RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.reader_session_discard(p_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 DELETE FROM public.reader_active_sessions WHERE id=p_id AND user_id=auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.reader_session_closed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 DELETE FROM public.reader_active_sessions WHERE id=NEW.id AND user_id=NEW.user_id;
 RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS reader_session_closed ON public.reader_timer_receipts;
CREATE TRIGGER reader_session_closed AFTER INSERT ON public.reader_timer_receipts
 FOR EACH ROW EXECUTE FUNCTION public.reader_session_closed();

REVOKE ALL ON FUNCTION public.reader_session_list(),public.reader_session_put(uuid,uuid,integer,integer,bigint,boolean),public.reader_session_discard(uuid),public.reader_session_closed() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reader_session_list(),public.reader_session_put(uuid,uuid,integer,integer,bigint,boolean),public.reader_session_discard(uuid) TO authenticated;
