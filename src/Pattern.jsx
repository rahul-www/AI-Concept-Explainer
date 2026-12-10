import React from 'react';

const Pattern = ({ darkMode }) => {
  return (
    <div 
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        background: darkMode 
          ? '#000000' 
          : 'radial-gradient(125% 125% at 50% 10%, #fff 40%, #63e 100%)',
        zIndex: -10
      }} 
    />
  );
};

export default Pattern;