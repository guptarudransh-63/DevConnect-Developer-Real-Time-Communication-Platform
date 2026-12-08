import React, { useState, useEffect } from 'react';
import { Bell, Check, AtSign, MessageSquare, UserCheck, Shield } from 'lucide-react';
import { useNotificationStore } from '../../stores/useNotificationStore.js';
import { Avatar } from './Avatar.jsx';
import { formatDistanceToNow } from 'date-fns';

export const NotificationDropdown = () => {
  const { notifications, unreadCount, fetchNotifications, markRead, markAllRead } = useNotificationStore();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const getIcon = (type) => {
    switch (type) {
      case 'mention':
        return <AtSign size={14} className="text-brand-500" />;
      case 'dm':
        return <MessageSquare size={14} className="text-status-online" />;
      case 'invite':
        return <UserCheck size={14} className="text-status-idle" />;
      default:
        return <Shield size={14} className="text-brand-500" />;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-1.5 hover:bg-devDark-600 rounded hover:text-devText-header transition relative"
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 ? (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-status-dnd rounded-full ring-2 ring-devDark-700 animate-pulse" />
        ) : null}
      </button>

      {isOpen ? (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-10 w-80 bg-devDark-850 border border-devDark-600 rounded-xl shadow-2xl z-40 overflow-hidden flex flex-col max-h-96">
            <div className="flex items-center justify-between px-4 py-3 border-b border-devDark-600/70 bg-devDark-800">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-devText-header">Notifications</span>
                {unreadCount > 0 ? (
                  <span className="text-[10px] bg-brand-500 text-white font-bold px-1.5 py-0.2 rounded-full">
                    {unreadCount}
                  </span>
                ) : null}
              </div>
              {unreadCount > 0 ? (
                <button
                  onClick={markAllRead}
                  className="text-xs text-brand-500 hover:underline flex items-center space-x-1"
                >
                  <Check size={12} />
                  <span>Mark all read</span>
                </button>
              ) : null}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-devDark-700/50">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-devText-muted">
                  You're all caught up! No notifications.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif._id}
                    onClick={() => markRead(notif._id)}
                    className={`p-3 flex space-x-3 hover:bg-devDark-700/50 transition cursor-pointer ${
                      !notif.isRead ? 'bg-brand-500/5' : ''
                    }`}
                  >
                    <div className="relative">
                      <Avatar
                        src={notif.senderId?.avatarUrl}
                        name={notif.senderId?.displayName || 'User'}
                        size="sm"
                      />
                      <div className="absolute -bottom-1 -right-1 bg-devDark-850 rounded-full p-0.5">
                        {getIcon(notif.type)}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-devText-header truncate">
                          {notif.title}
                        </span>
                        <span className="text-[10px] text-devText-muted">
                          {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-xs text-devText-normal mt-0.5 line-clamp-2">
                        {notif.message}
                      </p>
                    </div>

                    {!notif.isRead ? (
                      <div className="w-2 h-2 rounded-full bg-brand-500 self-center flex-shrink-0" />
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};
