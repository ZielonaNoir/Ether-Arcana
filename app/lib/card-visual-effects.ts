/**
 * 塔罗牌视觉效果分类系统
 * 根据牌的类型、花色、牌意自动应用对应的全息视觉效果
 */

import { CardData, CardType, CardSuit } from '../../types';

/**
 * 视觉效果类型
 */
export type VisualRarity = 
  | 'rare holo'           // 基础全息
  | 'rare holo galaxy'    // 银河全息
  | 'rare holo v'        // V卡效果
  | 'rare holo vmax'     // VMAX效果
  | 'rare holo vstar'    // VSTAR效果
  | 'rare ultra'         // 全图效果
  | 'rare rainbow'       // 彩虹秘密
  | 'rare secret';       // 黄金秘密

/**
 * 元素效果类型
 */
export type ElementEffect = 'fire' | 'water' | 'air' | 'earth' | 'none';

/**
 * 增强效果类型
 */
export type EnhancementType = 'ace' | 'court' | 'none';

/**
 * 视觉效果配置
 */
export interface CardVisualConfig {
  rarity: VisualRarity;
  elementEffect: ElementEffect;
  enhancement: EnhancementType;
  isPositive: boolean;
  isChallenge: boolean;
}

/**
 * 根据大阿卡纳 ID 获取视觉效果
 */
function getMajorArcanaRarity(id: number): VisualRarity {
  if (id >= 0 && id <= 2) return 'rare holo';           // The Fool, The Magician, The High Priestess
  if (id >= 3 && id <= 5) return 'rare holo galaxy';    // The Empress, The Emperor, The Hierophant
  if (id >= 6 && id <= 8) return 'rare holo v';         // The Lovers, The Chariot, Strength
  if (id >= 9 && id <= 11) return 'rare holo vmax';     // The Hermit, Wheel of Fortune, Justice
  if (id >= 12 && id <= 14) return 'rare holo vstar';   // The Hanged Man, Death, Temperance
  if (id >= 15 && id <= 17) return 'rare ultra';        // The Devil, The Tower, The Star
  if (id >= 18 && id <= 21) return 'rare rainbow';      // The Moon, The Sun, Judgement, The World
  return 'rare holo'; // 默认
}

/**
 * 根据小阿卡纳花色获取视觉效果
 */
function getMinorArcanaRarity(suit: CardSuit): VisualRarity {
  switch (suit) {
    case CardSuit.WANDS:
      return 'rare holo';        // 权杖/火
    case CardSuit.CUPS:
      return 'rare holo galaxy'; // 圣杯/水
    case CardSuit.SWORDS:
      return 'rare holo v';      // 宝剑/风
    case CardSuit.PENTACLES:
      return 'rare secret';      // 星币/土
    default:
      return 'rare holo';
  }
}

/**
 * 根据花色获取元素效果
 */
function getElementEffect(suit: CardSuit): ElementEffect {
  switch (suit) {
    case CardSuit.WANDS:
      return 'fire';   // 权杖/火
    case CardSuit.CUPS:
      return 'water';  // 圣杯/水
    case CardSuit.SWORDS:
      return 'air';    // 宝剑/风
    case CardSuit.PENTACLES:
      return 'earth';  // 星币/土
    default:
      return 'none';
  }
}

/**
 * 检查是否为 Ace 牌
 */
function isAce(card: CardData): boolean {
  if (card.type === CardType.MAJOR) return false;
  return card.name.toLowerCase().includes('ace');
}

/**
 * 检查是否为宫廷牌
 */
function isCourtCard(card: CardData): boolean {
  if (card.type === CardType.MAJOR) return false;
  const name = card.name.toLowerCase();
  return name.includes('page') || 
         name.includes('knight') || 
         name.includes('queen') || 
         name.includes('king');
}

/**
 * 获取增强效果类型
 */
function getEnhancement(card: CardData): EnhancementType {
  if (isAce(card)) return 'ace';
  if (isCourtCard(card)) return 'court';
  return 'none';
}

/**
 * 获取卡片视觉效果配置
 */
export function getCardVisualConfig(card: CardData, _isReversed: boolean = false): CardVisualConfig {
  // 获取基础视觉效果
  const rarity = card.type === CardType.MAJOR
    ? getMajorArcanaRarity(card.id)
    : getMinorArcanaRarity(card.suit);

  // 获取元素效果
  const elementEffect = card.type === CardType.MAJOR
    ? 'none'
    : getElementEffect(card.suit);

  // 获取增强效果
  const enhancement = getEnhancement(card);

  // 判断牌意倾向（简化版：根据牌名和含义关键词）
  const positiveKeywords = ['love', 'joy', 'success', 'hope', 'strength', 'sun', 'star', 'world'];
  const challengeKeywords = ['death', 'devil', 'tower', 'hanged', 'sword', 'conflict'];
  
  const cardText = `${card.name} ${card.meaningUpright} ${card.meaningReversed}`.toLowerCase();
  const isPositive = positiveKeywords.some(keyword => cardText.includes(keyword));
  const isChallenge = challengeKeywords.some(keyword => cardText.includes(keyword));

  return {
    rarity,
    elementEffect,
    enhancement,
    isPositive,
    isChallenge,
  };
}

/**
 * 获取卡片数据属性（用于 CSS 选择器）
 */
export function getCardDataAttributes(card: CardData, isReversed: boolean = false): Record<string, string> {
  const config = getCardVisualConfig(card, isReversed);

  return {
    'data-rarity': config.rarity,
    'data-effect': config.elementEffect,
    'data-enhancement': config.enhancement,
    'data-orientation': isReversed ? 'reversed' : 'upright',
    'data-type': card.type === CardType.MAJOR ? 'major' : 'minor',
    'data-suit': card.suit.toLowerCase(),
    'data-positive': config.isPositive ? 'true' : 'false',
    'data-challenge': config.isChallenge ? 'true' : 'false',
  };
}

/**
 * 获取卡片 CSS 类名
 */
export function getCardClassName(card: CardData, isReversed: boolean = false): string {
  const config = getCardVisualConfig(card, isReversed);
  const classes: string[] = ['card'];

  // 添加稀有度类
  classes.push(config.rarity);

  // 添加元素效果类（仅小阿卡纳）
  if (config.elementEffect !== 'none') {
    classes.push(`element-${config.elementEffect}`);
  }

  // 添加增强效果类
  if (config.enhancement !== 'none') {
    classes.push(`enhancement-${config.enhancement}`);
  }

  // 添加方向类
  classes.push(isReversed ? 'reversed' : 'upright');

  // 添加牌意倾向类
  if (config.isPositive) {
    classes.push('positive');
  }
  if (config.isChallenge) {
    classes.push('challenge');
  }

  return classes.join(' ');
}

