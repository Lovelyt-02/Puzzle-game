import React, { createContext, useContext, useEffect, useState } from 'react';
import { getGameData, saveGameData } from '../utils/storage';

interface SettingsContextType {
  soundEnabled: boolean;
  setSoundEnabled: (val: boolean) => Promise<void>;
  hapticsEnabled: boolean;
  setHapticsEnabled: (val: boolean) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [soundEnabled, _setSoundEnabled] = useState(true);
  const [hapticsEnabled, _setHapticsEnabled] = useState(true);

  useEffect(() => {
    getGameData().then(data => {
      _setSoundEnabled(data.soundEnabled !== false);
      _setHapticsEnabled(data.hapticsEnabled !== false);
    });
  }, []);

  const setSoundEnabled = async (val: boolean) => {
    _setSoundEnabled(val);
    await saveGameData({ soundEnabled: val });
  };

  const setHapticsEnabled = async (val: boolean) => {
    _setHapticsEnabled(val);
    await saveGameData({ hapticsEnabled: val });
  };

  return (
    <SettingsContext.Provider value={{ soundEnabled, setSoundEnabled, hapticsEnabled, setHapticsEnabled }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within a SettingsProvider');
  return context;
};