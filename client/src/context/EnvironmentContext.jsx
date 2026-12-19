import { createContext, useContext, useState } from 'react';

const EnvironmentContext = createContext(null);

export function EnvironmentProvider({ children }) {
  const [environment, setEnvironment] = useState('All');

  return (
    <EnvironmentContext.Provider value={{ environment, setEnvironment }}>
      {children}
    </EnvironmentContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useEnvironment() {
  const ctx = useContext(EnvironmentContext);
  if (!ctx) throw new Error('useEnvironment must be used inside EnvironmentProvider');
  return ctx;
}
