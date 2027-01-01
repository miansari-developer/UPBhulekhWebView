import { createContext, useContext } from 'react';

export const BhulekhContext = createContext(null);

export const useBhulekh = () => {
  const context = useContext(BhulekhContext);
  if (!context) {
    throw new Error('useBhulekh must be used within a BhulekhProvider');
  }
  return context;
};
