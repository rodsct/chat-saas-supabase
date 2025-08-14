import { getCurrentUser } from '@repo/supabase/server';
import { createClient } from '@repo/supabase/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Button } from '@repo/design-system/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/design-system/components/ui/card';
import { MessageSquare, Zap, BarChart3, Settings } from 'lucide-react';
import Link from 'next/link';

const title = 'AI Chat Assistant';
const description = 'Intelligent conversations powered by n8n workflows';

export const metadata: Metadata = {
  title,
  description,
};

const Dashboard = async () => {
  const supabaseUser = await getCurrentUser();

  if (!supabaseUser) {
    redirect('/sign-in');
  }

  const supabase = await createClient();

  // Get user profile from our database
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('auth_id', supabaseUser.id)
    .single();

  if (!user) {
    redirect('/sign-in');
  }

  // Get user's chat statistics
  const { count: chatCount } = await supabase
    .from('chats')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id);

  const { count: messageCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id);

  const quotaPercentage = user.message_quota > 0 ? (user.used_messages / user.message_quota) * 100 : 0;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Welcome back{user.name ? `, ${user.name}` : ''}!</h1>
        <p className="text-muted-foreground">
          Ready to continue your AI-powered conversations?
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Chats</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{chatCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              Conversations created
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages Sent</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{messageCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total messages exchanged
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{user.subscription_plan}</div>
            <p className="text-xs text-muted-foreground">
              Subscription status: {user.subscription_status}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Message Quota</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{user.used_messages}/{user.message_quota}</div>
            <div className="w-full bg-muted rounded-full h-2 mt-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300" 
                style={{ width: `${Math.min(quotaPercentage, 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {Math.round(quotaPercentage)}% used this month
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Start chatting or manage your account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full">
              <Link href="/chat">
                <MessageSquare className="mr-2 h-4 w-4" />
                Start New Chat
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/pricing">
                <Zap className="mr-2 h-4 w-4" />
                View Plans & Pricing
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Overview</CardTitle>
            <CardDescription>
              Your subscription and usage details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Plan:</span>
              <span className="text-sm font-medium capitalize">{user.subscription_plan}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Status:</span>
              <span className="text-sm font-medium capitalize">{user.subscription_status}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Messages remaining:</span>
              <span className="text-sm font-medium">{user.message_quota - user.used_messages}</span>
            </div>
            {user.subscription_plan === 'free' && quotaPercentage > 50 && (
              <Button asChild variant="outline" size="sm" className="w-full mt-3">
                <Link href="/pricing">
                  Upgrade to Pro
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
