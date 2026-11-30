import type { Language } from '../types/editor';

export interface TranslationStrings {
  appName: string;
  appTagline: string;
  uploadPhoto: string;
  dropHint: string;
  dropSubHint: string;
  trySample: string;
  undo: string;
  redo: string;
  resetMask: string;
  splitCompare: string;
  download: string;
  printSheet: string;
  fitScreen: string;
  zoom100: string;

  // Ink meter
  inkMeterTitle: string;
  blackInkSaved: string;
  originalBlackInk: string;
  modifiedBlackInk: string;
  totalInkBeforeAfter: string;
  bgInkLabel: string;
  inkWarningDark: string;
  inkSafeGood: string;

  // Background cutout & presets
  cutoutSectionTitle: string;
  autoAiRemove: string;
  autoRemoveOnSelectLabel: string;
  aiProcessing: string;
  aiRunningOverlay: string;
  aiModelNote: string;
  aiErrorFallback: string;

  idSectionTitle: string;
  idToggleLabel: string;
  idInputLabel: string;
  idFormatHint: string;
  idFontSizeLabel: string;
  idStripLabel: string;
  manualToolsLabel: string;
  toolMove: string;
  toolWandErase: string;
  toolWandRestore: string;
  toolBrushRestore: string;
  toolBrushErase: string;
  wandTolerance: string;
  brushSize: string;
  edgeFeather: string;
  wandHint: string;

  bgSectionTitle: string;
  recommendedBadge: string;
  lightnessSlider: string;
  customColor: string;

  // Subject ink saver
  subjectSectionTitle: string;
  blackLiftLabel: string;
  blackLiftHint: string;
  gammaLabel: string;
  ecoGrayscaleLabel: string;

  // Export & Print modal
  downloadModalTitle: string;
  formatLabel: string;
  qualityLabel: string;
  downloadNow: string;
  printModalTitle: string;
  paperSizeLabel: string;
  layoutModeLabel: string;
  layoutSingle: string;
  layoutPassport: string;
  passportSizeLabel: string;
  copiesLabel: string;
  photoScaleLabel: string;
  showCutGuides: string;
  printNow: string;
  close: string;
  printSheetHint: string;
}

const bn: TranslationStrings = {
  appName: 'InkLite',
  appTagline: 'প্রিন্ট কালো কালি সাশ্রয়ী ফটো এডিটর',
  uploadPhoto: 'ছবি আপলোড',
  dropHint: 'এখানে ছবি ড্রপ করুন অথবা ক্লিক করে সিলেক্ট করুন',
  dropSubHint: 'PNG, JPG বা WebP — সম্পূর্ণ আপনার ব্রাউজারেই প্রসেস হবে',
  trySample: 'স্যাম্পল ছবি দিয়ে পরীক্ষা করুন:',
  undo: 'আনডু',
  redo: 'রিডু',
  resetMask: 'রিসেট মাস্ক',
  splitCompare: 'আগে / পরে তুলনা',
  download: 'ডাউনলোড',
  printSheet: 'প্রিন্ট শিট',
  fitScreen: 'ফিট',
  zoom100: '১০০%',

  inkMeterTitle: 'কালো কালি (K) সাশ্রয় মিটার',
  blackInkSaved: 'কালো কালি সাশ্রয়',
  originalBlackInk: 'আসল ছবিতে কালো কালি',
  modifiedBlackInk: 'পরিবর্তিত ছবিতে কালো কালি',
  totalInkBeforeAfter: 'মোট কালি (CMYK):',
  bgInkLabel: 'ব্যাকগ্রাউন্ড কালো কালি:',
  inkWarningDark: 'সতর্কতা: গাঢ় ব্যাকগ্রাউন্ড দিলে প্রিন্টারে কালো কালি দ্রুত শেষ হবে।',
  inkSafeGood: 'ইংক-সেভার: হাল্কা ধূসর ব্যাকগ্রাউন্ডে প্রিন্ট করলে খুব কম কালি পড়বে।',

  cutoutSectionTitle: '১. ব্যাকগ্রাউন্ড রিমুভ ও রিফাইন',
  autoAiRemove: 'অটো ব্যাকগ্রাউন্ড রিমুভ (AI)',
  autoRemoveOnSelectLabel: 'ছবি সিলেক্ট করলেই অটো ব্যাকগ্রাউন্ড পরিবর্তন',
  aiProcessing: 'AI ব্যাকগ্রাউন্ড আলাদা করছে...',
  aiRunningOverlay: 'ছবির ব্যাকগ্রাউন্ড অটো পরিবর্তন হচ্ছে...',
  aiModelNote: 'প্রথমবার AI মডেল ডাউনলোড হতে কয়েক সেকেন্ড লাগতে পারে, এরপর অফলাইনে কাজ করবে।',
  aiErrorFallback: 'AI মডেল লোড হয়নি — নিচের ম্যাজিক ওয়ান্ড বা ব্রাশ ব্যবহার করুন।',

  idSectionTitle: 'আইডি নাম্বার (ছবির নিচে)',
  idToggleLabel: 'ছবির নিচে আইডি নাম্বার দেখান',
  idInputLabel: 'আইডি নাম্বার লিখুন (Format: 014-056-112)',
  idFormatHint: '৯টি সংখ্যা লিখলেই স্বয়ংক্রিয়ভাবে 014-056-112 ফরম্যাট হবে।',
  idFontSizeLabel: 'আইডি লেখার সাইজ',
  idStripLabel: 'লেখার পেছনে হাল্কা সাদা পিল রাখুন',
  manualToolsLabel: 'ম্যানুয়াল টুলস',
  toolMove: 'দেখুন / প্যান',
  toolWandErase: 'ম্যাজিক ওয়ান্ড (মুছুন)',
  toolWandRestore: 'ম্যাজিক ওয়ান্ড (ফিরান)',
  toolBrushRestore: 'ব্রাশ (ফিরান)',
  toolBrushErase: 'ইরেজার (মুছুন)',
  wandTolerance: 'কালার টলারেন্স',
  brushSize: 'ব্রাশের সাইজ',
  edgeFeather: 'এজ সফটনেস (Feather)',
  wandHint: 'টিপস: ছবির ব্যাকগ্রাউন্ডে ক্লিক করলে কাছাকাছি রঙ স্বয়ংক্রিয়ভাবে মুছে যাবে।',

  bgSectionTitle: '২. হাল্কা ধূসর / ইংক-সেভার ব্যাকগ্রাউন্ড',
  recommendedBadge: 'প্রস্তাবিত',
  lightnessSlider: 'ধূসর উজ্জ্বলতা (Lightness)',
  customColor: 'কাস্টম কালার',

  subjectSectionTitle: '৩. সাবজেক্ট ইংক-সেভার (ঐচ্ছিক)',
  blackLiftLabel: 'কালো শ্যাডো হাল্কা করুন (Black Lift)',
  blackLiftHint: 'গাঢ় কালো চুল/কাপড়কে হাল্কা চারকোল করে প্রিন্টের কালো কালি আরও কমায়।',
  gammaLabel: 'মিডটোন উজ্জ্বলতা (Gamma)',
  ecoGrayscaleLabel: 'ইকো গ্রেস্কেল প্রিন্ট মোড (সাদা-কালো)',

  downloadModalTitle: 'মডিফায়েড ছবি ডাউনলোড করুন',
  formatLabel: 'ফাইল ফরম্যাট',
  qualityLabel: 'JPG কোয়ালিটি',
  downloadNow: 'সেভ করুন',
  printModalTitle: 'প্রিন্ট শিট প্রিভিউ ও প্রিন্ট',
  paperSizeLabel: 'কাগজের সাইজ',
  layoutModeLabel: 'প্রিন্ট লেআউট',
  layoutSingle: 'একক ছবি',
  layoutPassport: 'পাসপোর্ট / আইডি গ্রিড',
  passportSizeLabel: 'পাসপোর্ট সাইজ',
  copiesLabel: 'কপি সংখ্যা',
  photoScaleLabel: 'ছবির আকার',
  showCutGuides: 'কাটার গাইড লাইন দেখান',
  printNow: 'প্রিন্ট করুন',
  close: 'বন্ধ করুন',
  printSheetHint: 'প্রিন্টার ডায়ালগে "Background graphics" চালু রাখুন যাতে হাল্কা ধূসর ব্যাকগ্রাউন্ড প্রিন্ট হয়।',
};

const en: TranslationStrings = {
  appName: 'InkLite',
  appTagline: 'Print Black-Ink Saver Photo Editor',
  uploadPhoto: 'Upload Photo',
  dropHint: 'Drop a photo here or click to browse',
  dropSubHint: 'PNG, JPG, or WebP — processed 100% locally in your browser',
  trySample: 'Or try a sample photo:',
  undo: 'Undo',
  redo: 'Redo',
  resetMask: 'Reset Mask',
  splitCompare: 'Before / After',
  download: 'Download',
  printSheet: 'Print Sheet',
  fitScreen: 'Fit',
  zoom100: '100%',

  inkMeterTitle: 'Black Ink (K) Savings Meter',
  blackInkSaved: 'Black Ink Saved',
  originalBlackInk: 'Original Black Ink',
  modifiedBlackInk: 'Modified Black Ink',
  totalInkBeforeAfter: 'Total Ink (CMYK):',
  bgInkLabel: 'Background Black Ink:',
  inkWarningDark: 'Warning: Darker backgrounds consume heavy black ink when printed.',
  inkSafeGood: 'Ink-Safe: Light gray backdrop prints cleanly with minimal black ink.',

  cutoutSectionTitle: '1. Remove & Refine Background',
  autoAiRemove: 'Auto Remove Background (AI)',
  autoRemoveOnSelectLabel: 'Auto-change background on image select',
  aiProcessing: 'Separating subject with AI...',
  aiRunningOverlay: 'Auto-changing background...',
  aiModelNote: 'First run downloads the local WASM model (~40 MB), then caches it in your browser.',
  aiErrorFallback: 'AI model failed to load — use Magic Wand or Brush tools below.',

  idSectionTitle: 'Bottom ID Number Stamp',
  idToggleLabel: 'Show ID number at bottom of photo',
  idInputLabel: 'Enter ID Number (Format: 014-056-112)',
  idFormatHint: 'Type 9 digits to auto-format as 014-056-112.',
  idFontSizeLabel: 'ID Text Size',
  idStripLabel: 'Light backdrop pill behind ID text',
  manualToolsLabel: 'Manual Refinement',
  toolMove: 'Pan / Inspect',
  toolWandErase: 'Magic Wand (Erase)',
  toolWandRestore: 'Magic Wand (Restore)',
  toolBrushRestore: 'Restore Brush',
  toolBrushErase: 'Erase Brush',
  wandTolerance: 'Color Tolerance',
  brushSize: 'Brush Size',
  edgeFeather: 'Edge Feather',
  wandHint: 'Tip: Click any background area with Magic Wand to clear contiguous colors.',

  bgSectionTitle: '2. Light Gray / Ink-Saver Backdrop',
  recommendedBadge: 'Recommended',
  lightnessSlider: 'Gray Lightness',
  customColor: 'Custom Color',

  subjectSectionTitle: '3. Subject Ink-Saver (Optional)',
  blackLiftLabel: 'Soften Pure Blacks (Black Lift)',
  blackLiftHint: 'Lifts solid black shadows to charcoal so dark hair/clothes use less black ink.',
  gammaLabel: 'Midtone Brightness (Gamma)',
  ecoGrayscaleLabel: 'Eco Grayscale Print Mode',

  downloadModalTitle: 'Download Modified Image',
  formatLabel: 'File Format',
  qualityLabel: 'JPG Quality',
  downloadNow: 'Save Image',
  printModalTitle: 'Print Sheet Preview & Print',
  paperSizeLabel: 'Paper Size',
  layoutModeLabel: 'Sheet Layout',
  layoutSingle: 'Single Photo',
  layoutPassport: 'Passport / ID Grid',
  passportSizeLabel: 'Passport Size',
  copiesLabel: 'Number of Copies',
  photoScaleLabel: 'Photo Size',
  showCutGuides: 'Show Cut Guides',
  printNow: 'Print Now',
  close: 'Close',
  printSheetHint: 'Enable "Background graphics" in your browser print dialog so the light gray backdrop prints.',
};

export const TRANSLATIONS: Record<Language, TranslationStrings> = { bn, en };
