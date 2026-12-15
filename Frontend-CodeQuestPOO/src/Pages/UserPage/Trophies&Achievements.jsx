import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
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
import { getConquistas } from "../../Services/users/conquistasService";

// Mesma paleta da barra lateral do jogo: ouro e azul-acinzentado sobre
// verde-escuro, com uma cor única de separador em todos os painéis.
const GOLD = "#c4a878";
const GOLD_BRIGHT = "#f8deb0";
const GOLD_BORDER = "rgba(212, 175, 55, 0.18)";
const PANEL_BG = "rgba(6, 16, 12, 0.72)";
const PANEL_BG_SOLID = "rgba(6, 16, 12, 0.94)";
const PANEL_BLUR = "blur(8px)";
const AZUL = "#9db4c8";

// Acentos dos marcos: versões atenuadas das cores da sidebar, próximas entre
// si para os separadores não parecerem um arco-íris.
const ACENTO = {
    ouro: GOLD,
    areia: "#c8b795",
    azul: AZUL,
    verde: "#a9bba7",
    rosa: "#bfa9ad",
    violeta: "#b2acbb",
    terracota: "#c0a586",
};

const ICONES = {
    trophy: Trophy,
    target: Target,
    crown: Crown,
    star: Star,
    medal: Medal,
    flame: Flame,
    shield: ShieldCheck,
    gem: Gem,
    zap: Zap,
    code: Code2,
    swords: Swords,
    leaf: Leaf,
};

// Cada conquista é um marco no mapa. x/y são percentagens do painel,
// por isso o percurso acompanha qualquer largura de ecrã. Os títulos,
// descrições, XP e progresso vêm da tabela achievements via API.
const ACHIEVEMENTS_BASE = [
    { id: 1, title: "Primeira Vitória", desc: "Conclui o teu primeiro desafio", icon: Trophy, xp: 100, done: 0, total: 1, color: ACENTO.areia, x: 15, y: 20 },
    { id: 2, title: "Início Dedicado", desc: "Conclui 10 desafios", icon: Target, xp: 400, done: 0, total: 10, color: ACENTO.violeta, x: 24, y: 12 },
    { id: 3, title: "Lenda Viva", desc: "Conclui 3 desafios de nível 3", icon: Crown, xp: 600, done: 0, total: 3, color: ACENTO.areia, x: 38, y: 23 },
    { id: 4, title: "Fora da Zona", desc: "Conclui 15 desafios", icon: Star, xp: 500, done: 0, total: 15, color: ACENTO.azul, x: 30, y: 38 },
    { id: 5, title: "Mestre dos Desafios", desc: "Conclui os 23 desafios do jogo", icon: Medal, xp: 200, done: 0, total: 23, color: ACENTO.azul, x: 16, y: 45 },
    { id: 6, title: "Sequência de 3 dias", desc: "Pratica 3 dias seguidos", icon: Flame, xp: 150, done: 0, total: 3, color: ACENTO.terracota, x: 25, y: 59 },
    { id: 7, title: "Perfeccionista", desc: "Conclui 10 desafios com 100% de pontuação", icon: ShieldCheck, xp: 300, done: 0, total: 10, color: ACENTO.rosa, x: 40, y: 51 },
    { id: 8, title: "Código Impecável", desc: "Conclui 10 desafios sem erros de sintaxe", icon: Gem, xp: 250, done: 0, total: 10, color: ACENTO.violeta, x: 54, y: 38 },
    { id: 9, title: "Sequência de 7 dias", desc: "Pratica 7 dias seguidos", icon: Flame, xp: 200, done: 0, total: 7, color: ACENTO.terracota, x: 68, y: 28 },
    { id: 10, title: "Maratonista", desc: "Conclui 10 sessões de estudo", icon: Zap, xp: 300, done: 0, total: 10, color: ACENTO.azul, x: 82, y: 37 },
    { id: 11, title: "Sequência de 30 dias", desc: "Pratica 30 dias seguidos", icon: Flame, xp: 500, done: 0, total: 30, color: ACENTO.terracota, x: 89, y: 52 },
    { id: 12, title: "Programador Persistente", desc: "Conclui 20 desafios", icon: Code2, xp: 400, done: 0, total: 20, color: ACENTO.ouro, x: 76, y: 63 },
    { id: 13, title: "Boss Hunter", desc: "Derrota os 6 chefes do jogo", icon: Swords, xp: 450, done: 0, total: 6, color: ACENTO.rosa, x: 60, y: 75 },
    { id: 14, title: "Mestre da Floresta", desc: "Conclui os 8 desafios do mapa Floresta dos Algoritmos", icon: Leaf, xp: 1000, done: 0, total: 8, color: ACENTO.verde, x: 43, y: 84 },
];

// Percentagem e estado derivados do progresso real (nunca 77% num 7/10).
function montarConquistas(lista) {
    return lista.map((a) => {
        const total = Math.max(Number(a.total) || 1, 1);
        const done = Math.min(Math.max(Number(a.done) || 0, 0), total);
        const pct = Math.round((done / total) * 100);

        return { ...a, done, total, pct, completed: pct >= 100 };
    });
}

function construirConquistas(servidor = []) {
    if (!Array.isArray(servidor) || servidor.length === 0) {
        return montarConquistas(ACHIEVEMENTS_BASE);
    }

    return montarConquistas(
        ACHIEVEMENTS_BASE.map((base) => {
            const remoto = servidor.find((item) => Number(item.id) === base.id);
            if (!remoto) return base;

            return {
                ...base,
                title: remoto.titulo ?? base.title,
                desc: remoto.descricao ?? base.desc,
                icon: ICONES[remoto.icone] ?? base.icon,
                color: remoto.cor || base.color,
                xp: Number(remoto.xp_recompensa ?? base.xp),
                done: Number(remoto.progresso ?? 0),
                total: Number(remoto.total ?? base.total) || 1,
            };
        })
    );
}

// Curva suave (Catmull-Rom) entre cada par de marcos, para a trilha parecer um caminho.
function curveSegment(prev, from, to, next) {
    const c1x = from.x + (to.x - prev.x) / 6;
    const c1y = from.y + (to.y - prev.y) / 6;
    const c2x = to.x - (next.x - from.x) / 6;
    const c2y = to.y - (next.y - from.y) / 6;

    return `M ${from.x} ${from.y} C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${to.x} ${to.y}`;
}

function construirTrilha(conquistas) {
    return conquistas.slice(0, -1).map((from, i) => {
        const prev = conquistas[i - 1] || from;
        const to = conquistas[i + 1];
        const next = conquistas[i + 2] || to;

        return { from, to, d: curveSegment(prev, from, to, next) };
    });
}

function TrailNode({ a, onOpen }) {
    const ring = `conic-gradient(${a.completed ? a.color : "rgba(196,168,120,0.32)"} ${a.pct}%, rgba(255,255,255,0.06) 0)`;

    return (
        <div
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${a.x}%`, top: `${a.y}%` }}
        >
            <button
                type="button"
                onClick={() => onOpen(a)}
                title={`${a.title} · ${a.done}/${a.total}`}
                aria-label={`${a.title}: ${a.done} de ${a.total}`}
                className="group relative flex h-[52px] w-[52px] items-center justify-center rounded-full transition-transform duration-200 hover:scale-110 focus:outline-none focus-visible:scale-110 focus-visible:ring-2 focus-visible:ring-[#c4a878] sm:h-16 sm:w-16 xl:h-[68px] xl:w-[68px]"
            >
                <span className="absolute inset-0 rounded-full" style={{ background: ring }} />
                <span
                    className="absolute inset-[3px] rounded-full transition-colors duration-200"
                    style={{
                        background: a.completed
                            ? `radial-gradient(circle at 32% 26%, ${a.color}66 0%, #132018 58%, #070f0b 100%)`
                            : "radial-gradient(circle at 32% 26%, #26332c 0%, #101a15 62%, #070f0b 100%)",
                        border: `1px solid ${a.completed ? a.color : "rgba(196,168,120,0.22)"}`,
                        boxShadow: a.completed
                            ? `0 0 18px ${a.color}55, inset 0 0 12px ${a.color}33`
                            : "inset 0 2px 10px rgba(0,0,0,0.7)",
                        color: a.completed ? a.color : "rgba(196,168,120,0.5)",
                    }}
                >
                    <span className="flex h-full w-full items-center justify-center">
                        <a.icon strokeWidth={1.6} className="h-[22px] w-[22px] sm:h-6 sm:w-6 xl:h-7 xl:w-7" />
                    </span>
                </span>

                {a.completed && (
                    <span
                        className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#0a1410] text-black sm:h-5 sm:w-5"
                        style={{ background: a.color }}
                    >
                        <Check size={10} strokeWidth={3} />
                    </span>
                )}
            </button>

            <span className="mt-1.5 hidden w-[104px] truncate text-center text-[10px] font-bold uppercase tracking-wider text-[#c4a878]/70 md:block">
                {a.title}
            </span>
        </div>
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
                    background: PANEL_BG_SOLID,
                    border: `1px solid ${GOLD_BORDER}`,
                    backdropFilter: PANEL_BLUR,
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
                    <span
                        className="flex h-20 w-20 items-center justify-center rounded-full"
                        style={{
                            background: a.completed
                                ? `radial-gradient(circle at 32% 26%, ${a.color}66 0%, #132018 56%, #070f0b 100%)`
                                : "radial-gradient(circle at 32% 26%, #26332c 0%, #101a15 60%, #070f0b 100%)",
                            border: `2px solid ${a.completed ? a.color : "rgba(196,168,120,0.25)"}`,
                            boxShadow: a.completed ? `0 0 24px ${a.color}55` : "inset 0 2px 12px rgba(0,0,0,0.7)",
                            color: a.completed ? a.color : "rgba(196,168,120,0.5)",
                        }}
                    >
                        <Icon size={34} strokeWidth={1.5} />
                    </span>

                    <h2 className="mt-4 text-xl leading-tight text-[#f3ead6]">{a.title}</h2>

                    <span
                        className="mt-2 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                        style={{
                            background: "rgba(212, 175, 55, 0.12)",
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
    const [sel, setSel] = useState(null);
    const [user, setUser] = useState(null);
    const [conquistas, setConquistas] = useState(() => construirConquistas());
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        let ativo = true;

        async function carregar() {
            try {
                const storedUser = localStorage.getItem("cq_user");

                if (!storedUser) {
                    if (ativo) setErro("Sessão não encontrada. Inicia sessão para ver as tuas conquistas.");
                    return;
                }

                if (ativo) setUser(JSON.parse(storedUser));

                const dados = await getConquistas();
                if (ativo && Array.isArray(dados?.conquistas)) {
                    setConquistas(construirConquistas(dados.conquistas));
                }
            } catch (error) {
                console.error("Erro ao carregar conquistas:", error);
                if (ativo) setErro("Não foi possível carregar as conquistas.");
            } finally {
                if (ativo) setLoading(false);
            }
        }

        carregar();

        return () => {
            ativo = false;
        };
    }, []);

    const stats = useMemo(() => {
        const completed = conquistas.filter((a) => a.completed);
        const total = conquistas.length || 1;

        return {
            total: conquistas.length,
            completed: completed.length,
            pct: Math.round((completed.length / total) * 100),
        };
    }, [conquistas]);

    const TRAIL = useMemo(() => construirTrilha(conquistas), [conquistas]);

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
                        style={{ background: PANEL_BG_SOLID, border: `1px solid ${GOLD_BORDER}` }}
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

            <main className="relative ml-20 min-h-screen px-4 pb-16 pt-6 text-neutral-100 md:ml-64 md:px-8" style={{ background: "#07100c" }}>
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        backgroundImage:
                            "radial-gradient(circle at 20% 0%, rgba(196,168,120,0.10), transparent 45%), radial-gradient(circle at 80% 15%, rgba(157,180,200,0.07), transparent 40%)",
                    }}
                />

                <div className="relative mx-auto w-full max-w-6xl 2xl:max-w-7xl">

                    {/* TABLETE DO MAPA */}
                    <header
                        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl px-5 py-4"
                        style={{
                            background: PANEL_BG,
                            border: `1px solid ${GOLD_BORDER}`,
                            backdropFilter: PANEL_BLUR,
                            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 20px 40px -30px #000",
                        }}
                    >
                        <div className="flex items-center gap-4">
                            <span
                                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
                                style={{
                                    background: "radial-gradient(circle at 32% 26%, #c4a87866 0%, #182418 58%, #08110d 100%)",
                                    border: "2px solid #c4a878",
                                    color: GOLD_BRIGHT,
                                }}
                            >
                                <Trophy size={26} strokeWidth={1.5} />
                            </span>

                            <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#c4a878]/70">
                                    Mapa de conquistas
                                </p>
                                <h1 className="mt-0.5 text-xl leading-tight text-[#f3ead6] md:text-2xl">
                                    A Jornada do Programador
                                </h1>
                                <p className="truncate text-xs text-neutral-400">
                                    {user?.nome ? `Jogador: ${user.nome}` : "Segue a trilha e recolhe cada medalha"}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <Sparkles size={16} style={{ color: GOLD_BRIGHT }} />
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#c4a878]/60">
                                    Conquistadas
                                </p>
                                <p className="text-sm font-bold leading-tight text-[#f3ead6]">
                                    {stats.completed} <span className="text-neutral-500">/ {stats.total}</span>
                                    <span className="ml-2 text-[11px] font-normal text-[#c4a878]/60">{stats.pct}%</span>
                                </p>
                            </div>
                        </div>
                    </header>

                    {/* MAPA */}
                    <div
                        className="relative mt-5 h-[560px] overflow-hidden rounded-3xl md:h-[600px] xl:h-[640px]"
                        style={{
                            background: "radial-gradient(circle at 50% 40%, rgba(14, 28, 22, 0.95) 0%, rgba(6, 14, 11, 0.98) 75%)",
                            border: `1px solid ${GOLD_BORDER}`,
                            boxShadow: "inset 0 0 60px rgba(0,0,0,0.6)",
                        }}
                    >
                        {/* textura do terreno */}
                        <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                                backgroundImage:
                                    "radial-gradient(rgba(196,168,120,0.10) 1px, transparent 1px), radial-gradient(circle at 25% 70%, rgba(196,168,120,0.07), transparent 45%), radial-gradient(circle at 78% 30%, rgba(157,180,200,0.06), transparent 40%)",
                                backgroundSize: "24px 24px, auto, auto",
                            }}
                        />

                        {/* rosa dos ventos e regiões */}
                        <svg
                            className="pointer-events-none absolute right-5 top-5 h-16 w-16 text-[#c4a878] opacity-25"
                            viewBox="0 0 100 100"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            aria-hidden="true"
                        >
                            <circle cx="50" cy="50" r="30" />
                            <path d="M50 8 L57 50 L50 92 L43 50 Z" />
                            <path d="M8 50 L50 43 L92 50 L50 57 Z" />
                        </svg>

                        <span className="pointer-events-none absolute left-[6%] top-[6%] text-[10px] font-bold uppercase tracking-[0.3em] text-[#c4a878]/25">
                            Floresta dos Algoritmos
                        </span>
                        <span className="pointer-events-none absolute right-[6%] top-[62%] text-[10px] font-bold uppercase tracking-[0.3em] text-[#c4a878]/25">
                            Ruínas
                        </span>

                        {/* trilha */}
                        <svg
                            className="pointer-events-none absolute inset-0 h-full w-full"
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                        >
                            {TRAIL.map(({ from, d }) => (
                                <path
                                    key={`base-${from.id}`}
                                    d={d}
                                    fill="none"
                                    stroke="rgba(0,0,0,0.55)"
                                    strokeWidth={8}
                                    strokeLinecap="round"
                                    vectorEffect="non-scaling-stroke"
                                />
                            ))}

                            {TRAIL.map(({ from, to, d }) => (
                                <path
                                    key={`line-${from.id}`}
                                    d={d}
                                    fill="none"
                                    stroke={to.completed ? "rgba(196,168,120,0.6)" : "rgba(196,168,120,0.18)"}
                                    strokeWidth={2.5}
                                    strokeLinecap="round"
                                    vectorEffect="non-scaling-stroke"
                                />
                            ))}
                        </svg>

                        {/* marcos */}
                        {conquistas.map((a) => (
                            <TrailNode key={a.id} a={a} onOpen={setSel} />
                        ))}
                    </div>

                    {/* legenda */}
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#c4a878]/55">
                        <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: GOLD }} />
                            Conquistada
                        </span>
                        <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full border border-[#c4a878]/40" />
                            Em progresso
                        </span>
                        <span className="flex items-center gap-2">
                            <span className="h-0.5 w-6" style={{ background: "rgba(196,168,120,0.18)" }} />
                            Trilha por percorrer
                        </span>
                    </div>
                </div>
            </main>

            <AchievementModal a={sel} onClose={() => setSel(null)} />
        </>
    );
}
