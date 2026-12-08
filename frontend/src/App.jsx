import React, { useEffect } from 'react';
import { useAuthStore } from './stores/useAuthStore.js';
import { useServerStore } from './stores/useServerStore.js';
import { useMessageStore } from './stores/useMessageStore.js';
import { usePresenceStore } from './stores/usePresenceStore.js';
import { useNotificationStore } from './stores/useNotificationStore.js';
import { socketClient } from './socket/socket.js';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { AuthModal } from './components/modals/AuthModal.jsx';
import { Loader2 } from 'lucide-react';

export const App = () => {
  const { user, isAuthenticated, isLoading, checkAuth } = useAuthStore();
  const { fetchServers } = useServerStore();
  const {
    handleIncomingMessage,
    handleMessageUpdated,
    handleMessageDeleted,
    handleReactionUpdated,
    handleTypingUpdated,
  } = useMessageStore();
  const { updatePresence } = usePresenceStore();
  const { addNotification } = useNotificationStore();

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchServers();

      // Wire up global Socket.IO event listeners
      const onMessageCreated = (msg) => {
        handleIncomingMessage(msg);
      };

      const onMessageUpdated = (msg) => {
        handleMessageUpdated(msg);
      };

      const onMessageDeleted = (data) => {
        handleMessageDeleted(data);
      };

      const onReactionUpdated = (data) => {
        handleReactionUpdated(data);
      };

      const onTypingUpdated = (data) => {
        handleTypingUpdated(data);
      };

      const onPresenceUpdated = (data) => {
        updatePresence(data);
      };

      const onNotificationCreated = (data) => {
        addNotification(data);
      };

      socketClient.on('message:created', onMessageCreated);
      socketClient.on('message:updated', onMessageUpdated);
      socketClient.on('message:deleted', onMessageDeleted);
      socketClient.on('message:reaction-updated', onReactionUpdated);
      socketClient.on('typing:updated', onTypingUpdated);
      socketClient.on('presence:updated', onPresenceUpdated);
      socketClient.on('notification:created', onNotificationCreated);

      return () => {
        socketClient.off('message:created', onMessageCreated);
        socketClient.off('message:updated', onMessageUpdated);
        socketClient.off('message:deleted', onMessageDeleted);
        socketClient.off('message:reaction-updated', onReactionUpdated);
        socketClient.off('typing:updated', onTypingUpdated);
        socketClient.off('presence:updated', onPresenceUpdated);
        socketClient.off('notification:created', onNotificationCreated);
      };
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-devDark-950 flex flex-col items-center justify-center space-y-3">
        <Loader2 size={36} className="animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-devText-muted">Loading DevConnect...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthModal />;
  }

  return <AppLayout />;
};

export default App;
