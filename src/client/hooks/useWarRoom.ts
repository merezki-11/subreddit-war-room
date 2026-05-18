import { useCallback, useEffect, useState } from 'react';
import type { InitResponse, SessionReport } from '../../shared/api';

export interface WarRoomState {
  warRoomActive: boolean;
  isMod: boolean;
  username: string;
  settings: {
    minAge: number;
    autoRemove: boolean;
    highSensitivity: boolean;
    alertThreshold: number;
  };
  metrics: {
    commentsProcessed: number;
    commentsRemoved: number;
    activeMods: string[];
    startTime: number;
  };
  eventRules: string;
  eventAnnouncement: string;
  history: SessionReport[];
  loading: boolean;
}

export const useWarRoom = () => {
  const [state, setState] = useState<WarRoomState>({
    warRoomActive: false,
    isMod: false,
    username: 'anonymous',
    settings: { minAge: 1, autoRemove: true, highSensitivity: true, alertThreshold: 20 },
    metrics: { commentsProcessed: 0, commentsRemoved: 0, activeMods: [], startTime: 0 },
    eventRules: '',
    eventAnnouncement: '',
    history: [],
    loading: true,
  });

  const fetchInit = useCallback(async () => {
    try {
      const res = await fetch('/api/init');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: InitResponse = await res.json();
      setState({
        warRoomActive: data.warRoomActive,
        isMod: data.isMod,
        username: data.username,
        settings: data.settings,
        metrics: data.metrics,
        eventRules: data.eventRules,
        eventAnnouncement: data.eventAnnouncement,
        history: data.history ?? [],
        loading: false,
      });
    } catch (err) {
      console.error('Failed to init War Room state', err);
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    void fetchInit();
  }, [fetchInit]);

  const toggleWarRoom = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await fetch('/api/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fetchInit();
    } catch (err) {
      console.error('Failed to toggle War Room', err);
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, [fetchInit]);

  const updateSettings = useCallback(async (settings: WarRoomState['settings']) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fetchInit();
    } catch (err) {
      console.error('Failed to update settings', err);
    }
  }, [fetchInit]);

  const updateContent = useCallback(async (eventRules: string, eventAnnouncement: string) => {
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventRules, eventAnnouncement }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fetchInit();
    } catch (err) {
      console.error('Failed to update content', err);
    }
  }, [fetchInit]);

  const clearQueue = useCallback(async () => {
    try {
      const res = await fetch('/api/clear_queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      await fetchInit();
      return data.count as number;
    } catch (err) {
      console.error('Failed to clear queue', err);
      return 0;
    }
  }, [fetchInit]);

  return {
    ...state,
    refresh: fetchInit,
    toggleWarRoom,
    updateSettings,
    updateContent,
    clearQueue,
  };
};
