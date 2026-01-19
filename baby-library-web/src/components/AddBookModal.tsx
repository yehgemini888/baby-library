import React from 'react';

export const AddBookModal = ({ isOpen, onClose, onAdd }: any) => {
  if (!isOpen) return null;
  return <div style={{padding: 10, border: '1px solid red'}}>AddBookModal 元件正常</div>;
};
