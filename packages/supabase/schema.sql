-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Create custom types
create type message_role as enum ('user', 'assistant', 'system');

-- Users table
create table users (
  id uuid primary key default uuid_generate_v4(),
  auth_id uuid references auth.users(id) on delete cascade not null unique,
  email text not null unique,
  name text,
  avatar text,
  
  -- Subscription details
  stripe_customer_id text,
  subscription_id text,
  subscription_plan text default 'free' not null,
  subscription_status text default 'inactive' not null,
  message_quota integer default 50 not null,
  used_messages integer default 0 not null,
  quota_reset_date timestamp with time zone default now() not null,
  
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Chats table
create table chats (
  id uuid primary key default uuid_generate_v4(),
  title text default 'New Chat' not null,
  user_id uuid references users(id) on delete cascade not null,
  
  -- N8N workflow configuration
  n8n_workflow_id text,
  agent_config jsonb,
  
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Messages table
create table messages (
  id uuid primary key default uuid_generate_v4(),
  content text not null,
  role message_role not null,
  
  chat_id uuid references chats(id) on delete cascade not null,
  user_id uuid references users(id) on delete cascade not null,
  
  -- N8N integration
  n8n_execution_id text,
  metadata jsonb,
  
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Subscription plans table
create table subscription_plans (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  stripe_id text not null unique,
  price integer not null, -- Price in cents
  message_quota integer not null,
  features jsonb not null,
  
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Usage logs table
create table usage_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade not null,
  chat_id uuid references chats(id) on delete set null,
  action text not null,
  metadata jsonb,
  
  created_at timestamp with time zone default now() not null
);

-- Create indexes for better performance
create index users_auth_id_idx on users(auth_id);
create index users_email_idx on users(email);
create index users_stripe_customer_id_idx on users(stripe_customer_id);

create index chats_user_id_idx on chats(user_id);
create index chats_updated_at_idx on chats(updated_at desc);

create index messages_chat_id_idx on messages(chat_id);
create index messages_user_id_idx on messages(user_id);
create index messages_created_at_idx on messages(created_at desc);

create index usage_logs_user_id_idx on usage_logs(user_id);
create index usage_logs_created_at_idx on usage_logs(created_at desc);

-- Enable Row Level Security (RLS)
alter table users enable row level security;
alter table chats enable row level security;
alter table messages enable row level security;
alter table usage_logs enable row level security;

-- Create RLS policies

-- Users can only see and modify their own data
create policy "Users can view own profile" on users
  for select using (auth.uid() = auth_id);

create policy "Users can update own profile" on users
  for update using (auth.uid() = auth_id);

-- Users can only see their own chats
create policy "Users can view own chats" on chats
  for select using (exists (
    select 1 from users where users.id = chats.user_id and users.auth_id = auth.uid()
  ));

create policy "Users can insert own chats" on chats
  for insert with check (exists (
    select 1 from users where users.id = chats.user_id and users.auth_id = auth.uid()
  ));

create policy "Users can update own chats" on chats
  for update using (exists (
    select 1 from users where users.id = chats.user_id and users.auth_id = auth.uid()
  ));

create policy "Users can delete own chats" on chats
  for delete using (exists (
    select 1 from users where users.id = chats.user_id and users.auth_id = auth.uid()
  ));

-- Users can only see messages from their own chats
create policy "Users can view own messages" on messages
  for select using (exists (
    select 1 from users where users.id = messages.user_id and users.auth_id = auth.uid()
  ));

create policy "Users can insert own messages" on messages
  for insert with check (exists (
    select 1 from users where users.id = messages.user_id and users.auth_id = auth.uid()
  ));

-- Users can only see their own usage logs
create policy "Users can view own usage logs" on usage_logs
  for select using (exists (
    select 1 from users where users.id = usage_logs.user_id and users.auth_id = auth.uid()
  ));

create policy "Users can insert own usage logs" on usage_logs
  for insert with check (exists (
    select 1 from users where users.id = usage_logs.user_id and users.auth_id = auth.uid()
  ));

-- Subscription plans are readable by everyone (for pricing page)
create policy "Anyone can view subscription plans" on subscription_plans
  for select using (true);

-- Create trigger to update updated_at columns
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_users_updated_at before update on users
  for each row execute function update_updated_at_column();

create trigger update_chats_updated_at before update on chats
  for each row execute function update_updated_at_column();

create trigger update_messages_updated_at before update on messages
  for each row execute function update_updated_at_column();

-- Function to create user automatically when they sign up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (auth_id, email, name, avatar)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create user profile on signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Insert default subscription plans
insert into subscription_plans (name, stripe_id, price, message_quota, features) values
  ('free', 'free_plan', 0, 50, '["50 messages per month", "Basic AI assistant", "Community support"]'::jsonb),
  ('pro', 'price_pro_example', 1999, 1000, '["1,000 messages per month", "Advanced AI assistant", "Priority support", "Chat history export", "Custom AI workflows"]'::jsonb),
  ('enterprise', 'price_enterprise_example', 4999, 10000, '["10,000 messages per month", "Premium AI assistant", "24/7 support", "Team collaboration", "Advanced analytics", "Custom integrations", "Dedicated n8n workflows"]'::jsonb)
on conflict (stripe_id) do nothing;