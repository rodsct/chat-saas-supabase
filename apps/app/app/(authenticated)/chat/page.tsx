import { auth } from '@repo/auth/server';
import { database } from '@repo/database';
import { notFound, redirect } from 'next/navigation';
import { ChatContainer } from './components/chat-container';

export default async function ChatPage({
  searchParams,
}: {
  searchParams: { chat?: string };
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  // Get or create user in database
  let user = await database.user.findUnique({
    where: { clerkId: userId }
  });

  if (!user) {
    // Create user if doesn't exist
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

  // If no chat is selected and user has chats, redirect to the most recent one
  const chatId = searchParams.chat;
  if (!chatId && chats.length > 0) {
    redirect(`/chat?chat=${chats[0].id}`);
  }

  // If a specific chat is requested, verify it belongs to the user
  let activeChat = null;
  if (chatId) {
    activeChat = chats.find(chat => chat.id === chatId);
    if (!activeChat) {
      notFound();
    }
  }

  return (
    <div className="h-screen flex">
      <ChatContainer 
        user={user}
        chats={chats}
        activeChat={activeChat}
      />
    </div>
  );
}