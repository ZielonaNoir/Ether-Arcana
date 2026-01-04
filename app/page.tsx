"use client";

import React, { useState, useRef, useMemo, useEffect, createContext, useContext } from "react";
import { useProgress } from "@react-three/drei";
import VisionController from "./components/VisionController";
import Experience from "./components/Experience";
import { HistoryCard, TarotCardDisplay } from "./components/TarotCardDisplay";
import QuestionInput from "./components/QuestionInput";
import AIInterpretation, {
    InterpretationStyle,
} from "./components/AIInterpretation";
import StyleSelector from "./components/StyleSelector";
import ChatInterface from "./components/ChatInterface";
import SpreadAnalysis from "./components/SpreadAnalysis";
import VoiceChat from "./components/VoiceChat";
import CreditDisplay from "./components/CreditDisplay";
import AuthModal from "./components/AuthModal";
import UserProfile from "./components/UserProfile";
import Particles from "./components/Particles";
import Galaxy from "./components/Galaxy";
import { Icon } from "./components/Icon";
import { onAuthStateChange, getCurrentUser } from "./lib/auth";
import { saveDrawHistory, getDrawHistory } from "./lib/draw-history";
import {
    InputMode,
    Gesture,
    HandInputState,
    DrawResult,
    CardData,
} from "../types";
import { User } from "@supabase/supabase-js";

// ------------------------------------------------------------------
// Loading Progress Context
// ------------------------------------------------------------------
interface LoadingProgressContextType {
    progress: number;
    active: boolean;
    setProgress: (progress: number, active: boolean) => void;
}

const LoadingProgressContext = createContext<LoadingProgressContextType>({
    progress: 0,
    active: true,
    setProgress: () => { },
});

// ------------------------------------------------------------------
// Progress Tracker Component (必须在 Canvas 内部使用)
// ------------------------------------------------------------------
const ProgressTracker = () => {
    const { progress, active } = useProgress();
    const { setProgress } = useContext(LoadingProgressContext);

    useEffect(() => {
        setProgress(progress, active);
    }, [progress, active, setProgress]);

    return null; // 这个组件不渲染任何内容
};

// ------------------------------------------------------------------
// Home Page Component
// ------------------------------------------------------------------
const HomePage = ({ onStart }: { onStart: (mode: InputMode) => void }) => {
    const [clickedButton, setClickedButton] = useState<InputMode | null>(null);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [ripplePosition, setRipplePosition] = useState<{
        x: number;
        y: number;
        mode: InputMode;
    } | null>(null);

    const handleModeSelect = (mode: InputMode, event: React.MouseEvent<HTMLButtonElement>) => {
        if (isTransitioning) return;

        const button = event.currentTarget;
        const rect = button.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        setClickedButton(mode);
        setRipplePosition({ x, y, mode });
        setIsTransitioning(true);

        // 延迟执行切换，让动画完成
        setTimeout(() => {
            onStart(mode);
        }, 400);
    };

    return (
        <div
            className={`relative w-full h-screen flex flex-col items-center justify-center bg-slate-900 text-amber-50 overflow-hidden ${isTransitioning ? "page-fade-out" : ""
                }`}
        >
            {/* Background Decor */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#1e293b_0%,#020617_100%)] opacity-80 z-0" />
            <div className="absolute inset-0 opacity-20 pointer-events-none z-0 bg-stardust"></div>

            {/* Particles Background */}
            <Particles
                className="absolute inset-0 z-0 pointer-events-none"
                particleColors={["#fbbf24", "#f59e0b", "#d97706"]}
                particleCount={200}
                particleSpread={10}
                speed={0.1}
                particleBaseSize={100}
                moveParticlesOnHover={true}
                alphaParticles={false}
                disableRotation={false}
            />

            <div className="relative z-10 text-center space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-1000">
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
                        onClick={(e) => handleModeSelect(InputMode.MOUSE, e)}
                        disabled={isTransitioning}
                        className={`group relative px-8 py-4 bg-slate-800/50 border border-slate-700 hover:border-amber-500/50 hover:bg-slate-800 transition-all duration-300 rounded-sm w-64 backdrop-blur-sm overflow-hidden ${clickedButton === InputMode.MOUSE ? "button-click-animation button-glow-animation" : ""
                            } ${isTransitioning && clickedButton !== InputMode.MOUSE ? "opacity-50" : ""}`}
                    >
                        {/* 涟漪效果 */}
                        {ripplePosition && ripplePosition.mode === InputMode.MOUSE && (
                            <div
                                className="button-ripple button-ripple-amber"
                                style={
                                    {
                                        "--ripple-x": `${ripplePosition.x}px`,
                                        "--ripple-y": `${ripplePosition.y}px`,
                                    } as React.CSSProperties
                                }
                            />
                        )}
                        <div className="absolute inset-0 bg-amber-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="text-2xl mb-2 relative z-10 flex items-center justify-center">
                            <Icon icon="mdi:crystal-ball" width="2rem" height="2rem" />
                        </span>
                        <span className="block font-serif text-lg tracking-wider text-slate-200 group-hover:text-amber-100 relative z-10">
                            Mouse Input
                        </span>
                        <span className="text-xs text-slate-500 uppercase tracking-widest mt-1 block relative z-10">
                            Precision Control
                        </span>
                    </button>

                    <button
                        onClick={(e) => handleModeSelect(InputMode.HAND, e)}
                        disabled={isTransitioning}
                        className={`group relative px-8 py-4 bg-slate-800/50 border border-slate-700 hover:border-indigo-500/50 hover:bg-slate-800 transition-all duration-300 rounded-sm w-64 backdrop-blur-sm overflow-hidden ${clickedButton === InputMode.HAND ? "button-click-animation button-glow-indigo-animation" : ""
                            } ${isTransitioning && clickedButton !== InputMode.HAND ? "opacity-50" : ""}`}
                    >
                        {/* 涟漪效果 */}
                        {ripplePosition && ripplePosition.mode === InputMode.HAND && (
                            <div
                                className="button-ripple button-ripple-indigo"
                                style={
                                    {
                                        "--ripple-x": `${ripplePosition.x}px`,
                                        "--ripple-y": `${ripplePosition.y}px`,
                                    } as React.CSSProperties
                                }
                            />
                        )}
                        <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="text-2xl mb-2 relative z-10 flex items-center justify-center">
                            <Icon icon="mdi:hand-wave" width="2rem" height="2rem" />
                        </span>
                        <span className="block font-serif text-lg tracking-wider text-slate-200 group-hover:text-indigo-100 relative z-10">
                            Camera Input
                        </span>
                        <span className="text-xs text-slate-500 uppercase tracking-widest mt-1 block relative z-10">
                            Gesture Control (Beta)
                        </span>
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
    userQuestion,
}: {
    mode: InputMode;
    onExit: () => void;
    userQuestion?: string;
}) => {
    const [isMounted, setIsMounted] = useState(false);
    const [history, setHistory] = useState<DrawResult[]>([]);
    const drawnIds = useMemo(
        () => new Set(history.map((h) => h.card.id)),
        [history]
    );
    const inputState = useRef<HandInputState>({
        x: 0.5,
        y: 0.5,
        gesture: Gesture.NONE,
        isActive: false,
    });
    const [revealedCard, setRevealedCard] = useState<{
        card: CardData;
        isReversed: boolean;
    } | null>(null);
    const [showInterpretation, setShowInterpretation] = useState<boolean>(false);
    const [showChat, setShowChat] = useState<boolean>(false);
    const [showSpreadAnalysis, setShowSpreadAnalysis] = useState<boolean>(false);
    const [showVoiceChat, setShowVoiceChat] = useState<boolean>(false);
    const [showAuth, setShowAuth] = useState<boolean>(false);
    const [user, setUser] = useState<User | null>(null);
    const [interpretationStyle, setInterpretationStyle] =
        useState<InterpretationStyle>("standard");
    const [isLoaded, setIsLoaded] = useState(false);
    const [loadingProgress, setLoadingProgress] = useState({ progress: 0, active: true });

    // 使用 Context 来跟踪真实的加载进度
    const progressContextValue = useMemo(
        () => ({
            progress: loadingProgress.progress,
            active: loadingProgress.active,
            setProgress: (progress: number, active: boolean) => {
                setLoadingProgress({ progress, active });
            },
        }),
        [loadingProgress.progress, loadingProgress.active]
    );

    // 当加载完成时，显示页面
    useEffect(() => {
        if (!loadingProgress.active && loadingProgress.progress === 100) {
            // 加载完成，延迟一点再显示页面，让动画完整
            setTimeout(() => {
                setIsLoaded(true);
                requestAnimationFrame(() => {
                    setIsMounted(true);
                });
            }, 300);
        }
    }, [loadingProgress.active, loadingProgress.progress]);

    const handleInputUpdate = (state: HandInputState) => {
        inputState.current = state;
    };

    const handleCardDraw = async (result: DrawResult) => {
        // 检查是否登录
        if (!user) {
            setShowAuth(true);
            return;
        }

        // 检查免费次数或积分
        const { canDrawFree, consumeCredits, incrementFreeDraws } = await import(
            "./lib/credits-supabase"
        );
        const { CREDIT_COSTS } = await import("./lib/credits-supabase");

        try {
            if (await canDrawFree()) {
                // 使用免费次数
                await incrementFreeDraws();
            } else {
                // 检查积分
                const { hasEnoughCredits } = await import("./lib/credits-supabase");
                if (!(await hasEnoughCredits(CREDIT_COSTS.DRAW_CARD))) {
                    alert(
                        `免费次数已用完，需要 ${CREDIT_COSTS.DRAW_CARD} 积分才能抽牌。请先充值。`
                    );
                    return;
                }
                // 扣费
                const success = await consumeCredits(CREDIT_COSTS.DRAW_CARD, "抽牌");
                if (!success) {
                    alert("积分扣费失败，请稍后重试");
                    return;
                }
            }
        } catch (error) {
            console.error("Failed to check credits:", error);
            alert("检查积分时出错，请稍后重试");
            return;
        }

        setHistory((prev) => [result, ...prev]);
        // 保存到数据库
        try {
            await saveDrawHistory(result, userQuestion);
        } catch (error) {
            console.error("Failed to save draw history:", error);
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
                    console.error("Failed to load draw history:", error);
                }
            }
        };

        checkUserAndLoadHistory();

        // 监听认证状态变化
        const {
            data: { subscription },
        } = onAuthStateChange((currentUser) => {
            setUser(currentUser);
            // 用户登录后加载历史
            if (currentUser) {
                getDrawHistory(100)
                    .then((savedHistory) => {
                        setHistory(savedHistory);
                    })
                    .catch((error) => {
                        console.error("Failed to load draw history:", error);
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
        if (typeof window !== "undefined") {
            import("hover-tilt/web-component")
                .then(() => {
                    setHoverTiltLoaded(true);
                })
                .catch((err) => {
                    console.warn("Failed to load hover-tilt:", err);
                });
        }
    }, []);

    return (
        <LoadingProgressContext.Provider value={progressContextValue}>
            <div className="relative w-full h-screen bg-slate-900 overflow-hidden">
                {/* Galaxy Background - 最底层背景 */}
                <div className="absolute inset-0 z-0">
                    <Galaxy
                        transparent={true}
                        mouseInteraction={true}
                        mouseRepulsion={true}
                        density={3}
                        glowIntensity={1}
                        saturation={1}
                        hueShift={180}
                        twinkleIntensity={1}
                        rotationSpeed={0.05}
                        repulsionStrength={10}
                        autoCenterRepulsion={0}
                        starSpeed={0.5}
                        speed={0.1}
                    />
                </div>

                {/* 3D Scene - Key forces remount on mode change just in case, though we are in a fresh GamePage component */}
                <div className={`absolute inset-0 z-[1] ${isLoaded ? 'page-fade-in' : 'opacity-0 pointer-events-none'}`}>
                    <Experience
                        key={currentMode}
                        inputState={inputState}
                        onCardDraw={handleCardDraw}
                        drawnIds={drawnIds}
                        ProgressTracker={ProgressTracker}
                        disabled={!user}
                    />
                </div>

                {/* 未登录提示遮罩 */}
                {isLoaded && !user && (
                    <div className="absolute inset-0 z-[50] flex items-center justify-center pointer-events-none">
                        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-amber-500/30 rounded-xl p-8 max-w-md mx-4 text-center animate-fade-in">
                            <div className="mb-6">
                                <Icon icon="mdi:lock" width="4em" height="4em" className="mx-auto text-amber-400 mb-4" />
                                <h2 className="text-2xl font-serif text-amber-100 cinzel mb-2">
                                    请先登录
                                </h2>
                                <p className="text-slate-300 font-serif">
                                    登录后即可使用所有功能，包括抽牌、AI 解读、智能对话等
                                </p>
                            </div>
                            <button
                                onClick={() => setShowAuth(true)}
                                className="w-full px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 
                                    hover:from-amber-500 hover:to-amber-600
                                    text-white font-serif text-base tracking-wider rounded-lg
                                    transition-all duration-300 shadow-lg shadow-amber-900/30"
                            >
                                立即登录
                            </button>
                        </div>
                    </div>
                )}

                {/* 2D Hover Tilt Overlay - 点击历史记录卡片时显示 */}
                {isLoaded && revealedCard && hoverTiltLoaded && (
                    <>
                        {/* 背景遮罩 - 可点击关闭，淡入动画 */}
                        <div
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in z-20 cursor-pointer"
                            onClick={() => setRevealedCard(null)}
                        />

                        {/* 卡片容器 - 缩放和淡入动画 */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                            <div
                                className="pointer-events-auto relative animate-scale-in"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {React.createElement(
                                    "hover-tilt",
                                    {
                                        "tilt-factor": "1.5",
                                        "scale-factor": "1.05",
                                        glare: "true",
                                        "glare-max-opacity": "0.3",
                                        "glare-color": "#ffffff",
                                        "glare-position": "all",
                                        "glare-border-radius": "8px",
                                    },
                                    <div className="w-64 h-[448px] overflow-hidden rounded-lg">
                                        <TarotCardDisplay
                                            card={revealedCard.card}
                                            isReversed={revealedCard.isReversed}
                                            size="fill"
                                            interactive={false}
                                        />
                                    </div>
                                )}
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
                {isLoaded && (
                    <div className={`absolute top-0 left-0 right-0 p-2 sm:p-4 flex justify-between items-start pointer-events-none z-10 ${isMounted ? 'page-fade-in' : 'opacity-0'}`}>
                        <button
                            onClick={onExit}
                            className="pointer-events-auto px-2 sm:px-4 py-1.5 sm:py-2 bg-slate-900/40 hover:bg-slate-800/60 backdrop-blur-md border border-slate-700/30 text-slate-400 hover:text-amber-100 rounded text-[10px] sm:text-xs tracking-widest uppercase transition-colors"
                        >
                            <Icon icon="mdi:arrow-left" width="1em" height="1em" className="inline-block mr-1" />
                            Exit
                        </button>

                        <div className="flex items-center gap-2 sm:gap-4 pointer-events-auto flex-wrap justify-end">
                            {user ? (
                                <UserProfile user={user} onSignOut={() => setUser(null)} />
                            ) : (
                                <>
                                    <CreditDisplay />
                                    <button
                                        onClick={() => setShowAuth(true)}
                                        className="px-2 sm:px-4 py-1.5 sm:py-2 bg-slate-800/60 hover:bg-slate-800/80 
                                         border border-slate-700/50 rounded-lg text-amber-200 
                                         text-xs sm:text-sm transition-all duration-300"
                                    >
                                        登录
                                    </button>
                                </>
                            )}
                            <div className="text-right">
                                <h1 className="text-lg sm:text-2xl text-amber-100 font-serif tracking-widest opacity-80 cinzel mb-1 sm:mb-2">
                                    ETHER ARCANA
                                </h1>
                                {history.length > 0 && userQuestion && user && (
                                    <button
                                        onClick={() => setShowInterpretation(true)}
                                        className="px-2 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-amber-600 to-amber-700 
                                         hover:from-amber-500 hover:to-amber-600
                                         text-white font-serif text-xs sm:text-sm tracking-wider rounded-lg
                                         transition-all duration-300 shadow-lg shadow-amber-900/30"
                                    >
                                        <Icon icon="mdi:crystal-ball" width="1em" height="1em" className="inline-block mr-1" />
                                        AI 解读
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* 风格选择器 - 显示在左侧 */}
                {isLoaded && history.length > 0 && userQuestion && user && (
                    <div className="absolute top-20 left-2 sm:left-4 w-[calc(100%-1rem)] sm:w-64 max-w-64 z-10 pointer-events-auto">
                        <StyleSelector
                            selectedStyle={interpretationStyle}
                            onStyleChange={setInterpretationStyle}
                        />
                        {/* AI Agent 按钮 */}
                        <button
                            onClick={() => setShowChat(true)}
                            className="mt-3 sm:mt-4 w-full px-3 sm:px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-700 
                                hover:from-indigo-500 hover:to-purple-600
                                text-white font-serif text-xs sm:text-sm tracking-wider rounded-lg
                                transition-all duration-300 shadow-lg shadow-indigo-900/30"
                        >
                            <Icon icon="mdi:message-text" width="1em" height="1em" className="inline-block mr-1" />
                            智能对话
                        </button>
                        {/* 多牌阵分析按钮 */}
                        {history.length >= 2 && (
                            <button
                                onClick={() => setShowSpreadAnalysis(true)}
                                className="mt-3 sm:mt-4 w-full px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-700 
                                    hover:from-purple-500 hover:to-pink-600
                                    text-white font-serif text-xs sm:text-sm tracking-wider rounded-lg
                                    transition-all duration-300 shadow-lg shadow-purple-900/30"
                            >
                                <Icon icon="mdi:crystal-ball" width="1em" height="1em" className="inline-block mr-1" />
                                多牌阵分析
                            </button>
                        )}
                        {/* 实时语音对话按钮 */}
                        <button
                            onClick={() => setShowVoiceChat(true)}
                            className="mt-3 sm:mt-4 w-full px-3 sm:px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-700 
                                hover:from-cyan-500 hover:to-blue-600
                                text-white font-serif text-xs sm:text-sm tracking-wider rounded-lg
                                transition-all duration-300 shadow-lg shadow-cyan-900/30"
                        >
                            <Icon icon="mdi:microphone" width="1em" height="1em" className="inline-block mr-1" />
                            语音对话
                        </button>
                    </div>
                )}

                {/* AI 解读弹窗 */}
                {isLoaded && showInterpretation && userQuestion && history.length > 0 && user && (
                    <AIInterpretation
                        question={userQuestion}
                        cards={history}
                        style={interpretationStyle}
                        onClose={() => setShowInterpretation(false)}
                    />
                )}

                {/* AI Agent 对话弹窗 */}
                {isLoaded && showChat && userQuestion && history.length > 0 && user && (
                    <ChatInterface
                        question={userQuestion}
                        cards={history}
                        style={interpretationStyle}
                        onClose={() => setShowChat(false)}
                    />
                )}

                {/* 多牌阵分析弹窗 */}
                {isLoaded && showSpreadAnalysis && userQuestion && history.length >= 2 && user && (
                    <SpreadAnalysis
                        question={userQuestion}
                        cards={history}
                        style={interpretationStyle}
                        onClose={() => setShowSpreadAnalysis(false)}
                    />
                )}

                {/* 实时语音对话弹窗 */}
                {isLoaded && showVoiceChat && userQuestion && history.length > 0 && user && (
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
                {isLoaded && (
                    <AuthModal
                        isOpen={showAuth}
                        onClose={() => setShowAuth(false)}
                        onAuthSuccess={() => {
                            setShowAuth(false);
                            // 用户状态会通过 onAuthStateChange 自动更新
                        }}
                    />
                )}

                {/* UI: History */}
                {isLoaded && (
                    <div className={`absolute top-20 right-2 sm:right-4 bottom-4 w-[calc(100%-1rem)] sm:w-80 max-w-80 z-10 flex flex-col pointer-events-none ${isMounted ? 'page-fade-in' : 'opacity-0'}`}>
                        <div className="flex-1 overflow-y-auto pointer-events-auto space-y-3 sm:space-y-4 pr-2 pb-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                            {history.map((item, index) => (
                                <div
                                    key={item.timestamp}
                                    className="bg-slate-900/60 backdrop-blur-md border border-slate-700/50 p-3 sm:p-4 rounded-xl text-amber-50 shadow-lg transform transition-all duration-500 hover:scale-105 animate-in slide-in-from-right fade-in history-item"
                                    data-delay={Math.min(index * 100, 1000).toString()}
                                >
                                    <div
                                        onClick={() => handleCardClick(item.card, item.isReversed)}
                                        className="cursor-pointer"
                                    >
                                        <HistoryCard result={item} />
                                    </div>
                                    <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-slate-700/50 flex items-center justify-between">
                                        <div className="text-[10px] sm:text-xs text-indigo-300/60">
                                            {new Date(item.timestamp).toLocaleTimeString()}
                                        </div>
                                        <div className="text-[10px] sm:text-xs text-slate-600 font-serif italic opacity-30">
                                            #{item.card.id}
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {history.length === 0 && (
                                <div className="text-center text-slate-500 mt-20 italic font-serif opacity-50 text-sm sm:text-base">
                                    The void awaits your question.
                                    <br />
                                    Draw a card to begin.
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Debug Info */}
                {isLoaded && (
                    <div className="absolute bottom-8 left-8 text-slate-500/30 text-[10px] pointer-events-none font-mono">
                        MODE: {currentMode} <br />
                        GESTURE:{" "}
                        <span
                            ref={(el) => {
                                if (el) {
                                    const interval = setInterval(() => {
                                        el.innerText = inputState.current.gesture;
                                    }, 100);
                                    return () => clearInterval(interval);
                                }
                            }}
                        >
                            NONE
                        </span>
                    </div>
                )}

                {/* 自定义加载界面 - 显示真实进度 */}
                {!isLoaded && (
                    <div className="absolute inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-900">
                        {/* 背景层 */}
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#1e293b_0%,#020617_100%)] opacity-80 z-0" />
                        <div className="absolute inset-0 opacity-20 pointer-events-none z-0 bg-stardust"></div>

                        {/* Particles Background */}
                        <Particles
                            className="absolute inset-0 z-0 pointer-events-none"
                            particleColors={["#fbbf24", "#f59e0b", "#d97706"]}
                            particleCount={200}
                            particleSpread={10}
                            speed={0.1}
                            particleBaseSize={100}
                            moveParticlesOnHover={true}
                            alphaParticles={false}
                            disableRotation={false}
                        />

                        {/* Loading 内容 */}
                        <div className="relative z-10 text-center space-y-8">
                            <div className="space-y-4">
                                <h2 className="text-4xl md:text-5xl font-serif text-amber-100 cinzel drop-shadow-[0_0_15px_rgba(251,191,36,0.3)]">
                                    正在准备塔罗牌...
                                </h2>
                                <p className="text-sm text-slate-400 tracking-wider">
                                    让神秘的力量为您揭示答案
                                </p>
                            </div>

                            {/* 真实进度条 */}
                            <div className="flex flex-col items-center space-y-4">
                                <div className="relative w-64 h-1 bg-slate-800/50 rounded-full overflow-hidden">
                                    <div
                                        className="absolute inset-0 bg-gradient-to-r from-amber-500 to-amber-600 transition-all duration-300 ease-out"
                                        style={{ width: `${loadingProgress.progress}%` }}
                                    ></div>
                                </div>
                                <div className="text-amber-400 font-serif text-sm tracking-wider">
                                    {Math.round(loadingProgress.progress)}%
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </LoadingProgressContext.Provider>
    );
};

// ------------------------------------------------------------------
// Main App Orchestrator
// ------------------------------------------------------------------
export default function Home() {
    const [view, setView] = useState<"HOME" | "QUESTION" | "GAME">("HOME");
    const [selectedMode, setSelectedMode] = useState<InputMode>(InputMode.MOUSE);
    const [userQuestion, setUserQuestion] = useState<string>("");

    const handleStart = (mode: InputMode) => {
        setSelectedMode(mode);
        setView("QUESTION");
    };

    const handleQuestionSubmit = (question: string) => {
        setUserQuestion(question);
        setView("GAME");
    };

    const handleExit = () => {
        setView("HOME");
        setSelectedMode(InputMode.MOUSE);
        setUserQuestion("");
    };

    return (
        <div className="w-full h-screen bg-slate-900 text-slate-200 select-none">
            {view === "HOME" ? (
                <HomePage onStart={handleStart} />
            ) : view === "QUESTION" ? (
                <QuestionInput
                    onSubmit={handleQuestionSubmit}
                    onCancel={() => setView("HOME")}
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

