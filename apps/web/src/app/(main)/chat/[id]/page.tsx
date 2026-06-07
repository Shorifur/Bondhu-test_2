'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, Phone, Video, Send, Mic, ImageIcon, DollarSign, MessageCircle } from 'lucide-react';
import { chatService, getParticipantProfile } from '@/services/chat.service';
import { useAuthStore } from '@/stores/authStore';
import { useChatStore } from '@/stores/chatStore';
import { useUIStore } from '@/stores/uiStore';
import { useWebSocketContext } from '@/components/providers/WebSocketProvider';
import { formatTimeAgo, cn } from '@/lib/utils';
import type { DirectMessage, Conversation } from '@bondhu/shared-types';

function ChatHeaderSkeleton() {
  return (
    <>
      <div className="w-9 h-9 rounded-full bg-[#F5F2FF] border border-border animate-pulse" />
      <div className="flex-1 min-w-0 space-y-2 animate-pulse">
        <div className="h-3.5 bg-[#F5F2FF] rounded w-32" />
        <div className="h-3 bg-[#F5F2FF] rounded w-20" />
      </div>
    </>
  );
}

function MessagesSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="flex justify-start">
        <div className="w-48 h-10 bg-[#F5F2FF] rounded-2xl rounded-bl-sm" />
      </div>
      <div className="flex justify-end">
        <div className="w-56 h-16 bg-[#E1F5EE] rounded-2xl rounded-br-sm" />
      </div>
      <div className="flex justify-start">
        <div className="w-40 h-10 bg-[#F5F2FF] rounded-2xl rounded-bl-sm" />
      </div>
      <div className="flex justify-end">
        <div className="w-32 h-10 bg-[#E1F5EE] rounded-2xl rounded-br-sm" />
      </div>
    </div>
  );
}

function EmptyMessagesState() {
  return (
    <div className="h-full min-h-[360px] flex flex-col items-center justify-center px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-bondhu-green/10 flex items-center justify-center mb-4">
        <MessageCircle className="w-7 h-7 text-bondhu-green" />
      </div>
      <h2 className="text-base font-bold text-foreground">No messages yet</h2>
      <p className="text-sm text-muted-foreground mt-1 max-w-xs">
        Send the first message to start this conversation.
      </p>
    </div>
  );
}

function mergeMessages(queryMessages: DirectMessage[] = [], liveMessages: DirectMessage[] = []) {
  const byId = new Map<string, DirectMessage>();

  for (const message of queryMessages) {
    byId.set(message.id, message);
  }

  for (const message of liveMessages) {
    byId.set(message.id, message);
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export default function ChatWindowPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.id as string;
  const { user } = useAuthStore();
  const openSheet = useUIStore((s) => s.openSheet);
  const { isConnected, sendMessage: wsSendMessage, startTyping, stopTyping, joinConversation, leaveConversation } = useWebSocketContext();
  const [content, setContent] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();

  const { data: conversation, isLoading: conversationLoading } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () => chatService.getConversation(conversationId).then((r) => r.data as Conversation),
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => chatService.getMessages(conversationId, 1, 50).then((r) => r.data?.data || []),
  });

  const liveMessages = useChatStore((s) => s.messages[conversationId] || []);
  const typingUsers = useChatStore((s) => s.typingUsers[conversationId] || []);
  const setMessages = useChatStore((s) => s.setMessages);
  const displayMessages = useMemo(
    () => mergeMessages(messages, liveMessages),
    [messages, liveMessages],
  );

  useEffect(() => {
    if (messages) {
      setMessages(conversationId, messages);
    }
  }, [conversationId, messages, setMessages]);

  const sendMessageMutation = useMutation({
    mutationFn: async () => {
      if (isConnected) {
        wsSendMessage(conversationId, content, 'TEXT');
      } else {
        await chatService.sendMessage(conversationId, { content, type: 'TEXT' });
      }
    },
    onSuccess: () => {
      setContent('');
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const { mutate: markRead } = useMutation({
    mutationFn: () => chatService.markRead(conversationId),
  });

  useEffect(() => {
    joinConversation(conversationId);
    markRead();
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    return () => {
      leaveConversation(conversationId);
    };
  }, [conversationId, joinConversation, leaveConversation, markRead]);

  const handleInputChange = (value: string) => {
    setContent(value);
    startTyping(conversationId);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => stopTyping(conversationId), 2000);
  };

  const otherUser = conversation?.participants?.find((p) => p.userId !== user?.id);
  const profile = getParticipantProfile(otherUser);

  return (
    <div className="fixed inset-0 z-40 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 h-14 border-b glass-panel shrink-0">
        <button onClick={() => router.push('/chat')} className="p-2 -ml-2 hover:bg-muted rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        {conversationLoading ? (
          <ChatHeaderSkeleton />
        ) : (
          <>
            <div className="w-9 h-9 rounded-full bg-muted overflow-hidden border border-border">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-sm">
                  {profile?.displayName?.[0] || 'U'}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{profile?.displayName || 'Unknown'}</p>
              <p className="text-xs text-muted-foreground">@{profile?.handle || 'user'}</p>
            </div>
          </>
        )}
        <button className="p-2 hover:bg-muted rounded-full">
          <Phone className="w-5 h-5 text-muted-foreground" />
        </button>
        <button className="p-2 hover:bg-muted rounded-full">
          <Video className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messagesLoading && <MessagesSkeleton />}

        {!messagesLoading && displayMessages.length === 0 && <EmptyMessagesState />}

        {!messagesLoading && displayMessages.map((msg) => {
          const isMe = msg.senderId === user?.id;
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn('flex', isMe ? 'justify-end' : 'justify-start')}
            >
              <div
                className={cn(
                  'max-w-[75%] px-4 py-2.5 rounded-2xl text-sm',
                  isMe
                    ? 'bg-bondhu-green text-white rounded-br-sm'
                    : 'bg-muted text-foreground rounded-bl-sm',
                )}
              >
                {msg.isDeleted ? (
                  <span className="italic opacity-60">Message deleted</span>
                ) : (
                  <>
                    {msg.content}
                    {msg.mediaUrl && (
                      <img src={msg.mediaUrl} alt="" className="mt-2 rounded-lg max-h-48 object-cover" />
                    )}
                  </>
                )}
                <div className={cn('text-[10px] mt-1', isMe ? 'text-white/60' : 'text-muted-foreground')}>
                  {formatTimeAgo(msg.createdAt, 'bn')}
                  {isMe && msg.isRead && ' · Read'}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator */}
      {typingUsers.length > 0 && (
        <div className="px-4 py-1 text-xs text-muted-foreground">
          Typing...
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t bg-card shrink-0">
        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-muted rounded-full text-muted-foreground">
            <ImageIcon className="w-5 h-5" />
          </button>
          <button
            onMouseDown={() => setIsRecording(true)}
            onMouseUp={() => setIsRecording(false)}
            onTouchStart={() => setIsRecording(true)}
            onTouchEnd={() => setIsRecording(false)}
            className={cn(
              'p-2 rounded-full transition-colors',
              isRecording ? 'bg-bondhu-red text-white' : 'hover:bg-muted text-muted-foreground',
            )}
          >
            <Mic className="w-5 h-5" />
          </button>
          <input
            value={content}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && content.trim()) sendMessageMutation.mutate(); }}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2.5 bg-muted rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-bondhu-green/20"
          />
          <button
            onClick={() => openSheet('fintech', { conversationId, receiverId: otherUser?.userId })}
            className="p-2 hover:bg-muted rounded-full text-bondhu-green font-bold text-lg"
          >
            <DollarSign className="w-5 h-5" />
          </button>
          <button
            onClick={() => sendMessageMutation.mutate()}
            disabled={!content.trim() || sendMessageMutation.isPending}
            className={cn(
              'p-2.5 rounded-xl transition-colors',
              content.trim() ? 'bg-bondhu-green text-white' : 'bg-muted text-muted-foreground',
            )}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
