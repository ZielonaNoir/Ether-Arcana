'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Loader } from '@react-three/drei';
import VisionController from './components/VisionController';
import Experience from './components/Experience';
import { HistoryCard, TarotCardDisplay } from './components/TarotCardDisplay';
import QuestionInput from './components/QuestionInput';
import AIInterpretation, { InterpretationStyle } from './components/AIInterpretation';
import StyleSelector from './components/StyleSelector';
import ChatInterface from './components/ChatInterface';
import SpreadAnalysis from './components/SpreadAnalysis';
import VoiceChat from './components/VoiceChat';
import CreditDisplay from './components/CreditDisplay';
import AuthModal from './components/AuthModal';
import UserProfile from './components/UserProfile';
import { onAuthStateChange, getCurrentUser } from './lib/auth';
import { saveDrawHistory, getDrawHistory } from './lib/draw-history';
import { InputMode, Gesture, HandInputState, DrawResult, CardData } from '../types';
import { User } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// Home Page Component
// ------------------------------------------------------------------
const HomePage = ({ 
    onStart
}: { 
    onStart: (mode: InputMode) => void;
}) => {
    const handleModeSelect = (mode: InputMode) => {
        onStart(mode);
    };

    return (
        <div className="relative w-full h-screen flex flex-col items-center justify-center bg-slate-900 text-amber-50 overflow-hidden">
            {/* Background Decor */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#1e293b_0%,#020617_100%)] opacity-80" />
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")' }}></div>

            <div className="z-10 text-center space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-1000">
                <div className="space-y-2">
                    <h1 className="text-6xl md:text-8xl font-serif tracking-widest text-amber-100 cinzel drop-shadow-[0_0_15px_rgba(251,191,36,0.3)]">
                        ETHER ARCANA
                    </h1>
                    <p className="text-amber-200/50 text-sm md:text-base tracking-[0.5em] uppercase font-light">
                        Digital Tarot Divination
                    </p>
                </div>

                <div className="flex flex-col md:flex-row gap-6 mt-12">
                    <button 
                        onClick={() => handleModeSelect(InputMode.MOUSE)}
                        className="group relative px-8 py-4 bg-slate-800/50 border border-slate-700 hover:border-amber-500/50 hover:bg-slate-800 transition-all duration-300 rounded-sm w-64 backdrop-blur-sm"
                    >
                        <div className="absolute inset-0 bg-amber-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="block text-2xl mb-2">🔮</span>
                        <span className="block font-serif text-lg tracking-wider text-slate-200 group-hover:text-amber-100">Mouse Input</span>
                        <span className="text-xs text-slate-500 uppercase tracking-widest mt-1 block">Precision Control</span>
                    </button>

                    <button 
                        onClick={() => handleModeSelect(InputMode.HAND)}
                        className="group relative px-8 py-4 bg-slate-800/50 border border-slate-700 hover:border-indigo-500/50 hover:bg-slate-800 transition-all duration-300 rounded-sm w-64 backdrop-blur-sm"
                    >
                        <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="block text-2xl mb-2">✋</span>
                        <span className="block font-serif text-lg tracking-wider text-slate-200 group-hover:text-indigo-100">Camera Input</span>
                        <span className="text-xs text-slate-500 uppercase tracking-widest mt-1 block">Gesture Control (Beta)</span>
                    </button>
                </div>
            </div>
            
            <div className="absolute bottom-8 text-slate-600 text-xs font-mono">
                v2.0.0 | Atomos Core
            </div>
        </div>
    );
};

// ------------------------------------------------------------------
// Game Page Component
// ------------------------------------------------------------------
const GamePage = ({ 
    mode, 
    onExit, 
    userQuestion 
}: { 
    mode: InputMode;
    onExit: () => void;
    userQuestion?: string;
}) => {
    const [history, setHistory] = useState<DrawResult[]>([]);
    const drawnIds = useMemo(() => new Set(history.map(h => h.card.id)), [history]);
    const inputState = useRef<HandInputState>({
        x: 0.5, y: 0.5, gesture: Gesture.NONE, isActive: false
    });
    const [revealedCard, setRevealedCard] = useState<{ card: CardData; isReversed: boolean } | null>(null);
    const [showInterpretation, setShowInterpretation] = useState<boolean>(false);
    const [showChat, setShowChat] = useState<boolean>(false);
    const [showSpreadAnalysis, setShowSpreadAnalysis] = useState<boolean>(false);
    const [showVoiceChat, setShowVoiceChat] = useState<boolean>(false);
    const [showAuth, setShowAuth] = useState<boolean>(false);
    const [user, setUser] = useState<User | null>(null);
    const [interpretationStyle, setInterpretationStyle] = useState<InterpretationStyle>('standard');

    const handleInputUpdate = (state: HandInputState) => {
        inputState.current = state;
    };

    const handleCardDraw = async (result: DrawResult) => {
        // 检查免费次数或积分
        if (user) {
            const { canDrawFree, consumeCredits, incrementFreeDraws } = await import('./lib/credits-supabase');
            const { CREDIT_COSTS } = await import('./lib/credits-supabase');
            
            try {
                if (await canDrawFree()) {
                    // 使用免费次数
                    await incrementFreeDraws();
                } else {
                    // 检查积分
                    const { hasEnoughCredits } = await import('./lib/credits-supabase');
                    if (!(await hasEnoughCredits(CREDIT_COSTS.DRAW_CARD))) {
                        alert(`免费次数已用完，需要 ${CREDIT_COSTS.DRAW_CARD} 积分才能抽牌。请先充值。`);
                        return;
                    }
                    // 扣费
                    const success = await consumeCredits(CREDIT_COSTS.DRAW_CARD, '抽牌');
                    if (!success) {
                        alert('积分扣费失败，请稍后重试');
                        return;
                    }
                }
            } catch (error) {
                console.error('Failed to check credits:', error);
                alert('检查积分时出错，请稍后重试');
                return;
            }
        }

        setHistory(prev => [result, ...prev]);
        // 保存到数据库
        try {
            await saveDrawHistory(result, userQuestion);
        } catch (error) {
            console.error('Failed to save draw history:', error);
        }
    };

    const handleCardClick = (card: CardData, isReversed: boolean) => {
        setRevealedCard({ card, isReversed });
    };

    const [currentMode, setCurrentMode] = useState(mode);
    const [hoverTiltLoaded, setHoverTiltLoaded] = useState(false);

    // 检查用户认证状态并加载历史
    useEffect(() => {
        const checkUserAndLoadHistory = async () => {
            const currentUser = await getCurrentUser();
            setUser(currentUser);
            
            // 加载抽牌历史
            if (currentUser) {
                try {
                    const savedHistory = await getDrawHistory(100);
                    setHistory(savedHistory);
                } catch (error) {
                    console.error('Failed to load draw history:', error);
                }
            }
        };

        checkUserAndLoadHistory();

        // 监听认证状态变化
        const { data: { subscription } } = onAuthStateChange((currentUser) => {
            setUser(currentUser);
            // 用户登录后加载历史
            if (currentUser) {
                getDrawHistory(100).then(savedHistory => {
                    setHistory(savedHistory);
                }).catch(error => {
                    console.error('Failed to load draw history:', error);
                });
            } else {
                // 用户登出后清空历史
                setHistory([]);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // 动态加载 hover-tilt Web Component（仅在客户端）
    useEffect(() => {
        if (typeof window !== 'undefined') {
            import('hover-tilt/web-component')
                .then(() => {
                    setHoverTiltLoaded(true);
                })
                .catch((err) => {
                    console.warn('Failed to load hover-tilt:', err);
                });
        }
    }, []);

    return (
        <div className="relative w-full h-screen bg-slate-900">
            {/* 3D Scene - Key forces remount on mode change just in case, though we are in a fresh GamePage component */}
            <div className="absolute inset-0 z-0">
                <Experience 
                    key={currentMode} 
                    inputState={inputState} 
                    onCardDraw={handleCardDraw} 
                    drawnIds={drawnIds}
                />
            </div>

            {/* 2D Hover Tilt Overlay - 点击历史记录卡片时显示 */}
            {revealedCard && hoverTiltLoaded && (
                <>
                    {/* 背景遮罩 - 可点击关闭，淡入动画 */}
                    <div 
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in z-20 cursor-pointer"
                        onClick={() => setRevealedCard(null)}
                    />
                    
                    {/* 卡片容器 - 缩放和淡入动画 */}
                    <div 
                        className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                    >
                        <div 
                            className="pointer-events-auto relative animate-scale-in"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {React.createElement('hover-tilt', {
                                'tilt-factor': '1.5',
                                'scale-factor': '1.05',
                                'glare': 'true',
                                'glare-max-opacity': '0.3',
                                'glare-color': '#ffffff',
                                'glare-position': 'all',
                                'glare-border-radius': '8px',
                            }, (
                                <div className="w-64 h-[448px] overflow-hidden rounded-lg">
                                    <TarotCardDisplay
                                        card={revealedCard.card}
                                        isReversed={revealedCard.isReversed}
                                        size="fill"
                                        interactive={false}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {/* Controllers */}
            <VisionController 
                inputMode={currentMode} 
                onInputUpdate={handleInputUpdate}
                onModeChange={(newMode) => setCurrentMode(newMode)}
            />

            {/* UI: Header */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start pointer-events-none z-10">
                <button 
                    onClick={onExit}
                    className="pointer-events-auto px-4 py-2 bg-slate-900/40 hover:bg-slate-800/60 backdrop-blur-md border border-slate-700/30 text-slate-400 hover:text-amber-100 rounded text-xs tracking-widest uppercase transition-colors"
                >
                    ← Exit Deck
                </button>
                
                <div className="flex items-center gap-4 pointer-events-auto">
                    {user ? (
                        <UserProfile user={user} onSignOut={() => setUser(null)} />
                    ) : (
                        <>
                            <CreditDisplay />
                            <button
                                onClick={() => setShowAuth(true)}
                                className="px-4 py-2 bg-slate-800/60 hover:bg-slate-800/80 
                                         border border-slate-700/50 rounded-lg text-amber-200 
                                         text-sm transition-all duration-300"
                            >
                                登录
                            </button>
                        </>
                    )}
                    <div className="text-right">
                        <h1 className="text-2xl text-amber-100 font-serif tracking-widest opacity-80 cinzel mb-2">ETHER ARCANA</h1>
                        {history.length > 0 && userQuestion && (
                            <button
                                onClick={() => setShowInterpretation(true)}
                                className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-700 
                                         hover:from-amber-500 hover:to-amber-600
                                         text-white font-serif text-sm tracking-wider rounded-lg
                                         transition-all duration-300 shadow-lg shadow-amber-900/30"
                            >
                                🔮 AI 解读
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 风格选择器 - 显示在左侧 */}
            {history.length > 0 && userQuestion && (
                <div className="absolute top-20 left-4 w-64 z-10 pointer-events-auto">
                    <StyleSelector
                        selectedStyle={interpretationStyle}
                        onStyleChange={setInterpretationStyle}
                    />
                    {/* AI Agent 按钮 */}
                    <button
                        onClick={() => setShowChat(true)}
                        className="mt-4 w-full px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-700 
                                hover:from-indigo-500 hover:to-purple-600
                                text-white font-serif text-sm tracking-wider rounded-lg
                                transition-all duration-300 shadow-lg shadow-indigo-900/30"
                    >
                        💬 智能对话
                    </button>
                    {/* 多牌阵分析按钮 */}
                    {history.length >= 2 && (
                        <button
                            onClick={() => setShowSpreadAnalysis(true)}
                            className="mt-4 w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-700 
                                    hover:from-purple-500 hover:to-pink-600
                                    text-white font-serif text-sm tracking-wider rounded-lg
                                    transition-all duration-300 shadow-lg shadow-purple-900/30"
                        >
                            🔮 多牌阵分析
                        </button>
                    )}
                    {/* 实时语音对话按钮 */}
                    <button
                        onClick={() => setShowVoiceChat(true)}
                        className="mt-4 w-full px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-700 
                                hover:from-cyan-500 hover:to-blue-600
                                text-white font-serif text-sm tracking-wider rounded-lg
                                transition-all duration-300 shadow-lg shadow-cyan-900/30"
                    >
                        🎤 语音对话
                    </button>
                </div>
            )}

            {/* AI 解读弹窗 */}
            {showInterpretation && userQuestion && history.length > 0 && (
                <AIInterpretation
                    question={userQuestion}
                    cards={history}
                    style={interpretationStyle}
                    onClose={() => setShowInterpretation(false)}
                />
            )}

            {/* AI Agent 对话弹窗 */}
            {showChat && userQuestion && history.length > 0 && (
                <ChatInterface
                    question={userQuestion}
                    cards={history}
                    style={interpretationStyle}
                    onClose={() => setShowChat(false)}
                />
            )}

            {/* 多牌阵分析弹窗 */}
            {showSpreadAnalysis && userQuestion && history.length >= 2 && (
                <SpreadAnalysis
                    question={userQuestion}
                    cards={history}
                    style={interpretationStyle}
                    onClose={() => setShowSpreadAnalysis(false)}
                />
            )}

            {/* 实时语音对话弹窗 */}
            {showVoiceChat && userQuestion && history.length > 0 && (
                <VoiceChat
                    question={userQuestion}
                    cards={history.map((h) => ({
                        name: h.card.name,
                        name_cn: h.card.name_cn,
                        meaningUpright: h.card.meaningUpright,
                        meaningReversed: h.card.meaningReversed,
                        isReversed: h.isReversed,
                    }))}
                    style={interpretationStyle}
                    onClose={() => setShowVoiceChat(false)}
                />
            )}

            {/* 认证模态框 */}
            <AuthModal
                isOpen={showAuth}
                onClose={() => setShowAuth(false)}
                onAuthSuccess={() => {
                    setShowAuth(false);
                    // 用户状态会通过 onAuthStateChange 自动更新
                }}
            />

            {/* UI: History */}
            <div className="absolute top-20 right-4 bottom-4 w-80 z-10 flex flex-col pointer-events-none">
                <div className="flex-1 overflow-y-auto pointer-events-auto space-y-4 pr-2 pb-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                    {history.map((item, index) => (
                        <div 
                            key={item.timestamp} 
                            className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 p-4 rounded-xl text-amber-50 shadow-lg transform transition-all duration-500 hover:scale-105 animate-in slide-in-from-right fade-in"
                            style={{ animationDelay: `${index * 100}ms` }}
                        >
                            <div onClick={() => handleCardClick(item.card, item.isReversed)} className="cursor-pointer">
                                <HistoryCard result={item} />
                            </div>
                            <div className="mt-3 pt-3 border-t border-slate-700/50 flex items-center justify-between">
                                <div className="text-xs text-indigo-300/60">
                                    {new Date(item.timestamp).toLocaleTimeString()}
                                </div>
                                <div className="text-xs text-slate-600 font-serif italic opacity-30">#{item.card.id}</div>
                            </div>
                        </div>
                    ))}
                    
                    {history.length === 0 && (
                        <div className="text-center text-slate-500 mt-20 italic font-serif opacity-50">
                            The void awaits your question.<br/>Draw a card to begin.
                        </div>
                    )}
                </div>
            </div>

            {/* Debug Info */}
            <div className="absolute bottom-8 left-8 text-slate-500/30 text-[10px] pointer-events-none font-mono">
                MODE: {currentMode} <br/>
                GESTURE: <span ref={(el) => {
                    if(el) {
                        const interval = setInterval(() => {
                            el.innerText = inputState.current.gesture;
                        }, 100);
                        return () => clearInterval(interval);
                    }
                }}>NONE</span>
            </div>

            <Loader 
                containerStyles={{ background: '#0f172a', zIndex: 1000 }} 
                innerStyles={{ width: '200px', height: '2px', background: '#334155' }} 
                barStyles={{ height: '2px', background: '#fbbf24' }} 
                dataStyles={{ fontFamily: 'Cinzel', color: '#fbbf24', marginTop: '1rem', fontSize: '12px' }} 
            />
        </div>
    );
};

// ------------------------------------------------------------------
// Main App Orchestrator
// ------------------------------------------------------------------
export default function Home() {
  const [view, setView] = useState<'HOME' | 'QUESTION' | 'GAME'>('HOME');
  const [selectedMode, setSelectedMode] = useState<InputMode>(InputMode.MOUSE);
  const [userQuestion, setUserQuestion] = useState<string>('');

  const handleStart = (mode: InputMode) => {
      setSelectedMode(mode);
      setView('QUESTION');
  };

  const handleQuestionSubmit = (question: string) => {
      setUserQuestion(question);
      setView('GAME');
  };

  const handleExit = () => {
      setView('HOME');
      setSelectedMode(InputMode.MOUSE); 
      setUserQuestion('');
  };

  return (
    <div className="w-full h-screen bg-slate-900 text-slate-200 select-none">
        {view === 'HOME' ? (
            <HomePage onStart={handleStart} />
        ) : view === 'QUESTION' ? (
            <QuestionInput 
                onSubmit={handleQuestionSubmit} 
                onCancel={() => setView('HOME')} 
            />
        ) : (
            <GamePage 
                mode={selectedMode} 
                onExit={handleExit}
                userQuestion={userQuestion}
            />
        )}
    </div>
  );
}
