import React, { useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import {
  Reply,
  Smile,
  Edit2,
  Trash2,
  Pin,
  FileText,
  Download,
  Check,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { useServerStore } from '../../stores/useServerStore.js';

export const MessageItem = ({ message, onReply, isFirstInGroup = true }) => {
  const { user } = useAuthStore();
  const { editMessage, deleteMessage, toggleReaction, togglePin } = useMessageStore();
  const { permissions, isOwner } = useServerStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content || '');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const isAuthor = message.senderId?._id === user?._id || message.senderId === user?._id;
  const canManage = isOwner || permissions.includes('MANAGE_MESSAGES') || permissions.includes('ADMINISTRATOR');

  const formatMessageTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isToday(date)) {
      return `Today at ${format(date, 'h:mm a')}`;
    }
    if (isYesterday(date)) {
      return `Yesterday at ${format(date, 'h:mm a')}`;
    }
    return format(date, 'MM/dd/yyyy h:mm a');
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    try {
      await editMessage(message._id, editContent);
      setIsEditing(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditContent(message.content || '');
    }
  };

  const QUICK_EMOJIS = ['🔥', '❤️', '👍', '🎉', '🚀', '👀'];

  return (
    <div
      id={`msg-${message._id}`}
      className={`relative group flex px-4 py-1.5 hover:bg-devDark-800/40 transition-colors ${
        message.isPinned ? 'bg-brand-500/5' : ''
      }`}
    >
      {/* Hover Action Toolbar */}
      {!message.isDeleted ? (
        <div className="absolute right-4 -top-3 hidden group-hover:flex items-center bg-devDark-800 border border-devDark-600 rounded-md shadow-lg py-0.5 px-1 space-x-1 z-20">
          {/* Quick React Button */}
          <div className="relative">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="p-1.5 hover:bg-devDark-600 rounded text-devText-muted hover:text-devText-header transition"
              title="Add Reaction"
            >
              <Smile size={16} />
            </button>
            {showEmojiPicker ? (
              <div className="absolute right-0 bottom-8 bg-devDark-850 border border-devDark-600 rounded-lg p-2 shadow-2xl flex space-x-1.5 z-30">
                {QUICK_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => {
                      toggleReaction(message._id, emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="hover:scale-125 transition-transform text-lg p-1"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Reply Button */}
          <button
            onClick={() => onReply(message)}
            className="p-1.5 hover:bg-devDark-600 rounded text-devText-muted hover:text-devText-header transition"
            title="Reply"
          >
            <Reply size={16} />
          </button>

          {/* Pin Button */}
          <button
            onClick={() => togglePin(message._id)}
            className={`p-1.5 hover:bg-devDark-600 rounded transition ${
              message.isPinned
                ? 'text-brand-500 hover:text-brand-600'
                : 'text-devText-muted hover:text-devText-header'
            }`}
            title={message.isPinned ? 'Unpin Message' : 'Pin Message'}
          >
            <Pin size={16} />
          </button>

          {/* Edit Button */}
          {isAuthor ? (
            <button
              onClick={() => {
                setIsEditing(true);
                setEditContent(message.content || '');
              }}
              className="p-1.5 hover:bg-devDark-600 rounded text-devText-muted hover:text-devText-header transition"
              title="Edit Message"
            >
              <Edit2 size={16} />
            </button>
          ) : null}

          {/* Delete Button */}
          {isAuthor || canManage ? (
            <button
              onClick={() => {
                if (window.confirm('Delete this message?')) {
                  deleteMessage(message._id);
                }
              }}
              className="p-1.5 hover:bg-devDark-600 rounded text-devText-muted hover:text-status-dnd transition"
              title="Delete Message"
            >
              <Trash2 size={16} />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Message Body */}
      <div className="flex space-x-4 w-full">
        {/* Avatar */}
        <Avatar
          src={message.senderId?.avatarUrl}
          name={message.senderId?.displayName || message.senderId?.username || 'User'}
          size="md"
        />

        <div className="flex-1 min-w-0">
          {/* Reply Reference Header */}
          {message.replyTo ? (
            <div className="flex items-center space-x-1.5 text-xs text-devText-muted mb-1 opacity-80">
              <span className="w-4 h-2 border-l-2 border-t-2 border-devDark-500 rounded-tl -mb-1 inline-block" />
              <span className="font-semibold text-devText-normal">
                @{message.replyTo.senderId?.displayName || 'user'}
              </span>
              <span className="truncate max-w-xs italic">
                {message.replyTo.isDeleted
                  ? 'Message was deleted'
                  : message.replyTo.content || 'Attachment'}
              </span>
            </div>
          ) : null}

          {/* Author Header */}
          <div className="flex items-baseline space-x-2">
            <span className="font-semibold text-sm text-devText-header hover:underline cursor-pointer">
              {message.senderId?.displayName || message.senderId?.username || 'User'}
            </span>
            <span className="text-[11px] text-devText-muted">
              {formatMessageTime(message.createdAt)}
            </span>

            {/* Delivery Status Indicator */}
            {message.status === 'sending' ? (
              <span className="text-[10px] text-devText-muted flex items-center space-x-1">
                <Clock size={11} className="animate-spin" />
                <span>Sending...</span>
              </span>
            ) : message.status === 'failed' ? (
              <span className="text-[10px] text-status-dnd flex items-center space-x-1">
                <AlertCircle size={11} />
                <span>Failed</span>
              </span>
            ) : null}
          </div>

          {/* Content / Edit Box */}
          {isEditing ? (
            <div className="mt-1 space-y-1">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                className="w-full bg-devDark-600 text-devText-normal p-2 rounded text-sm focus:outline-none focus:ring-1 focus:ring-brand-500 resize-none"
              />
              <div className="text-[11px] text-devText-muted space-x-2">
                <span>escape to <button onClick={() => setIsEditing(false)} className="text-brand-500 hover:underline">cancel</button></span>
                <span>•</span>
                <span>enter to <button onClick={handleSaveEdit} className="text-brand-500 hover:underline">save</button></span>
              </div>
            </div>
          ) : (
            <div className={`text-sm mt-0.5 break-words ${message.isDeleted ? 'italic text-devText-muted' : 'text-devText-normal'}`}>
              {message.content}
              {message.isEdited && !message.isDeleted ? (
                <span className="text-[10px] text-devText-muted ml-1.5">(edited)</span>
              ) : null}
            </div>
          )}

          {/* Attachments */}
          {message.attachments && message.attachments.length > 0 ? (
            <div className="mt-2 space-y-2">
              {message.attachments.map((att, idx) => {
                const isImage = att.mimeType.startsWith('image/');
                return isImage ? (
                  <div key={idx} className="max-w-md rounded-lg overflow-hidden border border-devDark-600 bg-devDark-850">
                    <img
                      src={att.url}
                      alt={att.filename}
                      className="max-h-72 object-contain rounded-lg hover:opacity-95 transition cursor-pointer"
                      onClick={() => window.open(att.url, '_blank')}
                    />
                  </div>
                ) : (
                  <a
                    key={idx}
                    href={att.url}
                    download={att.filename}
                    className="flex items-center space-x-3 p-3 bg-devDark-850 border border-devDark-600 rounded-lg max-w-sm hover:border-devDark-400 transition"
                  >
                    <FileText size={28} className="text-brand-500 flex-shrink-0" />
                    <div className="flex-1 truncate">
                      <div className="text-xs font-semibold text-devText-header truncate">
                        {att.filename}
                      </div>
                      <div className="text-[10px] text-devText-muted">
                        {(att.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                    <Download size={18} className="text-devText-muted hover:text-devText-header" />
                  </a>
                );
              })}
            </div>
          ) : null}

          {/* Reactions */}
          {message.reactions && message.reactions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {message.reactions.map((r) => {
                const hasReacted = r.users.some(
                  uid => (uid?._id || uid).toString() === user?._id.toString()
                );
                return (
                  <button
                    key={r.emoji}
                    onClick={() => toggleReaction(message._id, r.emoji)}
                    className={`flex items-center space-x-1.5 px-2 py-0.5 rounded-md text-xs font-semibold border transition ${
                      hasReacted
                        ? 'bg-brand-500/20 border-brand-500/50 text-brand-500'
                        : 'bg-devDark-800 border-devDark-600/70 text-devText-normal hover:bg-devDark-700'
                    }`}
                  >
                    <span>{r.emoji}</span>
                    <span className="text-[11px]">{r.users.length}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
