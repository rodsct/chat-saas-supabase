import { Button } from '@repo/design-system/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@repo/design-system/components/ui/card';
import { Badge } from '@repo/design-system/components/ui/badge';
import { Check, Zap, Crown, Star } from 'lucide-react';
import { PricingCard } from './components/pricing-card';

async function getSubscriptionPlans() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/subscription/plans`, {
      cache: 'revalidate',
      next: { revalidate: 3600 } // Revalidate every hour
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch plans');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching plans:', error);
    // Return default plans if API fails
    return [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        messageQuota: 50,
        features: [
          '50 messages per month',
          'Basic AI assistant',
          'Community support'
        ],
        stripePriceId: null,
        popular: false
      },
      {
        id: 'pro',
        name: 'Pro',
        price: 1999,
        messageQuota: 1000,
        features: [
          '1,000 messages per month',
          'Advanced AI assistant',
          'Priority support',
          'Chat history export',
          'Custom AI workflows'
        ],
        stripePriceId: process.env.STRIPE_PRO_PRICE_ID,
        popular: true
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        price: 4999,
        messageQuota: 10000,
        features: [
          '10,000 messages per month',
          'Premium AI assistant',
          '24/7 support',
          'Team collaboration',
          'Advanced analytics',
          'Custom integrations',
          'Dedicated n8n workflows'
        ],
        stripePriceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
        popular: false
      }
    ];
  }
}

export default async function PricingPage() {
  const plans = await getSubscriptionPlans();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Choose Your Plan</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Unlock the full potential of AI-powered conversations with our flexible pricing plans.
          Powered by advanced n8n workflows for intelligent responses.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {plans.map((plan) => (
          <PricingCard key={plan.id} plan={plan} />
        ))}
      </div>

      <div className="mt-16 text-center">
        <h2 className="text-2xl font-semibold mb-4">Frequently Asked Questions</h2>
        <div className="max-w-3xl mx-auto space-y-4 text-left">
          <div className="border rounded-lg p-4">
            <h3 className="font-medium mb-2">How does the message quota work?</h3>
            <p className="text-muted-foreground">
              Your message quota resets monthly. Each message you send to the AI counts towards your limit.
              AI responses don't count against your quota.
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <h3 className="font-medium mb-2">What's included in the n8n integration?</h3>
            <p className="text-muted-foreground">
              Our AI assistant runs on n8n workflows, providing intelligent responses, data processing,
              and integration with various external services based on your subscription plan.
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <h3 className="font-medium mb-2">Can I change my plan anytime?</h3>
            <p className="text-muted-foreground">
              Yes! You can upgrade or downgrade your plan at any time. Changes will be prorated
              and reflected in your next billing cycle.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}