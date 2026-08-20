insert into public.industries (name, slug) values
  ('Retail', 'retail'),
  ('Hospitality', 'hospitality'),
  ('Information Technology', 'information-technology'),
  ('Administration', 'administration'),
  ('Marketing', 'marketing'),
  ('Finance', 'finance'),
  ('Healthcare', 'healthcare'),
  ('Education', 'education')
on conflict (slug) do nothing;

insert into public.skills (name, slug) values
  ('Customer Service', 'customer-service'),
  ('Sales', 'sales'),
  ('Information Technology', 'information-technology'),
  ('Administrative Support', 'administrative-support'),
  ('Marketing', 'marketing'),
  ('Finance', 'finance'),
  ('Design', 'design'),
  ('Writing', 'writing'),
  ('Communication', 'communication'),
  ('Teamwork', 'teamwork'),
  ('Hospitality', 'hospitality'),
  ('Cash Handling', 'cash-handling'),
  ('Microsoft Office', 'microsoft-office'),
  ('Social Media', 'social-media'),
  ('Problem Solving', 'problem-solving')
on conflict (slug) do nothing;
