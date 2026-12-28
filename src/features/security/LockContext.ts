import { createContext, useContext } from 'react';
export const LockContext = createContext(false);
export const useLocked = () => useContext(LockContext);
