-- Create deal_report table for students to report issues
CREATE TABLE public.deal_report (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deal(id) ON DELETE CASCADE,
  student_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(deal_id, student_user_id, status)
);

-- Enable RLS
ALTER TABLE public.deal_report ENABLE ROW LEVEL SECURITY;

-- Students can insert their own reports
CREATE POLICY "Students can insert their own reports"
ON public.deal_report
FOR INSERT
WITH CHECK (
  auth.uid() = student_user_id AND
  public.has_role(auth.uid(), 'student'::app_role)
);

-- Students can view their own reports
CREATE POLICY "Students can view their own reports"
ON public.deal_report
FOR SELECT
USING (auth.uid() = student_user_id);

-- Admins can view all reports
CREATE POLICY "Admins can view all reports"
ON public.deal_report
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Admins can update all reports
CREATE POLICY "Admins can update all reports"
ON public.deal_report
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_deal_report_updated_at
BEFORE UPDATE ON public.deal_report
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();