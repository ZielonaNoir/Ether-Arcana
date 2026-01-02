import { CardData, CardType, CardSuit } from '../../types';

// --- IMAGE SOURCE: Local files (downloaded from steve-p.org) ---
// 图片已下载到 public/images/cards/ 目录
const LOCAL_IMAGE_BASE = "/images/cards/";

// Helper to construct local image URLs
const getCardUrl = (suitCode: string, rankCode: string) => {
  return `${LOCAL_IMAGE_BASE}sm_RWSa-${suitCode}-${rankCode}.webp`;
};

// --- PROCEDURAL CARD BACK (SVG DATA URI) ---
// A mystic design with Blue/Black gradient, Noise, and Gold Geometry (Hexagram)
const cardBackSvg = `
<svg xmlns='http://www.w3.org/2000/svg' width='512' height='896' viewBox='0 0 512 896'>
  <defs>
    <filter id='noise' x='0' y='0'>
      <feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/>
      <feColorMatrix type='matrix' values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.15 0'/>
    </filter>
    <radialGradient id='grad' cx='50%' cy='50%' r='60%' fx='50%' fy='50%'>
      <stop offset='0%' style='stop-color:#172554;stop-opacity:1' />
      <stop offset='100%' style='stop-color:#020617;stop-opacity:1' />
    </radialGradient>
    <linearGradient id='gold' x1='0%' y1='0%' x2='100%' y2='100%'>
       <stop offset='0%' style='stop-color:#ca8a04;stop-opacity:1' />
       <stop offset='50%' style='stop-color:#fde047;stop-opacity:1' />
       <stop offset='100%' style='stop-color:#ca8a04;stop-opacity:1' />
    </linearGradient>
  </defs>
  
  <!-- Base Background -->
  <rect width='100%' height='100%' fill='url(#grad)'/>
  <rect width='100%' height='100%' filter='url(#noise)' opacity='0.5'/>
  
  <!-- Borders -->
  <rect x='20' y='20' width='472' height='856' fill='none' stroke='url(#gold)' stroke-width='4'/>
  <rect x='35' y='35' width='442' height='826' fill='none' stroke='url(#gold)' stroke-width='1' opacity='0.4'/>
  
  <!-- Center Geometry: Hexagram & Circles -->
  <g transform='translate(256, 448)'>
    <!-- Outer Rings -->
    <circle r='160' fill='none' stroke='url(#gold)' stroke-width='1' opacity='0.3' stroke-dasharray='10, 5'/>
    <circle r='140' fill='none' stroke='url(#gold)' stroke-width='2'/>
    
    <!-- Hexagram (Two Triangles) -->
    <g opacity='0.9'>
        <path d='M0 -140 L121.2 70 L-121.2 70 Z' fill='none' stroke='url(#gold)' stroke-width='2'/>
        <path d='M0 140 L-121.2 -70 L121.2 -70 Z' fill='none' stroke='url(#gold)' stroke-width='2'/>
    </g>

    <!-- Inner Eye / Core -->
    <circle r='40' fill='url(#gold)' opacity='0.1'/>
    <circle r='5' fill='#fde047'/>
  </g>
  
  <!-- Corner Accents -->
  <circle cx='60' cy='60' r='10' fill='none' stroke='url(#gold)' stroke-width='1'/>
  <circle cx='452' cy='60' r='10' fill='none' stroke='url(#gold)' stroke-width='1'/>
  <circle cx='60' cy='836' r='10' fill='none' stroke='url(#gold)' stroke-width='1'/>
  <circle cx='452' cy='836' r='10' fill='none' stroke='url(#gold)' stroke-width='1'/>
</svg>
`.trim().replace(/\n/g, ' ').replace(/>\s+</g, '><');

export const CARD_BACK_URL = `data:image/svg+xml,${encodeURIComponent(cardBackSvg)}`;

// --- HELPER FOR MINOR ARCANA SUFFIXES ---
const getRankCode = (index: number): string => {
  if (index === 0) return '0A'; // Ace
  if (index >= 1 && index <= 8) return `0${index + 1}`; // 2-9
  if (index === 9) return '10'; // 10
  if (index === 10) return 'J1'; // Page
  if (index === 11) return 'J2'; // Knight
  if (index === 12) return 'QU'; // Queen
  if (index === 13) return 'KI'; // King
  return '00';
};

// --- MAJOR ARCANA (22 Cards) ---
export const MAJOR_ARCANA: CardData[] = [
  { id: 0, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Fool", name_cn: "愚者", image: getCardUrl('T', '00'), meaningUpright: "Beginnings, innocence, spontaneity, a free spirit", meaningReversed: "Holding back, recklessness, risk-taking" },
  { id: 1, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Magician", name_cn: "魔术师", image: getCardUrl('T', '01'), meaningUpright: "Manifestation, resourcefulness, power, inspired action", meaningReversed: "Manipulation, poor planning, untapped talents" },
  { id: 2, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The High Priestess", name_cn: "女祭司", image: getCardUrl('T', '02'), meaningUpright: "Intuition, sacred knowledge, divine feminine, subconscious", meaningReversed: "Secrets, disconnected from intuition, withdrawal" },
  { id: 3, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Empress", name_cn: "皇后", image: getCardUrl('T', '03'), meaningUpright: "Femininity, beauty, nature, nurturing, abundance", meaningReversed: "Creative block, dependence on others" },
  { id: 4, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Emperor", name_cn: "皇帝", image: getCardUrl('T', '04'), meaningUpright: "Authority, establishment, structure, a father figure", meaningReversed: "Domination, excessive control, lack of discipline" },
  { id: 5, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Hierophant", name_cn: "教皇", image: getCardUrl('T', '05'), meaningUpright: "Spiritual wisdom, religious beliefs, conformity, tradition", meaningReversed: "Personal beliefs, freedom, challenging status quo" },
  { id: 6, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Lovers", name_cn: "恋人", image: getCardUrl('T', '06'), meaningUpright: "Love, harmony, relationships, values alignment", meaningReversed: "Self-love, disharmony, imbalance, misalignment" },
  { id: 7, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Chariot", name_cn: "战车", image: getCardUrl('T', '07'), meaningUpright: "Control, willpower, success, action, determination", meaningReversed: "Self-discipline, opposition, lack of direction" },
  { id: 8, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "Strength", name_cn: "力量", image: getCardUrl('T', '08'), meaningUpright: "Strength, courage, persuasion, influence, compassion", meaningReversed: "Inner strength, self-doubt, low energy, raw emotion" },
  { id: 9, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Hermit", name_cn: "隐士", image: getCardUrl('T', '09'), meaningUpright: "Soul-searching, introspection, being alone, inner guidance", meaningReversed: "Isolation, loneliness, withdrawal" },
  { id: 10, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "Wheel of Fortune", name_cn: "命运之轮", image: getCardUrl('T', '10'), meaningUpright: "Good luck, karma, life cycles, destiny, a turning point", meaningReversed: "Bad luck, resistance to change, breaking cycles" },
  { id: 11, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "Justice", name_cn: "正义", image: getCardUrl('T', '11'), meaningUpright: "Justice, fairness, truth, cause and effect, law", meaningReversed: "Unfairness, lack of accountability, dishonesty" },
  { id: 12, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Hanged Man", name_cn: "倒吊人", image: getCardUrl('T', '12'), meaningUpright: "Pause, surrender, letting go, new perspectives", meaningReversed: "Delays, resistance, stalling, indecision" },
  { id: 13, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "Death", name_cn: "死神", image: getCardUrl('T', '13'), meaningUpright: "Endings, change, transformation, transition", meaningReversed: "Resistance to change, personal transformation" },
  { id: 14, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "Temperance", name_cn: "节制", image: getCardUrl('T', '14'), meaningUpright: "Balance, moderation, patience, purpose", meaningReversed: "Imbalance, excess, self-healing, re-alignment" },
  { id: 15, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Devil", name_cn: "恶魔", image: getCardUrl('T', '15'), meaningUpright: "Shadow self, attachment, addiction, restriction", meaningReversed: "Releasing limiting beliefs, exploring dark thoughts" },
  { id: 16, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Tower", name_cn: "高塔", image: getCardUrl('T', '16'), meaningUpright: "Sudden change, upheaval, chaos, revelation, awakening", meaningReversed: "Personal transformation, fear of change, averting disaster" },
  { id: 17, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Star", name_cn: "星星", image: getCardUrl('T', '17'), meaningUpright: "Hope, faith, purpose, renewal, spirituality", meaningReversed: "Lack of faith, despair, self-trust, disconnection" },
  { id: 18, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Moon", name_cn: "月亮", image: getCardUrl('T', '18'), meaningUpright: "Illusion, fear, anxiety, subconscious, intuition", meaningReversed: "Release of fear, repressed emotion, inner confusion" },
  { id: 19, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The Sun", name_cn: "太阳", image: getCardUrl('T', '19'), meaningUpright: "Positivity, fun, warmth, success, vitality", meaningReversed: "Inner child, feeling down, overly optimistic" },
  { id: 20, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "Judgement", name_cn: "审判", image: getCardUrl('T', '20'), meaningUpright: "Judgement, rebirth, inner calling, absolution", meaningReversed: "Self-doubt, inner critic, ignoring the call" },
  { id: 21, type: CardType.MAJOR, suit: CardSuit.TRUMP, name: "The World", name_cn: "世界", image: getCardUrl('T', '21'), meaningUpright: "Completion, integration, accomplishment, travel", meaningReversed: "Seeking personal closure, short-cuts, delays" }
];

// --- HELPER FOR MINOR ARCANA ---
const createMinor = (
  offsetId: number,
  suit: CardSuit, 
  suitCode: string, // W, C, S, P
  suitName: string,
  suitNameCn: string,
  definitions: { name: string, cn: string, up: string, rev: string }[]
): CardData[] => {
  return definitions.map((def, index) => {
    return {
      id: offsetId + index,
      type: CardType.MINOR,
      suit: suit,
      name: `${def.name} of ${suitName}`,
      name_cn: `${suitNameCn}${def.cn}`,
      image: getCardUrl(suitCode, getRankCode(index)),
      meaningUpright: def.up,
      meaningReversed: def.rev
    };
  });
};

// --- DEFINITIONS ---

const wandsDefs = [
  { name: "Ace", cn: "首牌", up: "Inspiration, new opportunities, growth, potential", rev: "Delays, lack of motivation" },
  { name: "Two", cn: "二", up: "Future planning, progress, decisions, discovery", rev: "Fear of unknown, lack of planning" },
  { name: "Three", cn: "三", up: "Progress, expansion, foresight, overseas opportunities", rev: "Playing small, lack of foresight" },
  { name: "Four", cn: "四", up: "Celebration, joy, harmony, relaxation, homecoming", rev: "Lack of support, transience" },
  { name: "Five", cn: "五", up: "Conflict, disagreements, competition, tension", rev: "Conflict avoidance, diversity of opinion" },
  { name: "Six", cn: "六", up: "Success, public recognition, progress, self-confidence", rev: "Egotism, disrepute, lack of confidence" },
  { name: "Seven", cn: "七", up: "Challenge, competition, protection, perseverance", rev: "Giving up, overwhelmed, overly protective" },
  { name: "Eight", cn: "八", up: "Movement, fast paced change, action, alignment", rev: "Delays, frustration, resisting change" },
  { name: "Nine", cn: "九", up: "Resilience, courage, persistence, test of faith", rev: "On edge, defensive, hesitant" },
  { name: "Ten", cn: "十", up: "Burden, extra responsibility, hard work, completion", rev: "Doing it all, carrying the burden" },
  { name: "Page", cn: "侍从", up: "Inspiration, ideas, discovery, limitless potential", rev: "Newly found ideas, redirecting energy" },
  { name: "Knight", cn: "骑士", up: "Energy, passion, inspired action, adventure", rev: "Passion project, haste, scattered energy" },
  { name: "Queen", cn: "王后", up: "Courage, confidence, independence, social butterfly", rev: "Self-respect, self-confidence, introverted" },
  { name: "King", cn: "国王", up: "Natural-born leader, vision, entrepreneur, honour", rev: "Impulsiveness, haste, high expectations" }
];

const cupsDefs = [
  { name: "Ace", cn: "首牌", up: "Love, new relationships, compassion, creativity", rev: "Self-love, intuition, repressed emotions" },
  { name: "Two", cn: "二", up: "Unified love, partnership, mutual attraction", rev: "Self-love, break-ups, disharmony" },
  { name: "Three", cn: "三", up: "Celebration, friendship, creativity, collaborations", rev: "Independence, alone time, partying" },
  { name: "Four", cn: "四", up: "Meditation, contemplation, apathy, re-evaluation", rev: "Retreat, withdrawal, checking in" },
  { name: "Five", cn: "五", up: "Regret, failure, disappointment, pessimism", rev: "Personal setbacks, self-forgiveness, moving on" },
  { name: "Six", cn: "六", up: "Revisiting the past, childhood memories, innocence", rev: "Living in the past, forgiveness" },
  { name: "Seven", cn: "七", up: "Opportunities, choices, wishful thinking, illusion", rev: "Alignment, values, overwhelmed by choices" },
  { name: "Eight", cn: "八", up: "Disappointment, abandonment, withdrawal, escapism", rev: "Trying one more time, indecision" },
  { name: "Nine", cn: "九", up: "Contentment, satisfaction, gratitude, wish come true", rev: "Materialism, dissatisfaction, indulgence" },
  { name: "Ten", cn: "十", up: "Divine love, blissful relationships, harmony", rev: "Disconnection, misaligned values" },
  { name: "Page", cn: "侍从", up: "Creative opportunities, intuitive messages, curiosity", rev: "New ideas, doubting intuition, blocks" },
  { name: "Knight", cn: "骑士", up: "Creativity, romance, charm, imagination, beauty", rev: "Overactive imagination, unrealistic, jealous" },
  { name: "Queen", cn: "王后", up: "Compassionate, caring, emotionally stable, intuitive", rev: "Inner feelings, self-care, co-dependency" },
  { name: "King", cn: "国王", up: "Emotionally balanced, compassionate, diplomatic", rev: "Self-compassion, inner feelings, moodiness" }
];

const swordsDefs = [
  { name: "Ace", cn: "首牌", up: "Breakthroughs, new ideas, mental clarity, success", rev: "Inner clarity, re-thinking an idea" },
  { name: "Two", cn: "二", up: "Difficult decisions, weighing up options, an impasse", rev: "Indecision, confusion, information overload" },
  { name: "Three", cn: "三", up: "Heartbreak, emotional pain, sorrow, grief, hurt", rev: "Negative self-talk, releasing pain, optimism" },
  { name: "Four", cn: "四", up: "Rest, relaxation, meditation, contemplation", rev: "Exhaustion, burn-out, deep contemplation" },
  { name: "Five", cn: "五", up: "Conflict, disagreements, competition, defeat", rev: "Reconciliation, making amends, past resentment" },
  { name: "Six", cn: "六", up: "Transition, change, rite of passage, releasing baggage", rev: "Personal transition, resistance to change" },
  { name: "Seven", cn: "七", up: "Betrayal, deception, getting away with something", rev: "Imposter syndrome, self-deceit, secrets" },
  { name: "Eight", cn: "八", up: "Negative thoughts, self-imposed restriction, imprisonment", rev: "Self-limiting beliefs, new perspectives" },
  { name: "Nine", cn: "九", up: "Anxiety, worry, fear, depression, nightmares", rev: "Inner turmoil, deep-seated fears, secrets" },
  { name: "Ten", cn: "十", up: "Painful endings, deep wounds, betrayal, loss, crisis", rev: "Recovery, regeneration, resisting endings" },
  { name: "Page", cn: "侍从", up: "New ideas, curiosity, thirst for knowledge", rev: "Self-expression, all talk no action" },
  { name: "Knight", cn: "骑士", up: "Ambitious, action-oriented, driven to succeed", rev: "Restless, unfocused, impulsive, burn-out" },
  { name: "Queen", cn: "王后", up: "Independent, unbiased judgement, clear boundaries", rev: "Overly-emotional, easily influenced" },
  { name: "King", cn: "国王", up: "Mental clarity, intellectual power, authority, truth", rev: "Irrational, weak, manipulative" }
];

const pentaclesDefs = [
  { name: "Ace", cn: "首牌", up: "A new financial or career opportunity, abundance", rev: "Lost opportunity, lack of planning" },
  { name: "Two", cn: "二", up: "Multiple priorities, time management, adaptability", rev: "Over-committed, disorganisation" },
  { name: "Three", cn: "三", up: "Teamwork, collaboration, learning, implementation", rev: "Disharmony, misalignment, working alone" },
  { name: "Four", cn: "四", up: "Saving money, security, conservatism, scarcity", rev: "Over-spending, greed, self-protection" },
  { name: "Five", cn: "五", up: "Financial loss, poverty, lack mindset, isolation", rev: "Recovery from financial loss, spiritual poverty" },
  { name: "Six", cn: "六", up: "Giving, receiving, sharing wealth, generosity", rev: "Self-care, unpaid debts, one-sided charity" },
  { name: "Seven", cn: "七", up: "Long-term view, sustainable results, perseverance", rev: "Lack of long-term vision, limited success" },
  { name: "Eight", cn: "八", up: "Apprenticeship, repetitive tasks, mastery, skill", rev: "Self-development, perfectionism" },
  { name: "Nine", cn: "九", up: "Abundance, luxury, self-sufficiency, independence", rev: "Self-worth, over-investment in work" },
  { name: "Ten", cn: "十", up: "Wealth, financial security, family, long-term success", rev: "The dark side of wealth, financial failure" },
  { name: "Page", cn: "侍从", up: "Manifestation, financial opportunity, skill building", rev: "Lack of progress, procrastination" },
  { name: "Knight", cn: "骑士", up: "Hard work, productivity, routine, conservatism", rev: "Self-discipline, boredom, feeling 'stuck'" },
  { name: "Queen", cn: "王后", up: "Nurturing, practical, providing financially", rev: "Financial independence, self-care, conflict" },
  { name: "King", cn: "国王", up: "Wealth, business, leadership, security, discipline", rev: "Financially inept, obsessed with wealth" }
];

// --- CONSTRUCT MINOR ARCANA ---
// Offsets: Major 0-21. Wands 22-35. Cups 36-49. Swords 50-63. Pentacles 64-77.

export const MINOR_ARCANA_WANDS = createMinor(22, CardSuit.WANDS, 'W', "Wands", "权杖", wandsDefs);
export const MINOR_ARCANA_CUPS = createMinor(36, CardSuit.CUPS, 'C', "Cups", "圣杯", cupsDefs);
export const MINOR_ARCANA_SWORDS = createMinor(50, CardSuit.SWORDS, 'S', "Swords", "宝剑", swordsDefs);
export const MINOR_ARCANA_PENTACLES = createMinor(64, CardSuit.PENTACLES, 'P', "Pentacles", "星币", pentaclesDefs);

// --- FULL DECK ---
export const FULL_DECK: CardData[] = [
  ...MAJOR_ARCANA,
  ...MINOR_ARCANA_WANDS,
  ...MINOR_ARCANA_CUPS,
  ...MINOR_ARCANA_SWORDS,
  ...MINOR_ARCANA_PENTACLES
];

