import { auth } from '@repo/auth/server';
import { database } from '@repo/database';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const createChatSchema = z.object({
  title: z.string().min(1).max(100),
  n8nWorkflowId: z.string().optional(),
  agentConfig: z.record(z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get or create user
    let user = await database.user.findUnique({
      where: { clerkId: userId }
    });

    if (!user) {
      const { email, firstName, lastName, imageUrl } = await auth();
      user = await database.user.create({
        data: {
          clerkId: userId,
          email: email || '',
          name: firstName && lastName ? `${firstName} ${lastName}` : firstName || '',
          avatar: imageUrl || undefined,
        }
      });
    }

    const body = await request.json();
    const validatedData = createChatSchema.parse(body);

    // Create new chat
    const chat = await database.chat.create({
      data: {
        title: validatedData.title,
        userId: user.id,
        n8nWorkflowId: validatedData.n8nWorkflowId,
        agentConfig: validatedData.agentConfig,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    return NextResponse.json(chat);
  } catch (error) {
    console.error('Error creating chat:', error);
    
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

export async function GET() {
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

    // Get user's chats
    const chats = await database.chat.findMany({
      where: { userId: user.id },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return NextResponse.json(chats);
  } catch (error) {
    console.error('Error fetching chats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}