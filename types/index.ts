export enum InputMode {
  MOUSE = 'MOUSE',
  HAND = 'HAND',
}

export enum Gesture {
  NONE = 'NONE',
  OPEN = 'OPEN',
  POINT = 'POINT',
  PINCH = 'PINCH',
  FIST = 'FIST',
}

export enum CardType {
  MAJOR = 'MAJOR',
  MINOR = 'MINOR',
}

export enum CardSuit {
  TRUMP = 'TRUMP',      // 大阿卡纳
  WANDS = 'WANDS',      // 权杖 (火)
  CUPS = 'CUPS',        // 圣杯 (水)
  SWORDS = 'SWORDS',    // 宝剑 (风)
  PENTACLES = 'PENTACLES' // 星币 (土)
}

export interface CardData {
  id: number;
  type: CardType;
  suit: CardSuit;
  name: string;
  name_cn: string; // Chinese name for display
  image: string;
  meaningUpright: string;
  meaningReversed: string;
}

export interface DrawResult {
  card: CardData;
  isReversed: boolean;
  timestamp: number;
}

export interface HandInputState {
  x: number; // Normalized 0-1 screen coordinates
  y: number;
  gesture: Gesture;
  isActive: boolean; // Is hand detected
}

