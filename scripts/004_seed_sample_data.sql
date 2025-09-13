-- Insert sample buyer data for testing (optional)
-- This will only work after a user is authenticated

-- Note: This is commented out since we need actual user IDs
-- Uncomment and modify with real user IDs for testing

/*
INSERT INTO public.buyers (
  user_id,
  first_name,
  last_name,
  email,
  phone,
  street_address,
  city,
  state,
  zip_code,
  budget_min,
  budget_max,
  preferred_bedrooms,
  preferred_bathrooms,
  preferred_square_footage,
  preferred_areas,
  timeline,
  status,
  notes,
  source,
  priority
) VALUES 
(
  'YOUR_USER_ID_HERE', -- Replace with actual user ID
  'John',
  'Smith',
  'john.smith@example.com',
  '(555) 123-4567',
  '123 Main St',
  'Anytown',
  'CA',
  '90210',
  300000,
  500000,
  3,
  2.0,
  1800,
  ARRAY['Downtown', 'Suburbs', 'Waterfront'],
  '6_months',
  'active',
  'Looking for a family home with good schools nearby',
  'Website',
  'high'
),
(
  'YOUR_USER_ID_HERE', -- Replace with actual user ID
  'Sarah',
  'Johnson',
  'sarah.johnson@example.com',
  '(555) 987-6543',
  '456 Oak Ave',
  'Springfield',
  'CA',
  '90211',
  200000,
  350000,
  2,
  1.5,
  1200,
  ARRAY['Urban', 'Near Transit'],
  'immediate',
  'active',
  'First-time buyer, needs help with process',
  'Referral',
  'medium'
);
*/
