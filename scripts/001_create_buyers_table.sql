-- Create buyers table with all required fields
CREATE TABLE IF NOT EXISTS public.buyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Contact Information
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  
  -- Address Information
  street_address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  country TEXT DEFAULT 'US',
  
  -- Buyer Details
  budget_min INTEGER,
  budget_max INTEGER,
  preferred_bedrooms INTEGER,
  preferred_bathrooms DECIMAL(3,1),
  preferred_square_footage INTEGER,
  preferred_lot_size DECIMAL(10,2),
  preferred_areas TEXT[], -- Array of preferred areas/neighborhoods
  
  -- Timeline and Status
  timeline TEXT CHECK (timeline IN ('immediate', '3_months', '6_months', '1_year', 'flexible')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'closed', 'paused')),
  
  -- Additional Information
  notes TEXT,
  source TEXT, -- How they found us
  agent_assigned TEXT,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  
  -- Constraints
  CONSTRAINT valid_budget CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max),
  CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Enable Row Level Security
ALTER TABLE public.buyers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for buyers table
CREATE POLICY "buyers_select_own" ON public.buyers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "buyers_insert_own" ON public.buyers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "buyers_update_own" ON public.buyers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "buyers_delete_own" ON public.buyers
  FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_buyers_user_id ON public.buyers(user_id);
CREATE INDEX IF NOT EXISTS idx_buyers_email ON public.buyers(email);
CREATE INDEX IF NOT EXISTS idx_buyers_status ON public.buyers(status);
CREATE INDEX IF NOT EXISTS idx_buyers_created_at ON public.buyers(created_at);
CREATE INDEX IF NOT EXISTS idx_buyers_name ON public.buyers(first_name, last_name);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
CREATE TRIGGER update_buyers_updated_at 
  BEFORE UPDATE ON public.buyers 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();
