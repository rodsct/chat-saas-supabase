import { database } from '@repo/database';
import { stripe } from '@repo/payments';
import { NextResponse } from 'next/server';

// Predefined subscription plans
const SUBSCRIPTION_PLANS = [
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
    price: 1999, // $19.99 in cents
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
    price: 4999, // $49.99 in cents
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

export async function GET() {
  try {
    // Get plans from database if they exist, otherwise use predefined ones
    const dbPlans = await database.subscriptionPlan.findMany({
      orderBy: { price: 'asc' }
    });

    if (dbPlans.length > 0) {
      // Return plans from database
      return NextResponse.json(
        dbPlans.map(plan => ({
          id: plan.id,
          name: plan.name,
          price: plan.price,
          messageQuota: plan.messageQuota,
          features: plan.features,
          stripePriceId: plan.stripeId,
          popular: plan.name.toLowerCase() === 'pro'
        }))
      );
    }

    // Validate Stripe price IDs exist
    const validatedPlans = await Promise.all(
      SUBSCRIPTION_PLANS.map(async (plan) => {
        if (plan.stripePriceId) {
          try {
            await stripe.prices.retrieve(plan.stripePriceId);
            return plan;
          } catch (error) {
            console.warn(`Stripe price ID ${plan.stripePriceId} not found for plan ${plan.name}`);
            return { ...plan, stripePriceId: null };
          }
        }
        return plan;
      })
    );

    return NextResponse.json(validatedPlans);
  } catch (error) {
    console.error('Error fetching subscription plans:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    // Initialize subscription plans in database
    const existingPlans = await database.subscriptionPlan.findMany();
    
    if (existingPlans.length > 0) {
      return NextResponse.json({ message: 'Plans already initialized' });
    }

    const createdPlans = await Promise.all(
      SUBSCRIPTION_PLANS.filter(plan => plan.stripePriceId).map(plan =>
        database.subscriptionPlan.create({
          data: {
            name: plan.name.toLowerCase(),
            stripeId: plan.stripePriceId!,
            price: plan.price,
            messageQuota: plan.messageQuota,
            features: plan.features
          }
        })
      )
    );

    return NextResponse.json({ 
      message: 'Plans initialized successfully',
      plans: createdPlans
    });
  } catch (error) {
    console.error('Error initializing subscription plans:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}