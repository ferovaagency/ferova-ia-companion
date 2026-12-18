-- Idempotente. Conector diario del catálogo por ISBN (Koa paso 3).
-- Solo el servidor (service_role) crea fuentes y libros. La editorial marca qué libros se muestran
-- (show) y la sincronización nunca cambia esa marca. Solo extracto corto: sin precio.

CREATE TABLE IF NOT EXISTS public.catalog_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  editorial_id uuid NOT NULL REFERENCES public.editorial_profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('onix','woocommerce','shopify','jsonld','isbn_list')),
  url text CHECK (url IS NULL OR url ~ '^https://[^\s]+$'),
  isbn_list text[] NOT NULL DEFAULT '{}' CHECK (cardinality(isbn_list) <= 2000),
  permission_note text NOT NULL CHECK (length(btrim(permission_note)) >= 5),
  permission_confirmed_at timestamptz NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz, last_status text, last_count integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind = 'isbn_list' OR url IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS public.catalog_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  editorial_id uuid NOT NULL REFERENCES public.editorial_profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 300),
  authors text[] NOT NULL DEFAULT '{}' CHECK (cardinality(authors) <= 20),
  excerpt text NOT NULL DEFAULT '' CHECK (length(excerpt) <= 300),
  cover_url text CHECK (cover_url IS NULL OR cover_url ~ '^https://[^\s]+$'),
  product_url text CHECK (product_url IS NULL OR product_url ~ '^https://[^\s]+$'),
  show boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Una edición con varios ISBN = un solo libro; cada ISBN pertenece a un único libro.
CREATE TABLE IF NOT EXISTS public.catalog_book_isbns (
  isbn text PRIMARY KEY CHECK (isbn ~ '^97[89][0-9]{10}$'),
  book_id uuid NOT NULL REFERENCES public.catalog_books(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS catalog_book_isbns_book_idx ON public.catalog_book_isbns(book_id);
CREATE INDEX IF NOT EXISTS catalog_books_editorial_idx ON public.catalog_books(editorial_id);

ALTER TABLE public.catalog_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_book_isbns ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.catalog_sources, public.catalog_books, public.catalog_book_isbns FROM anon, authenticated;
GRANT SELECT (id, editorial_id, title, authors, excerpt, cover_url, product_url, show) ON public.catalog_books TO anon, authenticated;
GRANT SELECT ON public.catalog_book_isbns TO anon, authenticated;
CREATE OR REPLACE FUNCTION public.catalog_editorial_verified(p_editorial uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.editorial_profiles e WHERE e.id = p_editorial AND e.verified)
$$;
REVOKE ALL ON FUNCTION public.catalog_editorial_verified(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.catalog_editorial_verified(uuid) TO anon, authenticated;
CREATE OR REPLACE FUNCTION public.catalog_editorial_owned(p_editorial uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.editorial_profiles e WHERE e.id = p_editorial AND e.owner_user_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION public.catalog_editorial_owned(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.catalog_editorial_owned(uuid) TO authenticated;
DROP POLICY IF EXISTS "Shown catalog books are public" ON public.catalog_books;
CREATE POLICY "Shown catalog books are public" ON public.catalog_books FOR SELECT TO anon, authenticated
  USING (show AND public.catalog_editorial_verified(editorial_id));
DROP POLICY IF EXISTS "Editorial owner sees own catalog" ON public.catalog_books;
CREATE POLICY "Editorial owner sees own catalog" ON public.catalog_books FOR SELECT TO authenticated
  USING (public.catalog_editorial_owned(editorial_id));
DROP POLICY IF EXISTS "ISBNs of visible books are public" ON public.catalog_book_isbns;
CREATE POLICY "ISBNs of visible books are public" ON public.catalog_book_isbns FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.catalog_books b WHERE b.id = book_id));

-- La editorial decide qué libros mostrar; solo los suyos.
CREATE OR REPLACE FUNCTION public.set_catalog_book_visibility(p_book uuid, p_show boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  UPDATE public.catalog_books b SET show = p_show
   WHERE b.id = p_book AND EXISTS (SELECT 1 FROM public.editorial_profiles e WHERE e.id = b.editorial_id AND e.owner_user_id = auth.uid());
  IF NOT FOUND THEN RAISE EXCEPTION 'Libro no encontrado'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.set_catalog_book_visibility(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_catalog_book_visibility(uuid,boolean) TO authenticated;

-- Une libros por ISBN de forma atómica: p_isbns puede traer varios ISBN de una edición.
-- Devuelve el id del libro, o NULL si algún ISBN ya es de otra editorial (no se toca).
CREATE OR REPLACE FUNCTION public.upsert_catalog_book(p_editorial uuid, p_isbns text[], p_title text, p_authors text[], p_excerpt text, p_cover text, p_url text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ids uuid[]; keep uuid; keep_show boolean;
BEGIN
  IF EXISTS (SELECT 1 FROM public.catalog_book_isbns i JOIN public.catalog_books b ON b.id = i.book_id
              WHERE i.isbn = ANY(p_isbns) AND b.editorial_id <> p_editorial) THEN RETURN NULL; END IF;
  SELECT array_agg(DISTINCT i.book_id) INTO ids FROM public.catalog_book_isbns i WHERE i.isbn = ANY(p_isbns);
  IF ids IS NULL THEN
    INSERT INTO public.catalog_books(editorial_id, title, authors, excerpt, cover_url, product_url)
    VALUES (p_editorial, left(btrim(p_title),300), coalesce(p_authors,'{}'), left(coalesce(p_excerpt,''),300), nullif(p_cover,''), nullif(p_url,''))
    RETURNING id INTO keep;
  ELSE
    keep := ids[1];
    SELECT bool_or(show) INTO keep_show FROM public.catalog_books WHERE id = ANY(ids);
    UPDATE public.catalog_book_isbns SET book_id = keep WHERE book_id = ANY(ids);
    DELETE FROM public.catalog_books WHERE id = ANY(ids) AND id <> keep;
    UPDATE public.catalog_books SET title = left(btrim(p_title),300), authors = coalesce(p_authors,'{}'),
      excerpt = left(coalesce(p_excerpt,''),300), cover_url = nullif(p_cover,''), product_url = nullif(p_url,''),
      show = coalesce(keep_show,false), updated_at = now() WHERE id = keep;
  END IF;
  INSERT INTO public.catalog_book_isbns(isbn, book_id) SELECT unnest(p_isbns), keep ON CONFLICT (isbn) DO NOTHING;
  RETURN keep;
END $$;
REVOKE ALL ON FUNCTION public.upsert_catalog_book(uuid,text[],text,text[],text,text,text) FROM PUBLIC, anon, authenticated;
