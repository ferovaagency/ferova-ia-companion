-- Idempotente. Paginas publicas por libro y perfil de editorial (Koa paso 6).
-- Agrega slug estable y descripcion propia a catalog_books, y una funcion publica de solo lectura
-- que devuelve por libro mostrado cuantas resenas publicas visibles tiene (misma regla de
-- ocultamiento que reader_public_reviews). Sin precios; nada de lectores concretos.
CREATE SCHEMA IF NOT EXISTS koa_private;

ALTER TABLE public.catalog_books
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS own_description text NOT NULL DEFAULT '';
ALTER TABLE public.catalog_books DROP CONSTRAINT IF EXISTS catalog_books_own_description_len;
ALTER TABLE public.catalog_books ADD CONSTRAINT catalog_books_own_description_len CHECK (length(own_description) <= 3000);

CREATE OR REPLACE FUNCTION koa_private.catalog_unique_slug(p_title text, p_authors text[], p_self uuid) RETURNS text
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE base text; cand text; n int := 1;
BEGIN
  base := lower(btrim(coalesce(p_title,'') || ' ' || coalesce(p_authors[1],'')));
  base := translate(base, 'áéíóúüñàèìòùâêîôûäëïöç', 'aeiouunaeiouaeiouaeioc');
  base := regexp_replace(base, '[^a-z0-9]+', '-', 'g');
  base := btrim(left(btrim(base, '-'), 80), '-');
  IF base = '' THEN base := 'libro'; END IF;
  cand := base;
  WHILE EXISTS (SELECT 1 FROM public.catalog_books b WHERE b.slug = cand AND b.id IS DISTINCT FROM p_self) LOOP
    n := n + 1;
    cand := left(base, 80 - length(n::text) - 1) || '-' || n::text;
  END LOOP;
  RETURN cand;
END $$;
REVOKE ALL ON FUNCTION koa_private.catalog_unique_slug(text,text[],uuid) FROM PUBLIC, anon, authenticated;

-- El slug se fija al crear el libro y no cambia si cambia el titulo (URL estable).
CREATE OR REPLACE FUNCTION koa_private.catalog_books_set_slug() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN NEW.slug := koa_private.catalog_unique_slug(NEW.title, NEW.authors, NEW.id); END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS catalog_books_slug ON public.catalog_books;
CREATE TRIGGER catalog_books_slug BEFORE INSERT ON public.catalog_books FOR EACH ROW EXECUTE FUNCTION koa_private.catalog_books_set_slug();

DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT id, title, authors FROM public.catalog_books WHERE slug IS NULL ORDER BY updated_at, id LOOP
    UPDATE public.catalog_books SET slug = koa_private.catalog_unique_slug(r.title, r.authors, r.id) WHERE id = r.id;
  END LOOP;
END $$;
ALTER TABLE public.catalog_books ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.catalog_books DROP CONSTRAINT IF EXISTS catalog_books_slug_format;
ALTER TABLE public.catalog_books ADD CONSTRAINT catalog_books_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 80);
CREATE UNIQUE INDEX IF NOT EXISTS catalog_books_slug_key ON public.catalog_books(slug);
GRANT SELECT (slug, own_description, updated_at) ON public.catalog_books TO anon, authenticated;

-- Indice publico: un libro mostrado por fila, con el numero de resenas publicas visibles.
-- Es la unica fuente de la regla de indexacion (cabeceras, sitemap y JSON-LD).
CREATE OR REPLACE FUNCTION public.catalog_public_index(p_editorial_slug text DEFAULT NULL, p_book_slug text DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT COALESCE(jsonb_agg(x ORDER BY x->>'slug'), '[]'::jsonb) FROM (
    SELECT jsonb_build_object(
      'id', c.id, 'slug', c.slug, 'title', c.title, 'authors', c.authors, 'excerpt', c.excerpt,
      'own_description', c.own_description, 'cover_url', c.cover_url, 'updated_at', c.updated_at,
      'editorial_slug', e.slug, 'editorial_name', e.name, 'product_url', c.product_url,
      'review_count', (SELECT count(*) FROM public.books b
          WHERE b.review_public AND lower(trim(b.title)) = lower(trim(c.title))
            AND lower(trim(b.author)) = lower(trim(coalesce(c.authors[1], '')))
            AND NOT koa_private.review_hidden(b.public_review_id)),
      'last_review_at', (SELECT max(b.updated_at) FROM public.books b
          WHERE b.review_public AND lower(trim(b.title)) = lower(trim(c.title))
            AND lower(trim(b.author)) = lower(trim(coalesce(c.authors[1], '')))
            AND NOT koa_private.review_hidden(b.public_review_id))) x
    FROM public.catalog_books c JOIN public.editorial_profiles e ON e.id = c.editorial_id
    WHERE c.show AND e.verified AND (p_editorial_slug IS NULL OR e.slug = p_editorial_slug) AND (p_book_slug IS NULL OR c.slug = p_book_slug)) s
$$;
REVOKE ALL ON FUNCTION public.catalog_public_index(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.catalog_public_index(text,text) TO anon, authenticated;
