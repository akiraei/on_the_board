-- Seed data for initial setup
-- Run this after all schema files have been executed

-- =====================================================
-- INITIAL ADMIN USER
-- =====================================================
-- This creates the first admin user who can invite others
-- Replace with your actual admin email and Google ID

-- IMPORTANT: Update this with your real Google account info
-- You can get your Google ID by logging in once and checking the database
-- Or temporarily allow open registration, create admin, then enable invitation system

-- Option 1: Create with placeholder Google ID (update after first login)
INSERT INTO users (
  email, 
  name, 
  google_id, 
  role, 
  created_at
) VALUES (
  'your-admin-email@yourcompany.com',  -- ⚠️ CHANGE THIS
  'Admin User',                         -- ⚠️ CHANGE THIS
  'temp-google-id-change-me',           -- ⚠️ Will be updated on first login
  'MANAGER',
  NOW()
) ON CONFLICT (google_id) DO NOTHING;

-- Option 2: If you know your Google ID already
-- INSERT INTO users (
--   email, 
--   name, 
--   google_id, 
--   role, 
--   avatar_url,
--   created_at
-- ) VALUES (
--   'admin@yourcompany.com',
--   'Admin User',
--   'actual-google-oauth-id-here',  -- Your real Google OAuth ID
--   'MANAGER',
--   'https://lh3.googleusercontent.com/...',  -- Optional
--   NOW()
-- );

-- =====================================================
-- SAMPLE INVITATIONS (Optional - for testing)
-- =====================================================
-- Uncomment to create sample invitations for testing

-- Get the admin user ID for invited_by
-- DO $$
-- DECLARE
--   admin_id UUID;
-- BEGIN
--   SELECT id INTO admin_id FROM users WHERE role = 'MANAGER' LIMIT 1;
--   
--   -- Create sample invitations
--   INSERT INTO user_invitations (email, role, invited_by, notes) VALUES
--     ('newhire1@yourcompany.com', 'USER', admin_id, 'Engineering - Starting Feb 1'),
--     ('newhire2@yourcompany.com', 'USER', admin_id, 'Design - Starting Feb 15'),
--     ('manager2@yourcompany.com', 'MANAGER', admin_id, 'New team lead');
-- END $$;

-- =====================================================
-- HOW TO USE
-- =====================================================
-- 1. Update the admin email and name above
-- 2. Run: psql -U your_user -d ontheboard -f schema/seed.sql
-- 3. The admin user will have google_id = 'temp-google-id-change-me'
-- 4. When admin logs in for the first time:
--    - Update their google_id: 
--      UPDATE users SET google_id = 'real-google-id' WHERE email = 'admin@yourcompany.com';
-- 5. Or temporarily disable invitation check in passport.ts for first admin login
-- 6. Admin can now invite other users through /api/admin/invitations

-- =====================================================
-- ALTERNATIVE: Bootstrap without invitation check
-- =====================================================
-- If you want to bootstrap the first admin:
-- 1. Comment out invitation check in passport.ts temporarily
-- 2. Login with Google OAuth
-- 3. Update your role to MANAGER:
--    UPDATE users SET role = 'MANAGER' WHERE email = 'your-email@gmail.com';
-- 4. Re-enable invitation check in passport.ts
-- 5. Now you can invite others
