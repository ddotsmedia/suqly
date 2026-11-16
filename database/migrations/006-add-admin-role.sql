-- Add admin and moderator roles to user_role enum
ALTER TYPE user_role ADD VALUE 'admin' BEFORE 'buyer';
ALTER TYPE user_role ADD VALUE 'moderator' BEFORE 'buyer';

-- Create admin user with secure password hash
-- No usable password: a published default password was removed. Give a real, registered
-- account the role instead: node backend/dist/scripts/make-admin.js <email> admin (see docs/admin-panel.md).
INSERT INTO users (
  username,
  email,
  phone,
  password_hash,
  display_name,
  role,
  email_verified,
  phone_verified,
  terms_accepted,
  privacy_accepted,
  created_at
) VALUES (
  'admin',
  'admin@suqly.com',
  '+971501234567',
  '!disabled-set-a-password-with-scripts-make-admin',
  'Admin User',
  'admin',
  TRUE,
  TRUE,
  TRUE,
  TRUE,
  NOW()
) ON CONFLICT (email) DO NOTHING;

-- Create moderator user (for testing)
-- No usable password: a published default password was removed. Give a real, registered
-- account the role instead: node backend/dist/scripts/make-admin.js <email> admin (see docs/admin-panel.md).
INSERT INTO users (
  username,
  email,
  phone,
  password_hash,
  display_name,
  role,
  email_verified,
  phone_verified,
  terms_accepted,
  privacy_accepted,
  created_at
) VALUES (
  'moderator',
  'moderator@suqly.com',
  '+971501234568',
  '!disabled-set-a-password-with-scripts-make-admin',
  'Moderator User',
  'moderator',
  TRUE,
  TRUE,
  TRUE,
  TRUE,
  NOW()
) ON CONFLICT (email) DO NOTHING;
