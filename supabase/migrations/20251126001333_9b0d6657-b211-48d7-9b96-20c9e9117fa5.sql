-- Create menu_item table for food businesses
CREATE TABLE public.menu_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on menu_item
ALTER TABLE public.menu_item ENABLE ROW LEVEL SECURITY;

-- Business owners can manage their menu items
CREATE POLICY "Business owners can view their menu items"
  ON public.menu_item FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.business
      WHERE business.id = menu_item.business_id
        AND business.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Business owners can insert their menu items"
  ON public.menu_item FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.business
      WHERE business.id = menu_item.business_id
        AND business.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Business owners can update their menu items"
  ON public.menu_item FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.business
      WHERE business.id = menu_item.business_id
        AND business.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Business owners can delete their menu items"
  ON public.menu_item FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.business
      WHERE business.id = menu_item.business_id
        AND business.owner_user_id = auth.uid()
    )
  );

-- Students can view available menu items
CREATE POLICY "Students can view menu items"
  ON public.menu_item FOR SELECT
  USING (has_role(auth.uid(), 'student'::app_role));

-- Admins can manage all menu items
CREATE POLICY "Admins can manage all menu items"
  ON public.menu_item FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create food_order table
CREATE TABLE public.food_order (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  student_user_id UUID NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','accepted','rejected','ready','collected','cancelled')) DEFAULT 'pending',
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  deal_id UUID REFERENCES public.deal(id) ON DELETE SET NULL,
  notes TEXT,
  ready_in_minutes INTEGER,
  redemption_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on food_order
ALTER TABLE public.food_order ENABLE ROW LEVEL SECURITY;

-- Students can insert and view their own orders
CREATE POLICY "Students can insert their orders"
  ON public.food_order FOR INSERT
  WITH CHECK (auth.uid() = student_user_id AND has_role(auth.uid(), 'student'::app_role));

CREATE POLICY "Students can view their orders"
  ON public.food_order FOR SELECT
  USING (auth.uid() = student_user_id);

-- Business owners can view and update orders for their business
CREATE POLICY "Business owners can view their orders"
  ON public.food_order FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.business
      WHERE business.id = food_order.business_id
        AND business.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Business owners can update their orders"
  ON public.food_order FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.business
      WHERE business.id = food_order.business_id
        AND business.owner_user_id = auth.uid()
    )
  );

-- Admins can manage all orders
CREATE POLICY "Admins can manage all orders"
  ON public.food_order FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create order_item table
CREATE TABLE public.order_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.food_order(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_item(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  line_total NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- Enable RLS on order_item
ALTER TABLE public.order_item ENABLE ROW LEVEL SECURITY;

-- Students can view order items for their orders
CREATE POLICY "Students can view their order items"
  ON public.order_item FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.food_order
      WHERE food_order.id = order_item.order_id
        AND food_order.student_user_id = auth.uid()
    )
  );

-- Business owners can view order items for their business orders
CREATE POLICY "Business owners can view order items"
  ON public.order_item FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.food_order
      JOIN public.business ON business.id = food_order.business_id
      WHERE food_order.id = order_item.order_id
        AND business.owner_user_id = auth.uid()
    )
  );

-- Admins can manage all order items
CREATE POLICY "Admins can manage all order items"
  ON public.order_item FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at on menu_item
CREATE TRIGGER update_menu_item_updated_at
  BEFORE UPDATE ON public.menu_item
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add trigger for updated_at on food_order
CREATE TRIGGER update_food_order_updated_at
  BEFORE UPDATE ON public.food_order
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();