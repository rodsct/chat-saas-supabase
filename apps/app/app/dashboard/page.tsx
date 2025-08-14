import { getCurrentUser, createClient } from '@repo/supabase/server';
import { redirect } from 'next/navigation';
import { Button } from '@repo/design-system/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/design-system/components/ui/card';
import { MessageSquare, User, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardPage() {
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
    // If user doesn't exist in our database, create them
    const { data: newUser } = await supabase
      .from('users')
      .insert({
        auth_id: supabaseUser.id,
        email: supabaseUser.email,
        name: supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name,
        avatar: supabaseUser.user_metadata?.avatar_url
      })
      .select()
      .single();
    
    if (!newUser) {
      redirect('/sign-in');
    }
  }

  const userProfile = user || {
    name: supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name,
    email: supabaseUser.email,
    subscription_plan: 'free',
    subscription_status: 'active',
    used_messages: 0,
    message_quota: 50
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">
              Welcome back{userProfile.name ? `, ${userProfile.name}` : ''}!
            </h1>
            <p className="text-muted-foreground">
              Ready to start your AI-powered conversations?
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <form action="/auth/signout" method="post">
              <Button variant="ghost" size="sm" type="submit">
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </form>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize">{userProfile.subscription_plan}</div>
              <p className="text-xs text-muted-foreground">
                Status: {userProfile.subscription_status}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Messages Used</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {userProfile.used_messages}/{userProfile.message_quota}
              </div>
              <div className="w-full bg-muted rounded-full h-2 mt-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300" 
                  style={{ 
                    width: `${Math.min((userProfile.used_messages / userProfile.message_quota) * 100, 100)}%` 
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">User Info</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-medium">{userProfile.email}</div>
              <p className="text-xs text-muted-foreground">
                Joined recently
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Action Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Start Chatting</CardTitle>
              <CardDescription>
                Begin a conversation with your AI assistant
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href="/chat">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  New Chat
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Settings</CardTitle>
              <CardDescription>
                Manage your subscription and preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/pricing">
                    View Plans
                  </Link>
                </Button>
                <Button variant="ghost" className="w-full">
                  Account Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}