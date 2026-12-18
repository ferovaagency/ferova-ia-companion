-- Idempotente. Club abierto de una editorial verificada: enlace de invitacion, pagina publica,
-- varias lecturas conjuntas y un segundo administrador de Ferova (rol 'admin').
-- La editorial (owner) solo elige los libros; el coadministrador gestiona invitaciones y miembros.

ALTER TABLE public.reader_clubs
  ADD COLUMN IF NOT EXISTS is_open boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS slug text;
-- El codigo de invitacion vive aparte, sin acceso directo: solo lo leen las funciones y quien administra.
CREATE TABLE IF NOT EXISTS public.reader_club_codes(
  club_id uuid PRIMARY KEY REFERENCES public.reader_clubs(id) ON DELETE CASCADE,
  invite_code text NOT NULL UNIQUE);
ALTER TABLE public.reader_club_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reader_club_codes FROM PUBLIC, anon, authenticated;
CREATE UNIQUE INDEX IF NOT EXISTS reader_clubs_slug_key ON public.reader_clubs(slug) WHERE slug IS NOT NULL;
ALTER TABLE public.reader_clubs DROP CONSTRAINT IF EXISTS reader_clubs_open_check;
ALTER TABLE public.reader_clubs ADD CONSTRAINT reader_clubs_open_check
  CHECK (NOT is_open OR (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) BETWEEN 2 AND 80));

DO $$ DECLARE c record; BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='public.reader_club_members'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%role%' LOOP
    EXECUTE format('ALTER TABLE public.reader_club_members DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.reader_club_members ADD CONSTRAINT reader_club_members_role_check CHECK (role IN ('owner','admin','member'));
CREATE UNIQUE INDEX IF NOT EXISTS reader_club_one_admin ON public.reader_club_members(club_id) WHERE role='admin';

CREATE SCHEMA IF NOT EXISTS koa_private;
CREATE OR REPLACE FUNCTION koa_private.reader_club_manager(c uuid, u uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT u IS NOT NULL AND EXISTS(SELECT 1 FROM public.reader_club_members m WHERE m.club_id=c AND m.user_id=u AND m.role IN ('owner','admin'))
$$;
REVOKE ALL ON FUNCTION koa_private.reader_club_manager(uuid,uuid) FROM PUBLIC, anon;

-- La persona propietaria o la coadministracion invitan, retiran y editan; solo la propietaria retira a la coadministracion.
DO $$ DECLARE d text; n text; BEGIN
  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p JOIN pg_namespace s ON s.oid=p.pronamespace
   WHERE s.nspname='public' AND p.proname='reader_club_action';
  n := replace(d, 'c.owner_id<>auth.uid()', 'NOT koa_private.reader_club_manager(c.id,auth.uid())');
  IF n = d THEN RAISE EXCEPTION 'reader_club_action: no encontre la comprobacion de propietaria'; END IF;
  n := replace(n, 'ELSIF p_action=''remove'' THEN DELETE', 'ELSIF p_action=''remove'' THEN IF c.owner_id<>auth.uid() AND EXISTS(SELECT 1 FROM public.reader_club_members WHERE club_id=c.id AND user_id=target AND role=''admin'') THEN RAISE EXCEPTION ''Solo la persona propietaria.''; END IF; DELETE');
  EXECUTE n;
END $$;

-- Crea el club abierto de una editorial verificada (la propietaria es su admin).
CREATE OR REPLACE FUNCTION public.reader_open_club_create(p_name text, p_description text, p_zone text DEFAULT 'UTC')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ed public.editorial_profiles; cid uuid; base text; BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Inicia sesión.'; END IF;
  SELECT * INTO ed FROM public.editorial_profiles WHERE owner_user_id=auth.uid() AND verified;
  IF NOT FOUND THEN RAISE EXCEPTION 'Solo editoriales verificadas.'; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=p_zone) THEN RAISE EXCEPTION 'Zona horaria inválida.'; END IF;
  IF (SELECT count(*) FROM public.reader_clubs WHERE owner_id=auth.uid() AND is_open) >= 10 THEN RAISE EXCEPTION 'Llegaste al máximo de clubes abiertos.'; END IF;
  base := btrim(regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g'), '-');
  IF base = '' THEN base := 'club'; END IF;
  INSERT INTO public.reader_clubs(owner_id,name,description,timezone,is_open,slug)
  VALUES (auth.uid(), p_name, coalesce(p_description,''), p_zone, true,
          left(ed.slug || '-' || base, 70) || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,6))
  RETURNING id INTO cid;
  INSERT INTO public.reader_club_codes(club_id,invite_code) VALUES (cid, replace(gen_random_uuid()::text,'-',''));
  INSERT INTO public.reader_club_members(club_id,user_id,role) VALUES (cid, auth.uid(), 'owner');
  RETURN cid;
END $$;

-- Quien tenga el enlace entra al club abierto como integrante.
CREATE OR REPLACE FUNCTION public.reader_open_club_join(p_code text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c public.reader_clubs; BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Inicia sesión.'; END IF;
  SELECT k.* INTO c FROM public.reader_clubs k JOIN public.reader_club_codes cc ON cc.club_id=k.id WHERE k.is_open AND cc.invite_code=p_code;
  IF NOT FOUND THEN RAISE EXCEPTION 'Enlace de invitación no válido.'; END IF;
  IF koa_private.reader_blocked(c.owner_id, auth.uid()) THEN RAISE EXCEPTION 'No disponible.'; END IF;
  INSERT INTO public.reader_club_members(club_id,user_id) VALUES (c.id, auth.uid()) ON CONFLICT DO NOTHING;
  RETURN c.id;
END $$;

-- Cambia el enlace de invitacion (el anterior deja de servir).
CREATE OR REPLACE FUNCTION public.reader_open_club_rotate(p_club uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE code text; BEGIN
  IF NOT koa_private.reader_club_manager(p_club, auth.uid()) THEN RAISE EXCEPTION 'Solo quien administra el club.'; END IF;
  code := replace(gen_random_uuid()::text,'-','');
  UPDATE public.reader_club_codes cc SET invite_code=code FROM public.reader_clubs k WHERE cc.club_id=p_club AND k.id=p_club AND k.is_open;
  IF NOT FOUND THEN RAISE EXCEPTION 'Este club no es abierto.'; END IF;
  RETURN code;
END $$;

-- Quien administra lee el codigo actual para armar el enlace.
CREATE OR REPLACE FUNCTION public.reader_open_club_code(p_club uuid) RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE code text; BEGIN
  IF NOT koa_private.reader_club_manager(p_club, auth.uid()) THEN RAISE EXCEPTION 'Solo quien administra el club.'; END IF;
  SELECT invite_code INTO code FROM public.reader_club_codes WHERE club_id=p_club;
  RETURN code;
END $$;

-- Pagina publica: solo datos del club abierto, nunca integrantes ni el codigo.
CREATE OR REPLACE FUNCTION public.reader_open_club_public(p_slug text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'description', c.description,
    'members', (SELECT count(*) FROM public.reader_club_members m WHERE m.club_id=c.id),
    'editorial', (SELECT jsonb_build_object('slug',e.slug,'name',e.name,'logo_url',e.logo_url,'store_url',e.store_url)
                    FROM public.editorial_profiles e WHERE e.owner_user_id=c.owner_id AND e.verified),
    'readings', coalesce((SELECT jsonb_agg(jsonb_build_object('title',r.title,'author',r.author,'chapters',r.chapters,'goal',r.goal) ORDER BY r.created_at DESC)
                    FROM public.reader_joint_readings r WHERE r.club_id=c.id), '[]'::jsonb))
  FROM public.reader_clubs c WHERE c.is_open AND c.slug=lower(p_slug)
$$;

-- Segundo administrador de Ferova (solo el servidor).
CREATE OR REPLACE FUNCTION public.assign_club_coadmin(p_club uuid, p_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.reader_clubs WHERE id=p_club) THEN RAISE EXCEPTION 'Club no encontrado'; END IF;
  IF EXISTS(SELECT 1 FROM public.reader_clubs WHERE id=p_club AND owner_id=p_user) THEN RAISE EXCEPTION 'La propietaria ya administra el club'; END IF;
  UPDATE public.reader_club_members SET role='member' WHERE club_id=p_club AND role='admin' AND user_id<>p_user;
  INSERT INTO public.reader_club_members(club_id,user_id,role) VALUES (p_club,p_user,'admin')
  ON CONFLICT (club_id,user_id) DO UPDATE SET role='admin';
END $$;
CREATE OR REPLACE FUNCTION public.remove_club_coadmin(p_club uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
  UPDATE public.reader_club_members SET role='member' WHERE club_id=p_club AND role='admin'
$$;

REVOKE ALL ON FUNCTION public.reader_open_club_create(text,text,text), public.reader_open_club_join(text), public.reader_open_club_rotate(uuid), public.reader_open_club_code(uuid),
  public.reader_open_club_public(text), public.assign_club_coadmin(uuid,uuid), public.remove_club_coadmin(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reader_open_club_create(text,text,text), public.reader_open_club_join(text), public.reader_open_club_rotate(uuid), public.reader_open_club_code(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reader_open_club_public(text) TO anon, authenticated;
