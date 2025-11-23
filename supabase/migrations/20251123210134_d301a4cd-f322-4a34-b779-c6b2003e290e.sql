-- DEVELOPMENT ONLY: Very permissive RLS policies
-- TODO: Tighten these policies before production!

-- ============================================
-- BUSINESS TABLE: Dev-only permissive policies
-- ============================================

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Business owners can update their business" ON public.business;
DROP POLICY IF EXISTS "Business owners can view their business" ON public.business;

-- Create very permissive dev policies
CREATE POLICY "DEV: Any authenticated user can select businesses"
ON public.business
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "DEV: Any authenticated user can insert businesses"
ON public.business
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "DEV: Any authenticated user can update businesses"
ON public.business
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- ============================================
-- DEAL TABLE: Dev-only permissive policies
-- ============================================

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Business owners can manage their deals" ON public.deal;

-- Create very permissive dev policies
CREATE POLICY "DEV: Any authenticated user can select deals"
ON public.deal
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "DEV: Any authenticated user can insert deals"
ON public.deal
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "DEV: Any authenticated user can update deals"
ON public.deal
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- ============================================
-- REDEMPTION TABLE: Dev-only permissive policies
-- ============================================

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Students can create redemptions" ON public.redemption;
DROP POLICY IF EXISTS "Business owners can view their redemptions" ON public.redemption;

-- Create very permissive dev policies
CREATE POLICY "DEV: Any authenticated user can select redemptions"
ON public.redemption
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "DEV: Any authenticated user can insert redemptions"
ON public.redemption
FOR INSERT
TO authenticated
WITH CHECK (true);

-- ============================================
-- PROFILES TABLE: Ensure authenticated users can manage their profiles
-- ============================================

-- These policies are already reasonable for dev, but ensure they exist
CREATE POLICY "DEV: Any authenticated user can insert their profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "DEV: Any authenticated user can update their profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "DEV: Any authenticated user can select their profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- ============================================
-- USER_ROLES TABLE: Ensure users can manage their roles
-- ============================================

CREATE POLICY "DEV: Authenticated users can insert their roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "DEV: Authenticated users can select their roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Keep admin policies (these are fine)
-- Admins can manage all businesses, deals, redemptions, profiles, and roles