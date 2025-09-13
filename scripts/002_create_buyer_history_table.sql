-- Create buyer_history table for tracking changes
CREATE TABLE IF NOT EXISTS public.buyer_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  buyer_id UUID NOT NULL REFERENCES public.buyers(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Change tracking
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'deleted', 'status_changed', 'note_added')),
  field_changed TEXT, -- Which field was changed (for updates)
  old_value TEXT, -- Previous value (JSON string for complex fields)
  new_value TEXT, -- New value (JSON string for complex fields)
  
  -- Additional context
  notes TEXT, -- Optional notes about the change
  ip_address INET, -- Track IP for audit purposes
  user_agent TEXT -- Track user agent for audit purposes
);

-- Enable Row Level Security
ALTER TABLE public.buyer_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for buyer_history table
CREATE POLICY "buyer_history_select_own" ON public.buyer_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "buyer_history_insert_own" ON public.buyer_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Note: No UPDATE or DELETE policies - history should be immutable

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_buyer_history_buyer_id ON public.buyer_history(buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_history_user_id ON public.buyer_history(user_id);
CREATE INDEX IF NOT EXISTS idx_buyer_history_created_at ON public.buyer_history(created_at);
CREATE INDEX IF NOT EXISTS idx_buyer_history_action ON public.buyer_history(action);
