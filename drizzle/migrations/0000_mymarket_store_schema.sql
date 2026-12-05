-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'customer');
CREATE TYPE public.order_status AS ENUM ('pending','confirmed','processing','shipped','delivered','cancelled');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "own roles readable" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "profiles own read" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "profiles own update" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "profiles own insert" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- New user: profile + role (very first account becomes the store admin)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), NEW.email, NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Categories
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  image_url text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories public read" ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "categories admin write" ON public.categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  discount_price numeric(12,2) CHECK (discount_price IS NULL OR discount_price >= 0),
  images text[] NOT NULL DEFAULT '{}',
  stock int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_stock_threshold int NOT NULL DEFAULT 3,
  is_active boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products public read active" ON public.products FOR SELECT TO anon, authenticated
  USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "products admin write" ON public.products FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER products_touch BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Inventory log
CREATE TABLE public.inventory_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  change int NOT NULL,
  stock_after int NOT NULL,
  reason text NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.inventory_adjustments TO authenticated;
GRANT ALL ON public.inventory_adjustments TO service_role;
ALTER TABLE public.inventory_adjustments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inventory admin" ON public.inventory_adjustments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number bigint GENERATED ALWAYS AS IDENTITY,
  user_id uuid,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_location text,
  total numeric(12,2) NOT NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orders own or admin read" ON public.orders FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "orders admin update" ON public.orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER orders_touch BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  unit_price numeric(12,2) NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0)
);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "order items own or admin" ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))));

-- Place order: prices and stock come from the database, never from the browser
CREATE OR REPLACE FUNCTION public.place_order(p_name text, p_phone text, p_location text, p_items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_order uuid; v_num bigint; v_total numeric := 0; it jsonb; p record; q int;
BEGIN
  IF coalesce(trim(p_name),'') = '' OR coalesce(trim(p_phone),'') = '' THEN RAISE EXCEPTION 'Name and phone are required'; END IF;
  IF jsonb_array_length(coalesce(p_items,'[]'::jsonb)) = 0 THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  INSERT INTO public.orders (user_id, customer_name, customer_phone, customer_location, total)
  VALUES (auth.uid(), trim(p_name), trim(p_phone), nullif(trim(p_location),''), 0) RETURNING id, order_number INTO v_order, v_num;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    q := (it->>'quantity')::int;
    IF q IS NULL OR q < 1 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
    SELECT * INTO p FROM public.products WHERE id = (it->>'product_id')::uuid AND is_active FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'A product in your cart is no longer available'; END IF;
    IF p.stock < q THEN RAISE EXCEPTION 'Only % left of %', p.stock, p.name; END IF;
    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, quantity)
    VALUES (v_order, p.id, p.name, coalesce(p.discount_price, p.price), q);
    UPDATE public.products SET stock = stock - q WHERE id = p.id;
    INSERT INTO public.inventory_adjustments (product_id, change, stock_after, reason, created_by)
    VALUES (p.id, -q, p.stock - q, 'Order #' || v_num, auth.uid());
    v_total := v_total + coalesce(p.discount_price, p.price) * q;
  END LOOP;
  UPDATE public.orders SET total = v_total WHERE id = v_order;
  RETURN jsonb_build_object('id', v_order, 'order_number', v_num, 'total', v_total);
END $$;
REVOKE ALL ON FUNCTION public.place_order(text,text,text,jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.place_order(text,text,text,jsonb) TO anon, authenticated;

-- Admin stock adjustment
CREATE OR REPLACE FUNCTION public.adjust_stock(p_product uuid, p_change int, p_reason text)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_new int;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  UPDATE public.products SET stock = stock + p_change WHERE id = p_product RETURNING stock INTO v_new;
  IF v_new IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  INSERT INTO public.inventory_adjustments (product_id, change, stock_after, reason, created_by)
  VALUES (p_product, p_change, v_new, coalesce(nullif(trim(p_reason),''), 'Manual adjustment'), auth.uid());
  RETURN v_new;
END $$;
REVOKE ALL ON FUNCTION public.adjust_stock(uuid,int,text) FROM public;
GRANT EXECUTE ON FUNCTION public.adjust_stock(uuid,int,text) TO authenticated;

-- Homepage content (single row) and banners
CREATE TABLE public.site_content (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hero_eyebrow text NOT NULL DEFAULT 'Built for Kenyan homes',
  hero_title text NOT NULL DEFAULT 'Furnish the space you''re building.',
  hero_subtitle text NOT NULL DEFAULT 'Handcrafted tables, statement sofas and elegant ladies'' bags — delivered across Kenya.',
  hero_image_url text,
  announcement text,
  offers_title text NOT NULL DEFAULT 'Special offers',
  show_categories boolean NOT NULL DEFAULT true,
  show_featured boolean NOT NULL DEFAULT true,
  show_offers boolean NOT NULL DEFAULT true,
  store_name text NOT NULL DEFAULT 'My Market',
  whatsapp_number text NOT NULL DEFAULT '254700000000',
  contact_phone text,
  contact_email text,
  location text NOT NULL DEFAULT 'Nairobi, Kenya',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT UPDATE ON public.site_content TO authenticated;
GRANT ALL ON public.site_content TO service_role;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "content public read" ON public.site_content FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "content admin update" ON public.site_content FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.site_content (id) VALUES (1);

CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  image_url text,
  link_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.banners TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "banners public read" ON public.banners FOR SELECT TO anon, authenticated
  USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "banners admin write" ON public.banners FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Storage policies for the store-images bucket
CREATE POLICY "store images public read" ON storage.objects FOR SELECT USING (bucket_id = 'store-images');
CREATE POLICY "store images admin insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'store-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "store images admin update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'store-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "store images admin delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'store-images' AND public.has_role(auth.uid(), 'admin'));

-- Seed the existing catalogue
INSERT INTO public.categories (name, slug, image_url, sort_order) VALUES
 ('Ladies'' Bags','bags','https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&h=1000&fit=crop',1),
 ('Tables','tables','https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&h=1000&fit=crop',2),
 ('Sofas','sofas','https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&h=1000&fit=crop',3);

INSERT INTO public.products (name, description, category_id, price, discount_price, images, stock, featured)
SELECT v.name, v.descr, c.id, v.price, v.disc, ARRAY['https://images.unsplash.com/' || v.img || '?w=800&h=800&fit=crop&q=80'], v.stock, v.featured
FROM (VALUES
 ('Amani Leather Tote','Full-grain leather tote with spacious interior and gold-tone hardware.','bags',6500,NULL::numeric,'photo-1584917865442-de89df76afd3',14,true),
 ('Zuri Crossbody Bag','Compact crossbody with adjustable strap, perfect for everyday errands.','bags',3800,3200,'photo-1548036328-c9fa89d128fa',20,false),
 ('Nia Structured Handbag','Structured top-handle handbag for office and evening wear.','bags',8900,NULL,'photo-1590874103328-eac38a683ce7',6,false),
 ('Kito Woven Shoulder Bag','Handwoven Kenyan sisal shoulder bag with leather trim.','bags',4200,NULL,'photo-1594223274512-ad4803739b7c',2,false),
 ('Mvule Dining Table (6-Seater)','Solid mvule hardwood dining table, hand-finished in Nairobi.','tables',68000,NULL,'photo-1617806118233-18e1de247200',4,true),
 ('Savanna Coffee Table','Low-profile coffee table in oak veneer with matte black legs.','tables',18500,15900,'photo-1533090481720-856c6e3c1fdc',9,false),
 ('Lamu Round Side Table','Round side table inspired by Swahili coastal craftsmanship.','tables',9500,NULL,'photo-1499933374294-4584851497cc',11,false),
 ('Executive Office Desk','Spacious desk with cable management and soft-close drawers.','tables',42000,NULL,'photo-1518455027359-f3f8164ba6bd',0,false),
 ('Nairobi 3-Seater Sofa','Deep-seat 3-seater in premium woven fabric with hardwood frame.','sofas',85000,NULL,'photo-1555041469-a586c61ea9bc',3,true),
 ('Karen L-Shaped Sectional','Modular L-shaped sectional, ideal for spacious living rooms.','sofas',145000,129000,'photo-1493663284031-b7e3aefcae8e',2,false),
 ('Kilimani Velvet Loveseat','Two-seater velvet loveseat with tapered brass-finish legs.','sofas',62000,NULL,'photo-1550254478-ead40cc54513',5,true),
 ('Westlands Accent Armchair','Statement armchair with curved back and plush cushioning.','sofas',28500,NULL,'photo-1567538096630-e0c55bd6374c',8,false)
) AS v(name, descr, cat, price, disc, img, stock, featured)
JOIN public.categories c ON c.slug = v.cat;
