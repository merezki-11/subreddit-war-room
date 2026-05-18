import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useWarRoom } from './hooks/useWarRoom';

export const Splash = () => {
  const {
    warRoomActive,
    isMod,
    username,
    metrics,
    eventRules,
    eventAnnouncement,
    loading,
    refresh,
  } = useWarRoom();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 dark:text-slate-400 font-medium animate-pulse">
            Loading War Room Hub...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-800 dark:text-slate-100 font-sans p-6 md:p-8">
      {/* Custom Styles */}
      <style>{`
        @keyframes radar {
          0% { transform: scale(0.95); opacity: 0.7; }
          50% { transform: scale(1.15); opacity: 0.3; }
          100% { transform: scale(1.35); opacity: 0; }
        }
        .radar-ring {
          animation: radar 2s infinite ease-out;
        }
      `}</style>

      {/* Top Header Card */}
      <div className="w-full max-w-4xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-6 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl shadow-slate-100/50 dark:shadow-none mb-6">
        <div className="flex items-center gap-4">
          {/* Beating Indicator */}
          <div className="relative flex h-10 w-10 items-center justify-center">
            {warRoomActive ? (
              <>
                <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 radar-ring"></span>
                <span className="relative inline-flex rounded-full h-5 w-5 bg-rose-500 shadow-lg shadow-rose-500/50"></span>
              </>
            ) : (
              <>
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-50 radar-ring"></span>
                <span className="relative inline-flex rounded-full h-5 w-5 bg-emerald-500 shadow-lg shadow-emerald-500/50"></span>
              </>
            )}
          </div>

          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 dark:from-white dark:via-slate-100 dark:to-white bg-clip-text text-transparent">
              Subreddit War Room Hub
            </h1>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Live Event Protection System • r/Community
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Active Status Badge */}
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
            warRoomActive
              ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50'
              : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50'
          }`}>
            {warRoomActive ? '🔴 War Room Active' : '🟢 Stand By (Normal)'}
          </div>

          {/* Refresh Button */}
          <button
            onClick={refresh}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title="Refresh Status"
          >
            <svg className="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.253 8H18.2" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Live Broadcast Card */}
        <div className="md:col-span-2 flex flex-col bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl shadow-slate-100/50 dark:shadow-none min-h-[220px]">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <svg className="w-5 h-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
            <h2 className="font-bold text-slate-800 dark:text-slate-100 text-sm md:text-base uppercase tracking-wider">
              Live Broadcast Feed
            </h2>
          </div>

          <div className="flex-1 flex flex-col justify-center bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-900 rounded-xl p-5">
            <p className="text-slate-700 dark:text-slate-300 font-medium text-sm md:text-base leading-relaxed italic text-center">
              "{eventAnnouncement}"
            </p>
          </div>
        </div>

        {/* Live Stats Card */}
        <div className="flex flex-col bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl shadow-slate-100/50 dark:shadow-none justify-between">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10a2 2 0 01-2 2h-2a2 2 0 01-2-2zm0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <h2 className="font-bold text-slate-800 dark:text-slate-100 text-sm md:text-base uppercase tracking-wider">
              Live Protection Stats
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 flex-1">
            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-900 rounded-xl p-4 flex flex-col justify-center items-center">
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {metrics.commentsProcessed}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-1 text-center">
                Scanned
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-900 rounded-xl p-4 flex flex-col justify-center items-center">
              <span className={`text-2xl font-black ${metrics.commentsRemoved > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                {metrics.commentsRemoved}
              </span>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-1 text-center">
                Filtered
              </span>
            </div>
          </div>
        </div>

        {/* Subreddit Guidelines Card (Full width under) */}
        <div className="col-span-1 md:col-span-3 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 shadow-xl shadow-slate-100/50 dark:shadow-none">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <h2 className="font-bold text-slate-800 dark:text-slate-100 text-sm md:text-base uppercase tracking-wider">
              Active Event Guidelines
            </h2>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-900 rounded-xl p-5">
            <div className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              {eventRules}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Navigation & Controls */}
      <div className="w-full max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 mt-auto border-t border-slate-200/60 dark:border-slate-800/60 pt-6">
        <div className="text-xs text-slate-400 dark:text-slate-500 font-medium">
          Logged in as <span className="text-slate-600 dark:text-slate-300 font-bold">u/{username}</span>
          {isMod && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-extrabold uppercase text-[9px]">MOD</span>}
        </div>

        <div className="flex gap-4">
          {/* Moderator Control Room Button */}
          {isMod ? (
            <button
              onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-lg shadow-orange-500/20 hover:shadow-orange-600/30 cursor-pointer transition-all border border-orange-400/20 active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              War Room Control Room
            </button>
          ) : (
            <div className="text-xs text-slate-400 dark:text-slate-600 font-medium italic border border-dashed border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2">
              🛡️ Moderator Control Panel is hidden from public view.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
