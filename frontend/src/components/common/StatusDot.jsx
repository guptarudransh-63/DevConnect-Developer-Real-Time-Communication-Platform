import React from 'react';

export const StatusDot = ({ status = 'offline', className = '' }) => {
  const getStatusColor = (s) => {
    switch (s) {
      case 'online':
        return 'bg-status-online';
      case 'idle':
        return 'bg-status-idle';
      case 'dnd':
        return 'bg-status-dnd';
      default:
        return 'bg-status-offline';
    }
  };

  return (
    <span
      className={`block w-3.5 h-3.5 rounded-full border-2 border-devDark-850 ${getStatusColor(
        status
      )} ${className}`}
      title={status.toUpperCase()}
    />
  );
};
