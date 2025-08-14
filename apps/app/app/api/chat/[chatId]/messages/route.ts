import { auth } from '@repo/auth/server';
import { database } from '@repo/database';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const createMessageSchema = z.object({
  content: z.string().min(1).max(10000),
  role: z.enum(['user', 'assistant', 'system']),
  metadata: z.record(z.any()).optional(),
});

// Check if user has available quota
async function checkUserQuota(userId: string) {
  const user = await database.user.findUnique({
    where: { clerkId: userId }
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Check if quota needs to be reset (monthly)
  const now = new Date();
  const quotaResetDate = new Date(user.quotaResetDate);
  
  if (now > quotaResetDate) {
    // Reset quota
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(0, 0, 0, 0);

    await database.user.update({
      where: { id: user.id },
      data: {
        usedMessages: 0,
        quotaResetDate: nextMonth
      }
    });

    return { ...user, usedMessages: 0 };
  }

  return user;
}

// Call N8N webhook to process the message
async function processMessageWithN8N(
  message: string,
  chatId: string,
  user: any,
  chat: any,
  previousMessages: any[] = []
) {
  const { n8nClient } = await import('@repo/n8n');
  
  if (!n8nClient.isConfigured()) {
    console.warn('N8N not configured, skipping AI processing');
    return {
      content: 'AI processing is currently unavailable. Please check the configuration.',
      metadata: { error: 'N8N not configured' }
    };
  }

  try {
    const result = await n8nClient.processMessage({
      message,
      chatId,
      userId: user.id,
      workflowId: chat.n8nWorkflowId,
      timestamp: new Date().toISOString(),
      context: {
        previousMessages: previousMessages.slice(-5).map(msg => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.createdAt.toISOString()
        })),
        userProfile: {
          id: user.id,
          name: user.name,
          subscriptionPlan: user.subscriptionPlan
        }
      }
    });
    
    return {
      content: result.response,
      metadata: {
        n8nExecutionId: result.executionId,
        processingTime: result.processingTime,
        tokensUsed: result.tokensUsed,
        ...result.metadata
      }
    };
  } catch (error) {
    console.error('Error calling N8N webhook:', error);
    
    return {
      content: 'I apologize, but I\'m experiencing technical difficulties. Please try again in a moment.',
      metadata: { 
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      }
    };
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { chatId: string } }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check user quota
    const user = await checkUserQuota(userId);

    if (user.usedMessages >= user.messageQuota) {
      return NextResponse.json(
        { error: 'Message quota exceeded' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const validatedData = createMessageSchema.parse(body);

    // Verify chat belongs to user and get previous messages for context
    const chat = await database.chat.findFirst({
      where: {
        id: params.chatId,
        userId: user.id
      },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 10 // Get last 10 messages for context
        }
      }
    });

    if (!chat) {
      return NextResponse.json(
        { error: 'Chat not found' },
        { status: 404 }
      );
    }

    // Create user message
    const userMessage = await database.message.create({
      data: {
        content: validatedData.content,
        role: validatedData.role,
        chatId: params.chatId,
        userId: user.id,
        metadata: validatedData.metadata,
      }
    });

    // Update user message count and chat updated time
    await Promise.all([
      database.user.update({
        where: { id: user.id },
        data: { usedMessages: { increment: 1 } }
      }),
      database.chat.update({
        where: { id: params.chatId },
        data: { updatedAt: new Date() }
      })
    ]);

    // Log usage
    await database.usageLog.create({
      data: {
        userId: user.id,
        chatId: params.chatId,
        action: 'message_sent',
        metadata: {
          messageRole: validatedData.role,
          messageLength: validatedData.content.length
        }
      }
    });

    // If it's a user message, process with AI
    if (validatedData.role === 'user') {
      // Process message with N8N
      const aiResponse = await processMessageWithN8N(
        validatedData.content,
        params.chatId,
        user,
        chat,
        chat.messages.reverse() // Reverse to get chronological order
      );

      // Create AI response message
      const aiMessage = await database.message.create({
        data: {
          content: aiResponse.content,
          role: 'assistant',
          chatId: params.chatId,
          userId: user.id,
          metadata: aiResponse.metadata,
          n8nExecutionId: aiResponse.metadata?.n8nExecutionId,
        }
      });

      // Log AI response
      await database.usageLog.create({
        data: {
          userId: user.id,
          chatId: params.chatId,
          action: 'ai_response_generated',
          metadata: {
            n8nExecutionId: aiResponse.metadata?.n8nExecutionId,
            processingTime: aiResponse.metadata?.processingTime,
            tokensUsed: aiResponse.metadata?.tokensUsed,
          }
        }
      });

      return NextResponse.json({
        userMessage,
        aiMessage,
        remainingQuota: user.messageQuota - user.usedMessages - 1
      });
    }

    return NextResponse.json({
      message: userMessage,
      remainingQuota: user.messageQuota - user.usedMessages - 1
    });

  } catch (error) {
    console.error('Error creating message:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { chatId: string } }
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user
    const user = await database.user.findUnique({
      where: { clerkId: userId }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Verify chat belongs to user and get messages
    const chat = await database.chat.findFirst({
      where: {
        id: params.chatId,
        userId: user.id
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!chat) {
      return NextResponse.json(
        { error: 'Chat not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(chat.messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}