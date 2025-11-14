
import { useState, useEffect, useCallback } from 'react';
import { TtsSettings } from '../types';

const SETTINGS_KEY = 'agroecology-ai-settings';

const defaultSettings: TtsSettings = {
  voice: 'Zephyr',
  rate: 1.0,
};

export const useSettings = (): [TtsSettings, (newSettings: Partial<TtsSettings>) => void] => {
  const [settings, setSettings] = useState<TtsSettings>(() => {
    try {
      const storedSettings = localStorage.getItem(SETTINGS_KEY);
      if (storedSettings) {
        const parsed = JSON.parse(storedSettings);
        return { ...defaultSettings, ...parsed };
      }
    } catch (error) {
      console.error("Failed to parse settings from localStorage", error);
    }
    return defaultSettings;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
    }
  }, [settings]);

  const updateSettings = useCallback((newSettings: Partial<TtsSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  return [settings, updateSettings];
};
