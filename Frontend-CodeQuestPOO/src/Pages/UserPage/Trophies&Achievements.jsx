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

const CATEGORIES = [
    { id: "all", label: "Todas", icon: Award },
    { id: "progress", label: "Progresso", icon: Target },
    { id: "perf", label: "Perfeição", icon: ShieldCheck },
    { id: "streak", label: "Sequência", icon: Flame },
    { id: "special", label: "Especial", icon: Sparkles },
];

const ACHIEVEMENTS_DATA = [
    { id: 1, title: "Primeira Vitória", desc: "Conclui o teu primeiro desafio", icon: Trophy, xp: 100, done: 1, total: 1, color: "#eab308", cat: "progress" },
    { id: 2, title: "Início Dedicado", desc: "Conclui 10 desafios", icon: Target, xp: 400, done: 7, total: 10, color: "#a855f7", cat: "progress" },
    { id: 3, title: "Lenda Viva", desc: "Conclui 10 desafios de nível lendário", icon: Crown, xp: 600, done: 5, total: 10, color: "#eab308", cat: "special" },
    { id: 4, title: "Mestre dos Desafios", desc: "Conclui 90 desafios no total", icon: Medal, xp: 200, done: 49, total: 90, color: "#22d3ee", cat: "progress" },
    { id: 5, title: "Fora da Zona", desc: "Conclui 15 desafios", icon: Star, xp: 500, done: 3, total: 15, color: "#22d3ee", cat: "special" },
    { id: 6, title: "Perfeccionista", desc: "Conclui 10 desafios sem falhas", icon: ShieldCheck, xp: 300, done: 10, total: 10, color: "#ec4899", cat: "perf" },
    { id: 7, title: "Código Impecável", desc: "Conclui 10 desafios sem erros de sintaxe", icon: Gem, xp: 250, done: 7, total: 10, color: "#a855f7", cat: "perf" },
    { id: 8, title: "Sequência de 3 dias", desc: "Pratica 3 dias seguidos", icon: Flame, xp: 150, done: 3, total: 3, color: "#f97316", cat: "streak" },
    { id: 9, title: "Sequência de 30 dias", desc: "Pratica 30 dias seguidos", icon: Flame, xp: 500, done: 30, total: 30, color: "#22d3ee", cat: "streak" },
    { id: 10, title: "Maratonista", desc: "Conclui 10 sessões de estudo", icon: Zap, xp: 300, done: 3, total: 10, color: "#6366f1", cat: "progress" },
    { id: 11, title: "Programador Persistente", desc: "Conclui 50 desafios", icon: Code2, xp: 400, done: 34, total: 50, color: "#eab308", cat: "progress" },
    { id: 12, title: "Mestre da Floresta", desc: "Conclui 70% do mapa Floresta dos Algoritmos", icon: Leaf, xp: 1000, done: 10, total: 10, color: "#22c55e", cat: "special" },
    { id: 13, title: "Sequência de 7 dias", desc: "Pratica 7 dias seguidos", icon: Flame, xp: 200, done: 3, total: 7, color: "#f97316", cat: "streak" },
    { id: 14, title: "Boss Hunter", desc: "Derrota 10 chefes do jogo", icon: Swords, xp: 450, done: 1, total: 10, color: "#ef4444", cat: "special" },
];

// Percentagem e estado de conclusão são sempre derivados do progresso real,
// para nunca aparecer 77% num 7/10 ou "concluído" num 5/10.
const ACHIEVEMENTS = ACHIEVEMENTS_DATA.map((a) => {
    const total = Math.max(a.total, 1);
    const done = Math.min(a.done, total);
    const pct = Math.round((done / total) * 100);

    return { ...a, done, pct, completed: pct >= 100 };
});

function SummaryCard({ icon: Icon, label, value, color }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900/50 px-4 py-3">
            <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: `${color}33`, background: `${color}14`, color }}
            >
                <Icon size={18} />
            </span>
            <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">{label}</p>
                <p className="text-lg font-bold leading-tight text-white">{value}</p>
            </div>
        </div>
    );
}

function AchievementCard({ a, onOpen }) {
    const Icon = a.icon;

    return (
        <button
            type="button"
            onClick={() => onOpen(a)}
            className="flex h-full w-full flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/50 p-5 text-left transition-colors hover:border-neutral-700 hover:bg-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
            <div className="flex items-start gap-4">
                <span className="relative shrink-0">
                    <span
                        className="flex h-12 w-12 items-center justify-center rounded-xl border"
                        style={{ borderColor: `${a.color}33`, background: `${a.color}14`, color: a.color }}
                    >
                        <Icon size={22} />
                    </span>
                    {a.completed && (
                        <span
                            className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-neutral-900 text-black"
                            style={{ background: a.color }}
                        >
                            <Check size={11} strokeWidth={3} />
                        </span>
                    )}
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-sm font-bold text-white">{a.title}</h3>
                        <span
                            className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold"
                            style={{ borderColor: `${a.color}33`, background: `${a.color}12`, color: a.color }}
                        >
                            +{a.xp} XP
                        </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-400">{a.desc}</p>
                </div>
            </div>

            <div className="mt-auto">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider">
                    <span className={a.completed ? "text-emerald-400" : "text-neutral-500"}>
                        {a.completed ? "Conquistado" : "Em progresso"}
                    </span>
                    <span className="text-neutral-500">{a.done}/{a.total}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{ width: `${a.pct}%`, background: a.color }}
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

    const Icon = a.icon;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={onClose}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={a.title}
                onClick={(event) => event.stopPropagation()}
                className="relative w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl shadow-black/60"
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fechar"
                    className="absolute right-3 top-3 rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-white/5 hover:text-white"
                >
                    <X size={18} />
                </button>

                <div className="flex items-center gap-4 pr-8">
                    <span
                        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border"
                        style={{ borderColor: `${a.color}33`, background: `${a.color}14`, color: a.color }}
                    >
                        <Icon size={26} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold text-white">{a.title}</h2>
                        <span
                            className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                            style={{ background: `${a.color}14`, color: a.color }}
                        >
                            {a.completed ? "Conquistado" : "Em progresso"}
                        </span>
                    </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-neutral-400">{a.desc}</p>

                <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        <span>Progresso</span>
                        <span>{a.done}/{a.total} · {a.pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{ width: `${a.pct}%`, background: a.color }}
                        />
                    </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Recompensa</span>
                    <span className="flex items-center gap-1.5 text-sm font-bold" style={{ color: a.color }}>
                        <Star size={14} /> +{a.xp.toLocaleString("pt-PT")} XP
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

                <main className="ml-20 flex min-h-screen items-center justify-center bg-neutral-950 px-4 md:ml-64">
                    <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6 text-center">
                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400">
                            <Trophy size={22} />
                        </span>
                        <p className="mt-4 text-sm text-neutral-300">{erro}</p>
                        <button
                            type="button"
                            onClick={() => navigate("/Login")}
                            className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-300 transition-colors hover:bg-cyan-500/20"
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

            <main className="min-h-screen bg-neutral-950 text-neutral-100 md:ml-64">
                <div className="ml-20 w-full max-w-6xl px-4 py-8 md:ml-0 md:px-8">

                    <header className="flex flex-col gap-4 border-b border-neutral-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                                <Award size={22} />
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-2xl font-bold tracking-tight text-white">
                                    Troféus &amp; Conquistas
                                </h1>
                                <p className="truncate text-xs text-neutral-500">
                                    {user?.nome ? `Progresso de ${user.nome}` : "O teu progresso nesta jornada"}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-xs text-neutral-400">
                            <Trophy size={14} className="text-amber-400" />
                            <span>
                                <strong className="text-white">{stats.completed}</strong> de {stats.total} conquistadas
                            </span>
                        </div>
                    </header>

                    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <SummaryCard icon={Trophy} label="Troféus" value={stats.total} color="#eab308" />
                        <SummaryCard icon={Check} label="Conquistados" value={stats.completed} color="#22c55e" />
                        <SummaryCard icon={Target} label="Em progresso" value={stats.inProgress} color="#22d3ee" />
                        <SummaryCard icon={Star} label="XP ganho" value={stats.xp.toLocaleString("pt-PT")} color="#a855f7" />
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
                                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                                        active
                                            ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                                            : "border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200"
                                    }`}
                                >
                                    <Icon size={14} />
                                    {c.label}
                                    <span
                                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                                            active ? "bg-cyan-500/15 text-cyan-200" : "bg-white/5 text-neutral-500"
                                        }`}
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
                        <div className="mt-5 rounded-2xl border border-dashed border-neutral-800 bg-neutral-900/30 px-6 py-12 text-center">
                            <p className="text-sm text-neutral-400">Ainda não há conquistas nesta categoria.</p>
                            <button
                                type="button"
                                onClick={() => navigate("/Maps")}
                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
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
