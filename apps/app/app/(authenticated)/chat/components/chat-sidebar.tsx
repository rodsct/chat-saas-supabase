'use client';

import { Button } from '@repo/design-system/components/ui/button';
import { ScrollArea } from '@repo/design-system/components/ui/scroll-area';
import { Badge } from '@repo/design-system/components/ui/badge';
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  Edit3,
  Crown,
  Zap
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@repo/design-system/lib/utils';

export interface ChatSidebarItem {
  id: string;
  title: string;
  createdAt: Date;
  messageCount: number;
}

interface ChatSidebarProps {
  chats: ChatSidebarItem[];
  activeChat?: string;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat?: (chatId: string) => void;
  onRenameChat?: (chatId: string, newTitle: string) => void;
  userPlan?: {
    name: string;
    messageQuota: number;
    usedMessages: number;
  };
}

export function ChatSidebar({
  chats,
  activeChat,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  userPlan
}: ChatSidebarProps) {
  const [editingChat, setEditingChat] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const handleRename = (chatId: string, currentTitle: string) => {
    setEditingChat(chatId);
    setEditTitle(currentTitle);
  };

  const handleSaveRename = () => {
    if (editingChat && editTitle.trim()) {
      onRenameChat?.(editingChat, editTitle.trim());
    }
    setEditingChat(null);
    setEditTitle('');
  };

  const handleCancelRename = () => {
    setEditingChat(null);
    setEditTitle('');
  };

  const getPlanIcon = (planName: string) => {
    switch (planName.toLowerCase()) {
      case 'pro':
        return <Crown className="h-4 w-4 text-yellow-500" />;
      case 'enterprise':
        return <Zap className="h-4 w-4 text-purple-500" />;
      default:
        return null;
    }
  };

  const quotaPercentage = userPlan 
    ? (userPlan.usedMessages / userPlan.messageQuota) * 100 
    : 0;

  return (
    <div className="flex h-full w-64 flex-col border-r bg-muted/50">
      {/* Header */}
      <div className="border-b p-4">
        <Button onClick={onNewChat} className="w-full" size="sm">
          <Plus className="mr-2 h-4 w-4" />
          New Chat
        </Button>
      </div>

      {/* User Plan Info */}
      {userPlan && (
        <div className="border-b p-4">
          <div className="flex items-center gap-2 mb-2">
            {getPlanIcon(userPlan.name)}
            <span className="text-sm font-medium capitalize">{userPlan.name} Plan</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Messages used</span>
              <span>{userPlan.usedMessages}/{userPlan.messageQuota}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className={cn(
                  "h-full transition-all duration-300",
                  quotaPercentage > 90 ? "bg-destructive" :
                  quotaPercentage > 75 ? "bg-yellow-500" :
                  "bg-primary"
                )}
                style={{ width: `${Math.min(quotaPercentage, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Chat List */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No chats yet</p>
              <p className="text-xs text-muted-foreground">Start a new conversation</p>
            </div>
          ) : (
            <div className="space-y-1">
              {chats.map((chat) => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  isActive={activeChat === chat.id}
                  isEditing={editingChat === chat.id}
                  editTitle={editTitle}
                  onSelect={() => onSelectChat(chat.id)}
                  onEdit={() => handleRename(chat.id, chat.title)}
                  onDelete={() => onDeleteChat?.(chat.id)}
                  onSaveEdit={handleSaveRename}
                  onCancelEdit={handleCancelRename}
                  onEditTitleChange={setEditTitle}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Upgrade Prompt for Free Users */}
      {userPlan?.name === 'free' && quotaPercentage > 80 && (
        <div className="border-t p-4">
          <div className="rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 p-3 text-white">
            <h4 className="text-sm font-medium mb-1">Upgrade to Pro</h4>
            <p className="text-xs opacity-90 mb-2">Get unlimited messages and priority support</p>
            <Button size="sm" variant="secondary" className="w-full">
              Upgrade Now
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

interface ChatItemProps {
  chat: ChatSidebarItem;
  isActive: boolean;
  isEditing: boolean;
  editTitle: string;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onEditTitleChange: (title: string) => void;
}

function ChatItem({
  chat,
  isActive,
  isEditing,
  editTitle,
  onSelect,
  onEdit,
  onDelete,
  onSaveEdit,
  onCancelEdit,
  onEditTitleChange
}: ChatItemProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSaveEdit();
    } else if (e.key === 'Escape') {
      onCancelEdit();
    }
  };

  return (
    <div
      className={cn(
        "group relative rounded-lg p-3 cursor-pointer transition-colors hover:bg-muted",
        isActive && "bg-muted"
      )}
      onClick={!isEditing ? onSelect : undefined}
    >
      {isEditing ? (
        <input
          type="text"
          value={editTitle}
          onChange={(e) => onEditTitleChange(e.target.value)}
          onBlur={onSaveEdit}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent border-none outline-none text-sm font-medium"
          autoFocus
        />
      ) : (
        <>
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium truncate">{chat.title}</h4>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-xs text-muted-foreground">
                  {new Date(chat.createdAt).toLocaleDateString()}
                </p>
                <Badge variant="outline" className="text-xs py-0">
                  {chat.messageCount} messages
                </Badge>
              </div>
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 ml-2">
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
              >
                <Edit3 className="h-3 w-3" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}