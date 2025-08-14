import { env } from '@/env';
import { analytics } from '@repo/analytics/posthog/server';
import { clerkClient } from '@repo/auth/server';
import { database } from '@repo/database';
import { parseError } from '@repo/observability/error';
import { log } from '@repo/observability/log';
import { stripe } from '@repo/payments';
import type { Stripe } from '@repo/payments';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

// Plan configurations
const PLAN_CONFIGS = {
  [process.env.STRIPE_PRO_PRICE_ID || '']: {
    plan: 'pro',
    messageQuota: 1000,
  },
  [process.env.STRIPE_ENTERPRISE_PRICE_ID || '']: {
    plan: 'enterprise',
    messageQuota: 10000,
  },
};

const getUserFromCustomerId = async (customerId: string) => {
  // First try to find user in our database
  const dbUser = await database.user.findFirst({
    where: { stripeCustomerId: customerId }
  });

  if (dbUser) {
    return { id: dbUser.clerkId, databaseUser: dbUser };
  }

  // Fallback to Clerk if not found in database
  const clerk = await clerkClient();
  const users = await clerk.users.getUserList();

  const user = users.data.find(
    (user) => user.privateMetadata.stripeCustomerId === customerId
  );

  return user ? { id: user.id, databaseUser: null } : null;
};

const handleCheckoutSessionCompleted = async (
  data: Stripe.Checkout.Session
) => {
  if (!data.customer || data.mode !== 'subscription') {
    return;
  }

  const customerId =
    typeof data.customer === 'string' ? data.customer : data.customer.id;
  const userResult = await getUserFromCustomerId(customerId);

  if (!userResult) {
    log.error(`User not found for customer ${customerId}`);
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(data.subscription as string);
  const priceId = subscription.items.data[0]?.price.id;
  const planConfig = PLAN_CONFIGS[priceId || ''];

  if (!planConfig) {
    log.error(`Unknown price ID: ${priceId}`);
    return;
  }

  // Reset message quota and date for new subscription
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  nextMonth.setDate(1);
  nextMonth.setHours(0, 0, 0, 0);

  // Update user in database
  if (userResult.databaseUser) {
    await database.user.update({
      where: { id: userResult.databaseUser.id },
      data: {
        subscriptionId: subscription.id,
        stripeCustomerId: customerId,
        subscriptionPlan: planConfig.plan,
        subscriptionStatus: subscription.status,
        messageQuota: planConfig.messageQuota,
        usedMessages: 0, // Reset on new subscription
        quotaResetDate: nextMonth,
      },
    });
  } else {
    // Find by Clerk ID and update
    const dbUser = await database.user.findFirst({
      where: { clerkId: userResult.id }
    });

    if (dbUser) {
      await database.user.update({
        where: { id: dbUser.id },
        data: {
          subscriptionId: subscription.id,
          stripeCustomerId: customerId,
          subscriptionPlan: planConfig.plan,
          subscriptionStatus: subscription.status,
          messageQuota: planConfig.messageQuota,
          usedMessages: 0,
          quotaResetDate: nextMonth,
        },
      });
    }
  }

  analytics.capture({
    event: 'User Subscribed',
    distinctId: userResult.id,
    properties: {
      plan: planConfig.plan,
      priceId,
    },
  });

  log.info(`Subscription created for user ${userResult.id}: ${planConfig.plan}`);
};

const handleSubscriptionUpdated = async (subscription: Stripe.Subscription) => {
  const userResult = await getUserFromCustomerId(subscription.customer as string);

  if (!userResult) {
    log.error(`User not found for subscription ${subscription.id}`);
    return;
  }

  const priceId = subscription.items.data[0]?.price.id;
  const planConfig = PLAN_CONFIGS[priceId || ''];

  if (!planConfig) {
    log.error(`Unknown price ID: ${priceId}`);
    return;
  }

  // Find user in database and update
  const dbUser = userResult.databaseUser || await database.user.findFirst({
    where: { clerkId: userResult.id }
  });

  if (dbUser) {
    await database.user.update({
      where: { id: dbUser.id },
      data: {
        subscriptionPlan: planConfig.plan,
        subscriptionStatus: subscription.status,
        messageQuota: planConfig.messageQuota,
        // Don't reset usedMessages on plan change mid-cycle
      },
    });

    log.info(`Subscription updated for user ${userResult.id}: ${planConfig.plan}`);
  }
};

const handleSubscriptionCanceled = async (subscription: Stripe.Subscription) => {
  const userResult = await getUserFromCustomerId(subscription.customer as string);

  if (!userResult) {
    log.error(`User not found for subscription ${subscription.id}`);
    return;
  }

  // Find user in database and downgrade to free
  const dbUser = userResult.databaseUser || await database.user.findFirst({
    where: { clerkId: userResult.id }
  });

  if (dbUser) {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(0, 0, 0, 0);

    await database.user.update({
      where: { id: dbUser.id },
      data: {
        subscriptionId: null,
        subscriptionPlan: 'free',
        subscriptionStatus: 'inactive',
        messageQuota: 50, // Free plan quota
        usedMessages: Math.min(dbUser.usedMessages, 50), // Cap at free limit
        quotaResetDate: nextMonth,
      },
    });

    analytics.capture({
      event: 'User Unsubscribed',
      distinctId: userResult.id,
    });

    log.info(`Subscription canceled for user ${userResult.id}, downgraded to free`);
  }
};

const handlePaymentSucceeded = async (invoice: Stripe.Invoice) => {
  if (!invoice.subscription) return;

  const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
  const userResult = await getUserFromCustomerId(subscription.customer as string);

  if (!userResult) {
    log.error(`User not found for subscription ${subscription.id}`);
    return;
  }

  const dbUser = userResult.databaseUser || await database.user.findFirst({
    where: { clerkId: userResult.id }
  });

  if (dbUser) {
    // Reset message quota for new billing period
    if (invoice.billing_reason === 'subscription_cycle') {
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      nextMonth.setDate(1);
      nextMonth.setHours(0, 0, 0, 0);

      await database.user.update({
        where: { id: dbUser.id },
        data: {
          subscriptionStatus: 'active',
          usedMessages: 0, // Reset for new billing cycle
          quotaResetDate: nextMonth,
        },
      });

      log.info(`Payment succeeded and quota reset for user ${userResult.id}`);
    } else {
      await database.user.update({
        where: { id: dbUser.id },
        data: {
          subscriptionStatus: 'active',
        },
      });
    }
  }
};

const handlePaymentFailed = async (invoice: Stripe.Invoice) => {
  if (!invoice.subscription) return;

  const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
  const userResult = await getUserFromCustomerId(subscription.customer as string);

  if (!userResult) {
    log.error(`User not found for subscription ${subscription.id}`);
    return;
  }

  const dbUser = userResult.databaseUser || await database.user.findFirst({
    where: { clerkId: userResult.id }
  });

  if (dbUser) {
    await database.user.update({
      where: { id: dbUser.id },
      data: {
        subscriptionStatus: 'past_due',
      },
    });

    log.info(`Payment failed for user ${userResult.id}, status set to past_due`);
  }
};

const handleSubscriptionScheduleCanceled = async (
  data: Stripe.SubscriptionSchedule
) => {
  if (!data.customer) {
    return;
  }

  const customerId =
    typeof data.customer === 'string' ? data.customer : data.customer.id;
  const userResult = await getUserFromCustomerId(customerId);

  if (!userResult) {
    return;
  }

  analytics.capture({
    event: 'User Unsubscribed',
    distinctId: userResult.id,
  });
};

export const POST = async (request: Request): Promise<Response> => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ message: 'Not configured', ok: false });
  }

  try {
    const body = await request.text();
    const headerPayload = await headers();
    const signature = headerPayload.get('stripe-signature');

    if (!signature) {
      throw new Error('missing stripe-signature header');
    }

    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );

    switch (event.type) {
      case 'checkout.session.completed': {
        await handleCheckoutSessionCompleted(event.data.object);
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        await handleSubscriptionUpdated(event.data.object);
        break;
      }
      case 'customer.subscription.deleted': {
        await handleSubscriptionCanceled(event.data.object);
        break;
      }
      case 'invoice.payment_succeeded': {
        await handlePaymentSucceeded(event.data.object);
        break;
      }
      case 'invoice.payment_failed': {
        await handlePaymentFailed(event.data.object);
        break;
      }
      case 'subscription_schedule.canceled': {
        await handleSubscriptionScheduleCanceled(event.data.object);
        break;
      }
      default: {
        log.warn(`Unhandled event type ${event.type}`);
      }
    }

    await analytics.shutdown();

    return NextResponse.json({ result: event, ok: true });
  } catch (error) {
    const message = parseError(error);

    log.error(message);

    return NextResponse.json(
      {
        message: 'something went wrong',
        ok: false,
      },
      { status: 500 }
    );
  }
};
