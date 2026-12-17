-- Idempotente. Cuentas editoriales verificadas: perfil público (logo, descripción, tienda)
-- y Pro sin pago con origen memberships.payment_source = 'editorial'.
-- Solo el servidor (service_role) las crea o retira; los lectores solo leen el perfil público.

CREATE TABLE IF NOT EXISTS public.editorial_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) BETWEEN 2 AND 60),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 80),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 600),
  logo_url text CHECK (logo_url IS NULL OR logo_url ~ '^https://[^\s]+$'),
  store_url text CHECK (store_url IS NULL OR store_url ~ '^https://[^\s]+$'),
  verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.editorial_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.editorial_profiles FROM anon, authenticated;
GRANT SELECT (slug, name, description, logo_url, store_url, verified) ON public.editorial_profiles TO anon, authenticated;
DROP POLICY IF EXISTS "Editorial profiles are public when verified" ON public.editorial_profiles;
CREATE POLICY "Editorial profiles are public when verified" ON public.editorial_profiles
  FOR SELECT TO anon, authenticated USING (verified);

-- Crea (o actualiza) el perfil y deja a su admin en Pro sin pago. Una suscripción de Whop
-- activa conserva su origen y su cobro.
CREATE OR REPLACE FUNCTION public.grant_editorial_profile(p_user uuid, p_slug text, p_name text, p_description text, p_logo_url text, p_store_url text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE pid uuid; mail text; cur record;
BEGIN
  SELECT email INTO mail FROM auth.users WHERE id = p_user;
  IF mail IS NULL THEN RAISE EXCEPTION 'Usuario no encontrado'; END IF;
  INSERT INTO public.editorial_profiles(owner_user_id, slug, name, description, logo_url, store_url)
  VALUES (p_user, lower(p_slug), btrim(p_name), coalesce(p_description,''), nullif(p_logo_url,''), nullif(p_store_url,''))
  ON CONFLICT (owner_user_id) DO UPDATE SET slug=excluded.slug, name=excluded.name, description=excluded.description,
    logo_url=excluded.logo_url, store_url=excluded.store_url, verified=true
  RETURNING id INTO pid;
  INSERT INTO public.profiles(id, display_name) VALUES (p_user, btrim(p_name)) ON CONFLICT (id) DO NOTHING;
  SELECT payment_source, is_paid INTO cur FROM public.memberships WHERE user_id = p_user;
  IF cur.payment_source = 'whop' AND cur.is_paid THEN RETURN pid; END IF;
  INSERT INTO public.memberships(user_id, email, display_name, is_paid, payment_source, paid_at, access_expires_at)
  VALUES (p_user, lower(mail), btrim(p_name), true, 'editorial', now(), NULL)
  ON CONFLICT (user_id) DO UPDATE SET is_paid=true, payment_source='editorial', paid_at=coalesce(public.memberships.paid_at, now()), access_expires_at=NULL;
  RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.grant_editorial_profile(uuid,text,text,text,text,text) FROM PUBLIC, anon, authenticated;

-- Retira el perfil y su Pro editorial (otros orígenes de acceso no se tocan).
CREATE OR REPLACE FUNCTION public.revoke_editorial_profile(p_user uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  DELETE FROM public.editorial_profiles WHERE owner_user_id = p_user;
  UPDATE public.memberships SET is_paid=false, payment_source='none', paid_at=NULL, access_expires_at=NULL
   WHERE user_id = p_user AND payment_source = 'editorial';
END $$;
REVOKE ALL ON FUNCTION public.revoke_editorial_profile(uuid) FROM PUBLIC, anon, authenticated;
