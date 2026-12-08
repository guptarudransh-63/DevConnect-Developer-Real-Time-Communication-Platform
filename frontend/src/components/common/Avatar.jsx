import React from 'react';
import { StatusDot } from './StatusDot.jsx';

export const Avatar = ({
  src,
  name = 'User',
  size = 'md', // sm, md, lg, xl
  status = null,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-11 h-11 text-base',
    xl: 'w-20 h-20 text-2xl',
  };

  const getInitials = (n) => {
    if (!n) return '?';
    const parts = n.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  };

  return (
    <div className={`relative inline-block flex-shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${sizeClasses[size] || sizeClasses.md} rounded-full object-cover bg-devDark-600`}
          onError={(e) => {
            // Fallback to initials placeholder on broken image
            e.target.style.display = 'none';
            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
          }}
        />
      ) : null}

      <div
        style={{ display: src ? 'none' : 'flex' }}
        className={`${
          sizeClasses[size] || sizeClasses.md
        } rounded-full bg-brand-500 font-semibold text-white items-center justify-center`}
      >
        {getInitials(name)}
      </div>

      {status ? (
        <div className="absolute -bottom-0.5 -right-0.5">
          <StatusDot status={status} />
        </div>
      ) : null}
    </div>
  );
};
