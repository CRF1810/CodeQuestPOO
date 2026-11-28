import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
    Award,
    Check,
    Code2,
    Crown,
    Flame,
    Gem,
    Leaf,
    Medal,
    ShieldCheck,
    Sparkles,
    Star,
    Swords,
    Target,
    Trophy,
    X,
    Zap,
} from "lucide-react";
import DashBoardHeader from "../../Components/Header/HeaderDashBoard";
import loadingVideo from "../../Assets/Loading/loading.webm";

const GOLD = "#c4a878";
const GOLD_BRIGHT = "#e9d3a4";
const GOLD_BORDER = "rgba(196, 168, 120, 0.28)";
const PANEL_BG = "linear-gradient(180deg, rgba(14, 28, 22, 0.92) 0%, rgba(6, 14, 11, 0.96) 100%)";

const CATEGORIES = [
    { id: "all", label: "Todas", icon: Award },
    { id: "progress", label: "Progresso", icon: Target },
    { id: "perf", label: "Perfeição", icon: ShieldCheck },
    { id: "streak", label: "Sequência", icon: Flame },
    { id: "special", label: "Especial", icon: Sparkles },
];

const ACHIEVEMENTS_DATA = [
    { id: 1, title: "Primeira Vitória", desc: "Conclui o teu primeiro desafio", icon: Trophy, xp: 100, done: 1, total: 1, color: "#e0b64a", cat: "progress" },
    { id: 2, title: "Início Dedicado", desc: "Conclui 10 desafios", icon: Target, xp: 400, done: 7, total: 10, color: "#a98bd4", cat: "progress" },
    { id: 3, title: "Lenda Viva", desc: "Conclui 10 desafios de nível lendário", icon: Crown, xp: 600, done: 5, total: 10, color: "#e0b64a", cat: "special" },
    { id: 4, title: "Mestre dos Desafios", desc: "Conclui 90 desafios no total", icon: Medal, xp: 200, done: 49, total: 90, color: "#7ec8d8", cat: "progress" },
    { id: 5, title: "Fora da Zona", desc: "Conclui 15 desafios", icon: Star, xp: 500, done: 3, total: 15, color: "#7ec8d8", cat: "special" },
    { id: 6, title: "Perfeccionista", desc: "Conclui 10 desafios sem falhas", icon: ShieldCheck, xp: 300, done: 10, total: 10, color: "#dd82a8", cat: "perf" },
    { id: 7, title: "Código Impecável", desc: "Conclui 10 desafios sem erros de sintaxe", icon: Gem, xp: 250, done: 7, total: 10, color: "#a98bd4", cat: "perf" },
    { id: 8, title: "Sequência de 3 dias", desc: "Pratica 3 dias seguidos", icon: Flame, xp: 150, done: 3, total: 3, color: "#e08a4a", cat: "streak" },
    { id: 9, title: "Sequência de 30 dias", desc: "Pratica 30 dias seguidos", icon: Flame, xp: 500, done: 30, total: 30, color: "#e08a4a", cat: "streak" },
    { id: 10, title: "Maratonista", desc: "Conclui 10 sessões de estudo", icon: Zap, xp: 300, done: 3, total: 10, color: "#8f9bd4", cat: "progress" },
    { id: 11, title: "Programador Persistente", desc: "Conclui 50 desafios", icon: Code2, xp: 400, done: 34, total: 50, color: "#e0b64a", cat: "progress" },
    { id: 12, title: "Mestre da Floresta", desc: "Conclui 70% do mapa Floresta dos Algoritmos", icon: Leaf, xp: 1000, done: 10, total: 10, color: "#8fc46a", cat: "special" },
    { id: 13, title: "Sequência de 7 dias", desc: "Pratica 7 dias seguidos", icon: Flame, xp: 200, done: 3, total: 7, color: "#e08a4a", cat: "streak" },
    { id: 14, title: "Boss Hunter", desc: "Derrota 10 chefes do jogo", icon: Swords, xp: 450, done: 1, total: 10, color: "#d97070", cat: "special" },
];

// Percentagem e estado de conclusão são sempre derivados do progresso real,
// para nunca aparecer 77% num 7/10 ou "concluído" num 5/10.
const ACHIEVEMENTS = ACHIEVEMENTS_DATA.map((a) => {
    const total = Math.max(a.total, 1);
    const done = Math.min(a.done, total);
    const pct = Math.round((done / total) * 100);

    return { ...a, done, pct, completed: pct >= 100 };
});

function MedalIcon({ icon: Icon, color, completed, size = 60 }) {
    return (
        <span
            className="relative flex shrink-0 items-center justify-center rounded-full transition-all duration-300"
            style={{
                width: size,
                height: size,
                background: completed
                    ? `radial-gradient(circle at 32% 26%, ${color}66 0%, #132018 55%, #070f0b 100%)`
                    : "radial-gradient(circle at 32% 26%, #26332c 0%, #101a15 60%, #070f0b 100%)",
                border: `2px solid ${completed ? color : "rgba(196, 168, 120, 0.22)"}`,
                boxShadow: completed
                    ? `0 0 0 3px rgba(0,0,0,0.45), 0 0 20px ${color}55, inset 0 0 14px ${color}33`
                    : "0 0 0 3px rgba(0,0,0,0.4), inset 0 2px 10px rgba(0,0,0,0.7)",
                color: completed ? color : "rgba(196, 168, 120, 0.5)",
            }}
        >
            <Icon size={Math.round(size * 0.42)} strokeWidth={1.6} />

            {completed && (
                <span
                    className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0a1410] text-black"
                    style={{ background: color }}
                >
                    <Check size={11} strokeWidth={3} />
                </span>
            )}
        </span>
    );
}

function RuneStat({ icon: Icon, label, value, color }) {
    return (
        <div
            className="flex items-center gap-3 rounded-2xl px-4 py-3"
            style={{
                background: "linear-gradient(180deg, rgba(20, 36, 28, 0.85) 0%, rgba(8, 16, 12, 0.95) 100%)",
                border: `1px solid ${GOLD_BORDER}`,
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
            }}
        >
            <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{
                    background: `radial-gradient(circle at 35% 30%, ${color}44, rgba(0,0,0,0.45) 75%)`,
                    border: `1px solid ${color}55`,
                    color,
                }}
            >
                <Icon size={17} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c4a878]/60">{label}</p>
                <p className="text-lg font-bold leading-tight text-[#f3ead6]">{value}</p>
            </div>
        </div>
    );
}

function AchievementCard({ a, onOpen }) {
    return (
        <button
            type="button"
            onClick={() => onOpen(a)}
            className="group relative flex h-full w-full flex-col gap-4 overflow-hidden rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c4a878]/70"
            style={{
                background: PANEL_BG,
                border: `1px solid ${a.completed ? "rgba(196, 168, 120, 0.42)" : "rgba(255, 255, 255, 0.07)"}`,
                boxShadow: a.completed
                    ? "inset 0 1px 0 rgba(255,255,255,0.06), 0 8px 24px -18px rgba(196,168,120,0.9)"
                    : "inset 0 1px 0 rgba(255,255,255,0.03)",
            }}
        >
            <span
                className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-25"
                style={{ background: `radial-gradient(circle, ${a.color}, transparent 70%)` }}
            />

            <div className="relative flex items-start gap-4">
                <MedalIcon icon={a.icon} color={a.color} completed={a.completed} />

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-[15px] font-bold leading-tight text-[#f3ead6]">{a.title}</h3>
                        <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{
                                background: "rgba(196, 168, 120, 0.12)",
                                border: `1px solid ${GOLD_BORDER}`,
                                color: GOLD_BRIGHT,
                            }}
                        >
                            {a.xp} XP
                        </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-400">{a.desc}</p>
                </div>
            </div>

            <div className="relative mt-auto">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em]">
                    <span style={{ color: a.completed ? GOLD_BRIGHT : "rgba(196, 168, 120, 0.45)" }}>
                        {a.completed ? "Conquistado" : "Em progresso"}
                    </span>
                    <span className="text-neutral-500">{a.done}/{a.total}</span>
                </div>
                <div
                    className="h-2 overflow-hidden rounded-full"
                    style={{ background: "rgba(0,0,0,0.6)", boxShadow: "inset 0 1px 3px rgba(0,0,0,0.7)" }}
                >
                    <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                            width: `${a.pct}%`,
                            background: `linear-gradient(90deg, ${a.color}88, ${a.color})`,
                            boxShadow: `0 0 10px ${a.color}77`,
                        }}
                    />
                </div>
            </div>
        </button>
    );
}

function AchievementModal({ a, onClose }) {
    useEffect(() => {
        if (!a) return;

        const onKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [a, onClose]);

    if (!a) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={onClose}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={a.title}
                onClick={(event) => event.stopPropagation()}
                className="relative w-full max-w-sm overflow-hidden rounded-3xl p-7"
                style={{
                    background: PANEL_BG,
                    border: `2px solid ${GOLD_BORDER}`,
                    boxShadow: "0 24px 60px -20px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.06)",
                }}
            >
                <span
                    className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full opacity-25"
                    style={{ background: `radial-gradient(circle, ${a.color}, transparent 70%)` }}
                />

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fechar"
                    className="absolute right-3 top-3 rounded-lg p-1.5 text-[#c4a878]/60 transition-colors hover:bg-white/5 hover:text-[#f3ead6]"
                >
                    <X size={18} />
                </button>

                <div className="relative flex flex-col items-center text-center">
                    <MedalIcon icon={a.icon} color={a.color} completed={a.completed} size={84} />

                    <h2 className="mt-4 text-xl leading-tight text-[#f3ead6]">{a.title}</h2>

                    <span
                        className="mt-2 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                        style={{
                            background: "rgba(196, 168, 120, 0.12)",
                            border: `1px solid ${GOLD_BORDER}`,
                            color: a.completed ? GOLD_BRIGHT : "rgba(196, 168, 120, 0.6)",
                        }}
                    >
                        {a.completed ? "Conquistado" : "Em progresso"}
                    </span>

                    <p className="mt-4 text-sm leading-relaxed text-neutral-400">{a.desc}</p>
                </div>

                <div className="mt-6">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-[#c4a878]/60">
                        <span>Progresso</span>
                        <span>{a.done}/{a.total} · {a.pct}%</span>
                    </div>
                    <div
                        className="h-2.5 overflow-hidden rounded-full"
                        style={{ background: "rgba(0,0,0,0.6)", boxShadow: "inset 0 1px 3px rgba(0,0,0,0.7)" }}
                    >
                        <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{
                                width: `${a.pct}%`,
                                background: `linear-gradient(90deg, ${a.color}88, ${a.color})`,
                                boxShadow: `0 0 10px ${a.color}77`,
                            }}
                        />
                    </div>
                </div>

                <div
                    className="mt-5 flex items-center justify-between rounded-xl px-4 py-3"
                    style={{ background: "rgba(0,0,0,0.28)", border: `1px solid ${GOLD_BORDER}` }}
                >
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c4a878]/60">Recompensa</span>
                    <span className="flex items-center gap-1.5 text-sm font-bold" style={{ color: GOLD_BRIGHT }}>
                        <Star size={14} /> {a.xp.toLocaleString("pt-PT")} XP
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function Trophies() {
    const [cat, setCat] = useState("all");
    const [sel, setSel] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem("cq_user");

            if (!storedUser) {
                setErro("Sessão não encontrada. Inicia sessão para ver as tuas conquistas.");
                return;
            }

            setUser(JSON.parse(storedUser));
        } catch {
            setErro("Não foi possível ler os dados do utilizador.");
        } finally {
            setLoading(false);
        }
    }, []);

    const stats = useMemo(() => {
        const completed = ACHIEVEMENTS.filter((a) => a.completed);

        return {
            total: ACHIEVEMENTS.length,
            completed: completed.length,
            inProgress: ACHIEVEMENTS.length - completed.length,
            xp: completed.reduce((sum, a) => sum + a.xp, 0),
        };
    }, []);

    const counts = useMemo(() => {
        return CATEGORIES.reduce((acc, c) => {
            acc[c.id] = c.id === "all"
                ? ACHIEVEMENTS.length
                : ACHIEVEMENTS.filter((a) => a.cat === c.id).length;
            return acc;
        }, {});
    }, []);

    const list = useMemo(
        () => (cat === "all" ? ACHIEVEMENTS : ACHIEVEMENTS.filter((a) => a.cat === cat)),
        [cat]
    );

    if (loading) {
        return (
            <div className="relative flex min-h-screen select-none flex-col items-center justify-center overflow-hidden bg-black">
                <div className="z-10 flex flex-col items-center gap-6">
                    <div className="relative flex h-40 w-40 items-center justify-center rounded-xl bg-[#080808]/50 p-2">
                        <video
                            src={loadingVideo}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="h-full w-full object-contain"
                        />
                    </div>

                    <div className="mt-2 flex flex-col items-center gap-3">
                        <p className="animate-pulse text-sm font-semibold uppercase tracking-[0.3em] text-white">
                            Carregando
                        </p>

                        <div className="flex justify-center gap-1.5">
                            {[0, 0.2, 0.4].map((delay, i) => (
                                <div
                                    key={i}
                                    className="h-1 w-1 rounded-full bg-amber-500/80"
                                    style={{
                                        animation: "dot-pulse 1.4s ease-in-out infinite",
                                        animationDelay: `${delay}s`,
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (erro) {
        return (
            <>
                <DashBoardHeader user={user} layout="sidebar" />

                <main className="ml-20 flex min-h-screen items-center justify-center bg-[#07100c] px-4 md:ml-64">
                    <div
                        className="w-full max-w-sm rounded-2xl p-6 text-center"
                        style={{ background: PANEL_BG, border: `1px solid ${GOLD_BORDER}` }}
                    >
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d97070]/40 bg-[#d97070]/10 text-[#d97070]">
                            <Trophy size={22} strokeWidth={1.6} />
                        </span>
                        <p className="mt-4 text-sm text-neutral-300">{erro}</p>
                        <button
                            type="button"
                            onClick={() => navigate("/Login")}
                            className="mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors hover:brightness-110"
                            style={{
                                background: "rgba(196, 168, 120, 0.14)",
                                border: `1px solid ${GOLD_BORDER}`,
                                color: GOLD_BRIGHT,
                            }}
                        >
                            Iniciar sessão <ArrowRight size={14} />
                        </button>
                    </div>
                </main>
            </>
        );
    }

    return (
        <>
            <DashBoardHeader user={user} layout="sidebar" />

            <main className="relative min-h-screen pb-16 text-neutral-100 md:ml-64" style={{ background: "#07100c" }}>
                <style>{`
                    @keyframes trophyEmblem {
                        0%, 100% { box-shadow: 0 0 0 3px rgba(0,0,0,0.5), 0 0 18px rgba(196,168,120,0.28); }
                        50%      { box-shadow: 0 0 0 3px rgba(0,0,0,0.5), 0 0 30px rgba(196,168,120,0.55); }
                    }
                    .trophy-emblem { animation: trophyEmblem 4s ease-in-out infinite; }
                `}</style>

                {/* textura de fundo */}
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        backgroundImage:
                            "radial-gradient(circle at 15% 0%, rgba(196,168,120,0.10), transparent 45%), radial-gradient(circle at 85% 10%, rgba(143,196,106,0.07), transparent 40%), radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)",
                        backgroundSize: "auto, auto, 26px 26px",
                    }}
                />

                <div className="relative ml-20 w-full max-w-6xl px-4 py-8 md:ml-0 md:px-8">

                    {/* CABEÇALHO / SALÃO */}
                    <header
                        className="relative overflow-hidden rounded-3xl p-6"
                        style={{
                            background: "linear-gradient(160deg, rgba(24, 44, 33, 0.95) 0%, rgba(7, 16, 12, 0.98) 100%)",
                            border: `1px solid ${GOLD_BORDER}`,
                            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 20px 40px -30px #000",
                        }}
                    >
                        <span
                            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-20"
                            style={{ background: "radial-gradient(circle, #c4a878, transparent 70%)" }}
                        />

                        <div className="relative flex flex-wrap items-center justify-between gap-5">
                            <div className="flex items-center gap-4">
                                <span
                                    className="trophy-emblem flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
                                    style={{
                                        background: "radial-gradient(circle at 32% 26%, #c4a87866 0%, #182418 58%, #08110d 100%)",
                                        border: "2px solid #c4a878",
                                        color: GOLD_BRIGHT,
                                    }}
                                >
                                    <Trophy size={30} strokeWidth={1.5} />
                                </span>

                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#c4a878]/70">
                                        Salão dos troféus
                                    </p>
                                    <h1 className="mt-0.5 text-2xl leading-tight text-[#f3ead6] md:text-3xl">
                                        Troféus &amp; Conquistas
                                    </h1>
                                    <p className="truncate text-xs text-neutral-400">
                                        {user?.nome ? `Jogador: ${user.nome}` : "O teu progresso nesta jornada"}
                                    </p>
                                </div>
                            </div>

                            <div
                                className="flex items-center gap-3 rounded-2xl px-4 py-2.5"
                                style={{ background: "rgba(0,0,0,0.35)", border: `1px solid ${GOLD_BORDER}` }}
                            >
                                <Star size={16} style={{ color: GOLD_BRIGHT }} />
                                <div>
                                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#c4a878]/60">
                                        Medalhas
                                    </p>
                                    <p className="text-sm font-bold leading-tight text-[#f3ead6]">
                                        {stats.completed} <span className="text-neutral-500">/ {stats.total}</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </header>

                    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <RuneStat icon={Trophy} label="Troféus" value={stats.total} color={GOLD} />
                        <RuneStat icon={Check} label="Conquistados" value={stats.completed} color="#8fc46a" />
                        <RuneStat icon={Target} label="Em progresso" value={stats.inProgress} color="#7ec8d8" />
                        <RuneStat icon={Star} label="XP ganho" value={stats.xp.toLocaleString("pt-PT")} color={GOLD_BRIGHT} />
                    </div>

                    <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filtrar conquistas por categoria">
                        {CATEGORIES.map((c) => {
                            const Icon = c.icon;
                            const active = cat === c.id;

                            return (
                                <button
                                    key={c.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setCat(c.id)}
                                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition-all duration-150"
                                    style={active
                                        ? {
                                            background: "linear-gradient(180deg, rgba(196,168,120,0.24) 0%, rgba(196,168,120,0.08) 100%)",
                                            border: `1px solid rgba(196, 168, 120, 0.6)`,
                                            color: GOLD_BRIGHT,
                                            boxShadow: "0 0 14px rgba(196,168,120,0.2)",
                                        }
                                        : {
                                            background: "rgba(10, 20, 16, 0.75)",
                                            border: "1px solid rgba(255,255,255,0.07)",
                                            color: "rgba(196, 168, 120, 0.6)",
                                        }}
                                >
                                    <Icon size={14} strokeWidth={1.8} />
                                    {c.label}
                                    <span
                                        className="rounded-md px-1.5 py-0.5 text-[10px]"
                                        style={{
                                            background: active ? "rgba(196,168,120,0.2)" : "rgba(255,255,255,0.05)",
                                            color: active ? GOLD_BRIGHT : "rgba(255,255,255,0.35)",
                                        }}
                                    >
                                        {counts[c.id]}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {list.map((a) => (
                            <AchievementCard key={a.id} a={a} onOpen={setSel} />
                        ))}
                    </div>

                    {list.length === 0 && (
                        <div
                            className="mt-5 rounded-2xl px-6 py-12 text-center"
                            style={{ background: "rgba(6, 14, 11, 0.6)", border: `1px dashed ${GOLD_BORDER}` }}
                        >
                            <p className="text-sm text-neutral-400">Ainda não há conquistas nesta categoria.</p>
                            <button
                                type="button"
                                onClick={() => navigate("/Maps")}
                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-colors hover:brightness-110"
                                style={{ color: GOLD_BRIGHT }}
                            >
                                Explora os mapas e começa esta jornada <ArrowRight size={14} />
                            </button>
                        </div>
                    )}
                </div>
            </main>

            <AchievementModal a={sel} onClose={() => setSel(null)} />
        </>
    );
}
