import React from 'react';

interface AvatarProps {
  address: string;
  size: number;
}

export const Avatar: React.FC<AvatarProps> = ({ address, size }) => {
  // Generate a simple avatar based on address
  const generateAvatar = (addr: string) => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    
    const index = parseInt(addr.slice(2, 4), 16) % colors.length;
    return colors[index];
  };

  const backgroundColor = generateAvatar(address);
  const initials = address.slice(2, 4).toUpperCase();

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 'bold',
        fontSize: size * 0.4,
        fontFamily: "'Press Start 2P', monospace",
      }}
    >
      {initials}
    </div>
  );
}; 