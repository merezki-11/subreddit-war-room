import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useWarRoom } from './hooks/useWarRoom';
import type { SessionReport } from '../shared/api';

export const ControlRoom = () => {
  const {
    warRoomActive,
    isMod,
    username,
    settings,
    metrics,
    eventRules,
    eventAnnouncement,
    history,
    loading,
    toggleWarRoom,
    updateSettings,
    updateContent,
    clearQueue,
  } = useWarRoom();

  // Local Form States
  const [minAge, setMinAge] = useState(1);
  const [autoRemove, setAutoRemove] = useState(true);
  const [highSensitivity, setHighSensitivity] = useState(true);
  const [alertThreshold, setAlertThreshold] = useState(20);

  const [rulesText, setRulesText] = useState('');
  const [announcementText, setAnnouncementText] = useState('');

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Timer State
  const [elapsedTime, setElapsedTime] = useState('00:00:00');

  // Sync state values when loaded from API
  useEffect(() => {
    if (!loading) {
      setMinAge(settings.minAge);
      setAutoRemove(settings.autoRemove);
      setHighSensitivity(settings.highSensitivity);
      setAlertThreshold(settings.alertThreshold);
      setRulesText(eventRules);
      setAnnouncementText(eventAnnouncement);
    }
  }, [loading, settings, eventRules, eventAnnouncement]);

  // Live Shift Timer Effect
  useEffect(() => {
    if (!warRoomActive || metrics.startTime === 0) {
      setElapsedTime('00:00:00');
      return;
    }

    const updateTimer = () => {
      const ms = Date.now() - metrics.startTime;
      const totalSec = Math.floor(ms / 1000);
      const hours = Math.floor(totalSec / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      const pad = (num: number) => num.toString().padStart(2, '0');
      setElapsedTime(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [warRoomActive, metrics.startTime]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSaveSettings = async () => {
    await updateSettings({
      minAge,
      autoRemove,
      highSensitivity,
      alertThreshold,
    });
    showToast('🛡️ War Room settings saved successfully!');
  };

  const handleBroadcast = async () => {
    await updateContent(rulesText, announcementText);
    showToast('📢 Broadcast announcement & event guidelines stickied!');
  };

  const handleClearModqueue = async () => {
    showToast('🧹 Fetching modqueue item approvals...');
    const count = await clearQueue();
    showToast(`✅ Approved and cleared ${count} pending queue reports!`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-medium animate-pulse">
            Loading Control Room...
          </p>
        </div>
      </div>
    );
  }

  // Access Guard
  if (!isMod) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-slate-950 text-white p-6 font-sans">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center text-center">
          <div className="h-16 w-16 bg-rose-500/10 border border-rose-500/20 rounded-full flex items-center justify-center text-rose-500 mb-6 animate-pulse">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white mb-2">
            Access Restrained
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            The Subreddit War Room Control Room is strictly reserved for the moderation crew of this community. You do not have permissions to access these controls.
          </p>
          <div className="text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl px-4 py-2 bg-slate-950/50 w-full mb-4">
            Current User: <span className="font-bold text-slate-300">u/{username}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-8 flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 border border-slate-800 text-slate-100 font-bold px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <span className="w-2.5 h-2.5 bg-orange-500 rounded-full animate-ping"></span>
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="w-full max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-b border-slate-800 pb-6 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500 animate-ping"></span>
            <span className="text-xs font-black uppercase tracking-wider text-orange-500 bg-orange-950/40 px-2 py-0.5 rounded">
              ADMIN CONTROL CENTER
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white mt-1">
            Subreddit War Room Dashboard
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1 font-medium">
            Shift Manager • Signed in as <span className="text-slate-200 font-bold">u/{username}</span>
          </p>
        </div>

        {/* Large Toggle Switch */}
        <button
          onClick={toggleWarRoom}
          className={`flex items-center gap-3 px-8 py-3.5 rounded-2xl font-black text-sm md:text-base uppercase tracking-wider cursor-pointer shadow-xl transition-all active:scale-95 ${
            warRoomActive
              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
          }`}
        >
          {warRoomActive ? (
            <>
              <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              Deactivate War Room (Stand Down)
            </>
          ) : (
            <>
              <svg className="w-5 h-5 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              Activate War Room (High Alert)
            </>
          )}
        </button>
      </div>

      {/* Main Grid Workspace */}
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Col 1: Status Details & Session History */}
        <div className="flex flex-col gap-6">
          
          {/* Active Shift Stats Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-5">
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3 flex items-center gap-2">
              <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Active Shift Metrics
            </h2>

            {/* Shift Timer */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col items-center">
              <span className="text-3xl font-mono font-black text-white tracking-wider animate-pulse">
                {elapsedTime}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mt-1">
                Shift Elapsed Time
              </span>
            </div>

            {/* Scan / Filter Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col items-center">
                <span className="text-2xl font-black text-indigo-400">
                  {metrics.commentsProcessed}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mt-1">
                  Comments Scanned
                </span>
              </div>
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col items-center">
                <span className={`text-2xl font-black ${metrics.commentsRemoved > 0 ? 'text-rose-500' : 'text-slate-500'}`}>
                  {metrics.commentsRemoved}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mt-1">
                  Spammers Blocked
                </span>
              </div>
            </div>

            {/* Active Crew */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-2">
                Active Crew Members ({metrics.activeMods.length})
              </span>
              <div className="flex flex-wrap gap-2">
                {metrics.activeMods.length > 0 ? (
                  metrics.activeMods.map((mod, idx) => (
                    <span key={idx} className="bg-slate-800 border border-slate-700 text-xs px-2.5 py-1 rounded-xl text-slate-200 font-bold">
                      u/{mod}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">No shift crew registered yet</span>
                )}
              </div>
            </div>
          </div>

          {/* Session History Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-4 flex-1">
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3 flex items-center gap-2">
              <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Shift Archives & Reports ({history.length})
            </h2>

            <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
              {history.length > 0 ? (
                history.map((item: SessionReport, idx: number) => {
                  const duration = Math.round((item.endTime - item.startTime) / 60000);
                  const dateStr = new Date(item.startTime).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div key={idx} className="bg-slate-950/40 border border-slate-850 rounded-xl p-3.5 flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-extrabold text-slate-200">{dateStr}</span>
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          {duration} MIN SHIFT
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-400">
                        <div>
                          Scanned: <span className="text-indigo-400 font-bold">{item.commentsProcessed}</span>
                        </div>
                        <div>
                          Filtered: <span className="text-rose-400 font-bold">{item.commentsRemoved}</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Crew: {item.activeMods.join(', ')}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-slate-500 italic text-xs border border-dashed border-slate-800 rounded-2xl">
                  No Shift Archives found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Col 2: Interactive Configuration Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-6">
          <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3 flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.3 1-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            </svg>
            Automated Protection Config
          </h2>

          <div className="flex flex-col gap-5 flex-1">
            
            {/* Account Age Limit Slider */}
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
                  New Account Ban Threshold
                </label>
                <span className="bg-orange-500/10 text-orange-500 text-xs px-2 py-0.5 rounded font-black border border-orange-500/20">
                  {minAge === 0 ? 'Disabled' : `${minAge} Days`}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="30"
                value={minAge}
                onChange={(e) => setMinAge(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500 mt-2"
              />
              <span className="text-[10px] text-slate-500 font-medium">
                Auto-removes comments from accounts younger than this age.
              </span>
            </div>

            {/* Alert Threshold Slider */}
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
                  Alert Traffic Spikes
                </label>
                <span className="bg-indigo-500/10 text-indigo-500 text-xs px-2 py-0.5 rounded font-black border border-indigo-500/20">
                  {alertThreshold} CPM
                </span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
              />
              <span className="text-[10px] text-slate-500 font-medium">
                Trigger alerts if traffic exceeds comments per minute (CPM).
              </span>
            </div>

            {/* Checkbox Auto-Remove Action */}
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex flex-col gap-0.5 max-w-[80%]">
                <span className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
                  Automated Enforcement
                </span>
                <span className="text-[10px] text-slate-500 font-medium leading-relaxed">
                  Enabled: auto-deletes flagged comments. Disabled: reports them in modqueue.
                </span>
              </div>
              <button
                onClick={() => setAutoRemove(!autoRemove)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${autoRemove ? 'bg-orange-500' : 'bg-slate-800 border border-slate-700'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${autoRemove ? 'translate-x-5' : 'translate-x-0'}`}></span>
              </button>
            </div>

            {/* Checkbox Brigade Spam Detection */}
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex flex-col gap-0.5 max-w-[80%]">
                <span className="text-xs uppercase font-extrabold tracking-wider text-slate-300">
                  Brigade Keyword Scanners
                </span>
                <span className="text-[10px] text-slate-500 font-medium leading-relaxed">
                  Applies high-sensitivity pattern detection checking for raid & brigade spam.
                </span>
              </div>
              <button
                onClick={() => setHighSensitivity(!highSensitivity)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${highSensitivity ? 'bg-indigo-500' : 'bg-slate-800 border border-slate-700'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${highSensitivity ? 'translate-x-5' : 'translate-x-0'}`}></span>
              </button>
            </div>

          </div>

          <button
            onClick={handleSaveSettings}
            className="w-full bg-emerald-600 hover:bg-emerald-700 border border-emerald-500/20 text-white font-extrabold text-xs uppercase tracking-wider py-3.5 rounded-2xl cursor-pointer shadow-lg shadow-emerald-600/10 active:scale-95 transition-all"
          >
            Save Protection Rules
          </button>
        </div>

        {/* Col 3: Rules & Announcements + Quick Actions */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-6">
          <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-300 border-b border-slate-800 pb-3 flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
            </svg>
            Announcement & Incident Commands
          </h2>

          <div className="flex flex-col gap-5 flex-1">
            {/* Announcement Board */}
            <div className="flex flex-col gap-2">
              <label className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
                Live Broadcast Ticker
              </label>
              <textarea
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                placeholder="Broadcast a live news update or alert..."
                className="w-full h-24 bg-slate-950/60 border border-slate-800 focus:border-orange-500 rounded-2xl p-4 text-xs font-semibold text-slate-200 outline-none leading-relaxed resize-none"
              />
            </div>

            {/* Event Guidelines Board */}
            <div className="flex flex-col gap-2">
              <label className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
                Subreddit Event Guidelines
              </label>
              <textarea
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                placeholder="Declare active rules or reminders..."
                className="w-full h-28 bg-slate-950/60 border border-slate-800 focus:border-orange-500 rounded-2xl p-4 text-xs font-semibold text-slate-200 outline-none leading-relaxed resize-none"
              />
            </div>
            
            {/* Quick Mod Tools */}
            <div className="bg-slate-950/30 border border-slate-850 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block border-b border-slate-850 pb-2">
                Emergency Incident Commands
              </span>

              <button
                onClick={handleClearModqueue}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-750 text-white font-extrabold text-[10px] uppercase tracking-wider py-3 rounded-xl border border-slate-700 cursor-pointer transition-all active:scale-95"
              >
                <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear/Approve Queue Reports
              </button>
            </div>

          </div>

          <button
            onClick={handleBroadcast}
            className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs uppercase tracking-wider py-3.5 rounded-2xl cursor-pointer shadow-lg shadow-orange-500/10 active:scale-95 transition-all border border-orange-400/20"
          >
            Broadcast Board Updates
          </button>
        </div>

      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ControlRoom />
  </StrictMode>
);
