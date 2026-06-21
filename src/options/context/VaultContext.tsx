import React, { createContext, useContext, useState } from 'react';
import type { UserProfile } from '../../shared/types';

interface VaultContextType {
  passphrase: string;
  setPassphrase: (p: string) => void;
  profile: UserProfile | null;
  setProfile: (p: UserProfile | null) => void;
  unlocked: boolean;
  setUnlocked: (u: boolean) => void;
}

const VaultContext = createContext<VaultContextType | undefined>(undefined);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [passphrase, setPassphrase] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  return (
    <VaultContext.Provider value={{ passphrase, setPassphrase, profile, setProfile, unlocked, setUnlocked }}>
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return context;
}
