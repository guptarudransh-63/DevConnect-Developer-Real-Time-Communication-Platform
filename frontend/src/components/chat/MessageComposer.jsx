import React, { useState, useRef, useEffect } from 'react';
import {
  PlusCircle,
  Smile,
  X,
  FileText,
  Send,
  Loader2,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { socketClient } from '../../socket/socket.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { useMessageStore } from '../../stores/useMessageStore.js';

export const MessageComposer = ({ roomId, replyingTo, onCancelReply, placeholder }) => {
  const { user } = useAuthStore();
  const { sendMessage } = useMessageStore();

  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [content]);

  // Focus textarea when replying
  useEffect(() => {
    if (replyingTo && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [replyingTo]);

  const handleTyping = (text) => {
    setContent(text);

    // Throttle typing indicator
    const isChannel = roomId.startsWith('channel:');
    const targetId = roomId.split(':')[1];

    if (!typingTimeoutRef.current) {
      socketClient.startTyping({
        ...(isChannel ? { channelId: targetId } : { conversationId: targetId }),
      });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketClient.stopTyping({
        ...(isChannel ? { channelId: targetId } : { conversationId: targetId }),
      });
      typingTimeoutRef.current = null;
    }, 2000);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setAttachments(prev => [...prev, res.data.attachment]);
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (idx) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSend = async () => {
    const trimmed = content.trim();
    if (!trimmed && attachments.length === 0) return;

    // Generate unique clientMsgId for idempotency
    const clientMsgId = `cmsg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    try {
      const msgContent = trimmed;
      const msgAttachments = [...attachments];
      const replyRef = replyingTo;

      // Clear input state immediately for snappy user experience
      setContent('');
      setAttachments([]);
      if (onCancelReply) onCancelReply();

      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      // Stop typing
      const isChannel = roomId.startsWith('channel:');
      const targetId = roomId.split(':')[1];
      socketClient.stopTyping({
        ...(isChannel ? { channelId: targetId } : { conversationId: targetId }),
      });

      await sendMessage({
        roomId,
        clientMsgId,
        content: msgContent,
        attachments: msgAttachments,
        replyTo: replyRef,
        currentUser: user,
      });
    } catch (err) {
      console.error('Send message error:', err);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const EMOJIS = ['😀', '😂', '🔥', '❤️', '🚀', '🎉', '👍', '👀', '💯', '✨', '💻', '🙌'];

  return (
    <div className="px-4 pb-4 select-none relative">
      <div className="bg-devDark-600 rounded-lg flex flex-col border border-devDark-500/40 shadow-inner">
        {/* Reply Preview Banner */}
        {replyingTo ? (
          <div className="flex items-center justify-between px-3 py-1.5 bg-devDark-700/80 rounded-t-lg border-b border-devDark-500/40 text-xs">
            <div className="flex items-center space-x-1.5 text-devText-muted truncate">
              <span>Replying to</span>
              <span className="font-semibold text-devText-header">
                @{replyingTo.senderId?.displayName || 'user'}
              </span>
            </div>
            <button
              onClick={onCancelReply}
              className="p-0.5 rounded hover:bg-devDark-600 text-devText-muted hover:text-devText-header transition"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        {/* Attachment Chips */}
        {attachments.length > 0 ? (
          <div className="flex flex-wrap gap-2 p-2 bg-devDark-700/50 rounded-t-lg border-b border-devDark-500/30">
            {attachments.map((att, idx) => (
              <div
                key={idx}
                className="flex items-center space-x-2 bg-devDark-800 border border-devDark-500 px-2.5 py-1 rounded text-xs text-devText-normal"
              >
                <FileText size={14} className="text-brand-500" />
                <span className="truncate max-w-xs">{att.filename}</span>
                <button
                  onClick={() => handleRemoveAttachment(idx)}
                  className="hover:text-status-dnd transition"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {/* Input Bar */}
        <div className="flex items-center px-3 py-2">
          {/* File Upload Hidden Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="text-devText-muted hover:text-devText-header transition p-1 mr-2 rounded hover:bg-devDark-500/60"
            title="Upload File or Image"
          >
            {isUploading ? (
              <Loader2 size={20} className="animate-spin text-brand-500" />
            ) : (
              <PlusCircle size={20} />
            )}
          </button>

          {/* Text Area */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => handleTyping(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={placeholder || 'Message...'}
            className="flex-1 bg-transparent text-sm text-devText-normal placeholder-devText-muted focus:outline-none resize-none leading-relaxed py-1 max-h-44"
          />

          {/* Emoji Picker Button */}
          <div className="relative ml-2">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="text-devText-muted hover:text-devText-header transition p-1 rounded hover:bg-devDark-500/60"
              title="Add Emoji"
            >
              <Smile size={20} />
            </button>

            {showEmojiPicker ? (
              <div className="absolute right-0 bottom-10 bg-devDark-850 border border-devDark-600 rounded-lg p-2 shadow-2xl grid grid-cols-4 gap-1.5 z-40">
                {EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => {
                      setContent(prev => prev + emoji);
                      setShowEmojiPicker(false);
                      textareaRef.current?.focus();
                    }}
                    className="p-1.5 hover:bg-devDark-700 rounded text-lg hover:scale-110 transition"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Send Button */}
          <button
            onClick={handleSend}
            disabled={!content.trim() && attachments.length === 0}
            className={`p-1.5 rounded ml-1 transition ${
              content.trim() || attachments.length > 0
                ? 'text-brand-500 hover:bg-devDark-500/60'
                : 'text-devText-muted/40 cursor-not-allowed'
            }`}
            title="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
