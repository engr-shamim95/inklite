export type Language = 'bn' | 'en';

export type ToolMode =
  | 'move'
  | 'wand-erase'
  | 'wand-restore'
  | 'brush-restore'
  | 'brush-erase';

export interface BackgroundPreset {
  id: string;
  labelBn: string;
  labelEn: string;
  hex: string;
  recommended?: boolean;
}

export interface IdStampOptions {
  enabled: boolean;
  value: string;
  fontSizePercent: number;
  textColor: string;
  showBackdropStrip: boolean;
}

export interface InkSaverOptions {
  backgroundColor: string;
  featherRadius: number;
  blackLift: number;
  gamma: number;
  ecoGrayscale: boolean;
  idStamp: IdStampOptions;
}

export interface InkMetrics {
  originalK: number;
  modifiedK: number;
  originalTAC: number;
  modifiedTAC: number;
  blackSavedPercent: number;
  bgKPercent: number;
  bgLuminance: number;
}

export type PaperSize = 'a4' | 'letter' | '4x6';
export type PrintLayoutMode = 'single' | 'passport';
export type PassportFormat = '35x45' | '2x2in';
