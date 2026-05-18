export type SessionReport = {
  startTime: number;
  endTime: number;
  commentsProcessed: number;
  commentsRemoved: number;
  activeMods: string[];
};

export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  isMod: boolean;
  warRoomActive: boolean;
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
};

export type ToggleResponse = {
  type: 'toggle';
  warRoomActive: boolean;
  startTime: number;
};

export type UpdateSettingsResponse = {
  type: 'update_settings';
  success: boolean;
};

export type UpdateRulesAnnouncementResponse = {
  type: 'update_rules_announcement';
  success: boolean;
};

export type ClearQueueResponse = {
  type: 'clear_queue';
  success: boolean;
  count: number;
};
