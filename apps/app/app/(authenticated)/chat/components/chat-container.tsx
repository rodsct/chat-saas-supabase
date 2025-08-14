'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ChatInterface, type Chat as ChatType } from './chat-interface';
import { ChatSidebar, type ChatSidebarItem } from './chat-sidebar';
import { Button } from '@repo/design-system/components/ui/button';
import { MessageSquare, Settings } from 'lucide-react';

interface User {
  id: string;
  clerkId: string;
  email: string;
  name: string | null;
  avatar: string | null;
  subscriptionPlan: string;
  subscriptionStatus: string;
  messageQuota: number;
  usedMessages: number;
  quotaResetDate: Date;
}

interface ChatWithMessages {
  id: string;
  title: string;
  userId: string;
  n8nWorkflowId: string | null;
  agentConfig: any;
  createdAt: Date;
  updatedAt: Date;
  messages: Array<{
    id: string;
    content: string;
    role: 'user' | 'assistant' | 'system';
    createdAt: Date;
    metadata: any;
  }>;
}

interface ChatContainerProps {
  user: User;
  chats: ChatWithMessages[];
  activeChat: ChatWithMessages | null;
}

export function ChatContainer({ user, chats, activeChat }: ChatContainerProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const sidebarChats: ChatSidebarItem[] = chats.map(chat => ({
    id: chat.id,
    title: chat.title,
    createdAt: chat.createdAt,
    messageCount: chat.messages.length
  }));

  const handleSelectChat = useCallback((chatId: string) => {
    router.push(`/chat?chat=${chatId}`);
  }, [router]);

  const handleNewChat = useCallback(async () => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: 'New Chat'
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create chat');
      }

      const newChat = await response.json();
      router.push(`/chat?chat=${newChat.id}`);
    } catch (error) {
      console.error('Error creating new chat:', error);
    }
  }, [router]);

  const handleDeleteChat = useCallback(async (chatId: string) => {
    if (!confirm('Are you sure you want to delete this chat?')) {
      return;
    }

    try {
      const response = await fetch(`/api/chat/${chatId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete chat');
      }

      // If we're deleting the active chat, redirect to chat list
      if (activeChat?.id === chatId) {
        router.push('/chat');
      } else {
        // Refresh the page to update the sidebar
        router.refresh();
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  }, [activeChat, router]);

  const handleRenameChat = useCallback(async (chatId: string, newTitle: string) => {
    try {
      const response = await fetch(`/api/chat/${chatId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newTitle
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to rename chat');
      }

      // Refresh the page to update the sidebar
      router.refresh();
    } catch (error) {
      console.error('Error renaming chat:', error);
    }
  }, [router]);

  const handleSendMessage = useCallback(async (content: string) => {
    if (!activeChat) return;

    setIsLoading(true);

    try {
      const response = await fetch(`/api/chat/${activeChat.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          role: 'user'
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Message quota exceeded. Please upgrade your plan.');
        }
        throw new Error('Failed to send message');
      }

      // Refresh to show new messages
      router.refresh();
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [activeChat, router]);

  const userPlan = {
    name: user.subscriptionPlan,
    messageQuota: user.messageQuota,
    usedMessages: user.usedMessages
  };

  const userQuota = {
    used: user.usedMessages,
    total: user.messageQuota
  };

  if (!activeChat) {
    return (
      <div className="flex h-full">
        <ChatSidebar
          chats={sidebarChats}
          onSelectChat={handleSelectChat}
          onNewChat={handleNewChat}
          onDeleteChat={handleDeleteChat}
          onRenameChat={handleRenameChat}
          userPlan={userPlan}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Welcome to AI Chat</h2>
            <p className="text-muted-foreground mb-6">
              Start a new conversation with our AI assistant powered by n8n
            </p>
            <div className="space-y-2">
              <Button onClick={handleNewChat} size="lg">
                <MessageSquare className="mr-2 h-5 w-5" />
                Start New Chat
              </Button>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Settings className="h-4 w-4" />
                <span>
                  {user.usedMessages}/{user.messageQuota} messages used this month
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Convert database chat to component format
  const chatForInterface: ChatType = {
    id: activeChat.id,
    title: activeChat.title,
    messages: activeChat.messages.map(msg => ({
      id: msg.id,
      content: msg.content,
      role: msg.role,
      createdAt: msg.createdAt,
      metadata: msg.metadata
    })),
    createdAt: activeChat.createdAt,
    updatedAt: activeChat.updatedAt
  };

  return (
    <div className="flex h-full">
      <ChatSidebar
        chats={sidebarChats}
        activeChat={activeChat.id}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        userPlan={userPlan}
      />
      <div className="flex-1">
        <ChatInterface
          chat={chatForInterface}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          userQuota={userQuota}
        />
      </div>
    </div>
  );
}