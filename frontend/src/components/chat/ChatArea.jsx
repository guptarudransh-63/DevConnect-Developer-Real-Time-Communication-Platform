import React, { useEffect, useRef, useState } from 'react';
import {
  Hash,
  Search,
  Pin,
  Users,
  Bell,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { useServerStore } from '../../stores/useServerStore.js';
import { useDMStore } from '../../stores/useDMStore.js';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { useUIStore } from '../../stores/useUIStore.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { MessageItem } from './MessageItem.jsx';
import { MessageComposer } from './MessageComposer.jsx';
import { NotificationDropdown } from '../common/NotificationDropdown.jsx';

export const ChatArea = () => {
  const { currentChannel, currentServer } = useServerStore();
  const { currentConversation } = useDMStore();
  const { activeView, setSearchModal, setPinnedDrawer, toggleMemberPanel, memberPanel } = useUIStore();
  const { user } = useAuthStore();

  const {
    messagesByRoom,
    hasMoreByRoom,
    unreadsByRoom,
    typingByRoom,
    fetchHistory,
    markRead,
    recoverRoom,
  } = useMessageStore();

  const [replyingTo, setReplyingTo] = useState(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const isChannel = activeView === 'channels';
  const roomId = isChannel
    ? (currentChannel ? `channel:${currentChannel._id}` : null)
    : (currentConversation ? `conversation:${currentConversation._id}` : null);

  const messages = (roomId && messagesByRoom[roomId]) || [];
  const hasMore = (roomId && hasMoreByRoom[roomId]) || false;
  const unreadState = (roomId && unreadsByRoom[roomId]) || { unreadCount: 0, lastReadSeq: 0 };
  const typingUsers = (roomId && typingByRoom[roomId]) || [];

  // Filter out current user from typing indicator
  const othersTyping = typingUsers.filter(u => u.userId !== user?._id);

  // Load message history on room change & mark read
  useEffect(() => {
    if (!roomId) return;

    fetchHistory(roomId).then((msgs) => {
      if (msgs && msgs.length > 0) {
        const latestSeq = msgs[msgs.length - 1].seq;
        markRead(roomId, latestSeq);
      }
    });

    // Check for missed messages recovery
    recoverRoom(roomId);
  }, [roomId]);

  // Scroll to bottom when new messages arrive if user is near bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
    if (messages.length > 0 && roomId) {
      const latestSeq = messages[messages.length - 1].seq;
      markRead(roomId, latestSeq);
    }
  }, [messages.length, roomId]);

  // Scroll handler for cursor pagination
  const handleScroll = () => {
    if (!messagesContainerRef.current || !hasMore || !roomId) return;
    if (messagesContainerRef.current.scrollTop === 0 && messages.length > 0) {
      const oldestSeq = messages[0].seq;
      fetchHistory(roomId, oldestSeq);
    }
  };

  if (!roomId) {
    return (
      <div className="flex-1 bg-devDark-700 flex flex-col items-center justify-center text-center p-6 select-none">
        <MessageSquare size={48} className="text-devText-muted/40 mb-3" />
        <h3 className="text-lg font-bold text-devText-header">No channel selected</h3>
        <p className="text-sm text-devText-muted max-w-sm mt-1">
          Select a channel from the left sidebar or start a direct message to begin chatting.
        </p>
      </div>
    );
  }

  const otherUser = !isChannel && currentConversation
    ? currentConversation.otherUser || currentConversation.participants.find(p => p._id !== user?._id)
    : null;

  return (
    <div className="flex-1 bg-devDark-700 flex flex-col h-full min-w-0 overflow-hidden relative">
      {/* Top Header */}
      <div className="h-12 border-b border-devDark-900/80 px-4 flex items-center justify-between shadow-sm flex-shrink-0 bg-devDark-700 z-10">
        <div className="flex items-center space-x-2 truncate">
          {isChannel ? (
            <Hash size={24} className="text-devText-muted flex-shrink-0" />
          ) : (
            <span className="text-lg font-bold text-devText-muted flex-shrink-0">@</span>
          )}
          <span className="font-bold text-devText-header text-sm truncate">
            {isChannel ? currentChannel?.name : (otherUser?.displayName || otherUser?.username)}
          </span>
          {isChannel && currentChannel?.topic ? (
            <>
              <div className="w-[1px] h-4 bg-devDark-600 mx-2 hidden sm:block" />
              <span className="text-xs text-devText-muted truncate hidden sm:block max-w-md">
                {currentChannel.topic}
              </span>
            </>
          ) : null}
        </div>

        {/* Action Header Icons */}
        <div className="flex items-center space-x-2 text-devText-muted">
          {isChannel ? (
            <button
              onClick={() => setPinnedDrawer(true)}
              className="p-1.5 hover:bg-devDark-600 rounded hover:text-devText-header transition"
              title="Pinned Messages"
            >
              <Pin size={20} />
            </button>
          ) : null}

          <button
            onClick={() => setSearchModal(true)}
            className="p-1.5 hover:bg-devDark-600 rounded hover:text-devText-header transition"
            title="Search Messages"
          >
            <Search size={20} />
          </button>

          <NotificationDropdown />

          {isChannel ? (
            <button
              onClick={toggleMemberPanel}
              className={`p-1.5 hover:bg-devDark-600 rounded transition ${
                memberPanel ? 'text-devText-header bg-devDark-600' : 'hover:text-devText-header'
              }`}
              title="Member List"
            >
              <Users size={20} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Message Feed Container */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col justify-start py-4"
      >
        {/* Welcome Banner */}
        <div className="px-4 pb-6 pt-2 select-none">
          <div className="w-16 h-16 rounded-full bg-devDark-600 flex items-center justify-center mb-3 text-devText-header">
            {isChannel ? <Hash size={36} /> : <MessageSquare size={36} />}
          </div>
          <h2 className="text-2xl font-bold text-devText-header">
            {isChannel
              ? `Welcome to #${currentChannel?.name}!`
              : `This is the start of your direct message history with @${otherUser?.displayName || otherUser?.username}.`}
          </h2>
          <p className="text-sm text-devText-muted mt-1">
            {isChannel
              ? (currentChannel?.topic || `This is the start of the #${currentChannel?.name} channel.`)
              : 'Messages sent here are private and persistent.'}
          </p>
        </div>

        <div className="h-[1px] bg-devDark-600/40 my-2 mx-4" />

        {/* Message Items */}
        {messages.map((msg, index) => {
          // Render unread divider if msg.seq is the first unread message
          const showUnreadDivider =
            unreadState.lastReadSeq > 0 &&
            msg.seq > unreadState.lastReadSeq &&
            (index === 0 || messages[index - 1].seq <= unreadState.lastReadSeq);

          return (
            <React.Fragment key={msg._id || msg.clientMsgId}>
              {showUnreadDivider ? (
                <div className="flex items-center my-3 px-4">
                  <div className="flex-1 h-[1px] bg-status-dnd/80" />
                  <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase bg-status-dnd text-white rounded-full mx-2 shadow">
                    New Messages
                  </span>
                  <div className="flex-1 h-[1px] bg-status-dnd/80" />
                </div>
              ) : null}

              <MessageItem
                message={msg}
                onReply={(m) => setReplyingTo(m)}
              />
            </React.Fragment>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* Ephemeral Typing Indicator */}
      <div className="h-5 px-4 text-xs text-devText-muted flex items-center space-x-1 select-none">
        {othersTyping.length > 0 ? (
          <div className="flex items-center space-x-1 animate-pulse">
            <span className="font-semibold text-devText-normal">
              {othersTyping.map(u => u.username).join(', ')}
            </span>
            <span>{othersTyping.length > 1 ? 'are typing...' : 'is typing...'}</span>
          </div>
        ) : null}
      </div>

      {/* Message Composer Docked at Bottom */}
      <MessageComposer
        roomId={roomId}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        placeholder={
          isChannel
            ? `Message #${currentChannel?.name || 'channel'}`
            : `Message @${otherUser?.displayName || 'user'}`
        }
      />
    </div>
  );
};
