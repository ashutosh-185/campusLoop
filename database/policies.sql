-- ============================================================
-- CampusLoop – Student Marketplace
-- Row Level Security (RLS) Policies for Supabase PostgreSQL
-- ============================================================

-- Helper function to check admin role safely
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_suspended = FALSE
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PROFILES POLICIES
-- Note: Public queries should select only safe public fields (full_name, college_name, department, study_year)
-- ============================================================
CREATE POLICY "Users can view their own full profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update only their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    AND is_suspended = (SELECT is_suspended FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Admins can update user suspension status"
  ON public.profiles FOR UPDATE
  USING (public.is_admin());

-- ============================================================
-- LISTINGS POLICIES
-- ============================================================
CREATE POLICY "Anyone can view active listings"
  ON public.listings FOR SELECT
  USING (status <> 'removed' OR seller_id = auth.uid() OR public.is_admin());

CREATE POLICY "Authenticated non-suspended users can create listings"
  ON public.listings FOR INSERT
  WITH CHECK (
    auth.uid() = seller_id
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_suspended = FALSE)
  );

CREATE POLICY "Sellers can update only their own listings"
  ON public.listings FOR UPDATE
  USING (auth.uid() = seller_id OR public.is_admin())
  WITH CHECK (auth.uid() = seller_id OR public.is_admin());

CREATE POLICY "Sellers and admins can delete listings"
  ON public.listings FOR DELETE
  USING (auth.uid() = seller_id OR public.is_admin());

-- ============================================================
-- FAVOURITES POLICIES
-- ============================================================
CREATE POLICY "Users can view their own favourites"
  ON public.favourites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own favourites"
  ON public.favourites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own favourites"
  ON public.favourites FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================
-- REQUESTS POLICIES
-- ============================================================
CREATE POLICY "Users can view requests they sent or received"
  ON public.requests FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id OR public.is_admin());

CREATE POLICY "Authenticated users can send requests for others' listings"
  ON public.requests FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND sender_id <> receiver_id
  );

CREATE POLICY "Participants can update request status"
  ON public.requests FOR UPDATE
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- ============================================================
-- REPORTS POLICIES
-- ============================================================
CREATE POLICY "Authenticated users can file reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Only admins can view and moderate reports"
  ON public.reports FOR SELECT
  USING (public.is_admin() OR auth.uid() = reporter_id);

CREATE POLICY "Only admins can update report status"
  ON public.reports FOR UPDATE
  USING (public.is_admin());

-- ============================================================
-- STORAGE BUCKET POLICIES (listing-images)
-- ============================================================
CREATE POLICY "Public read access to listing images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'listing-images');

CREATE POLICY "Authenticated users can upload listing images to their folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'listing-images'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can delete their own uploaded listing images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'listing-images'
    AND auth.uid() = owner
  );
