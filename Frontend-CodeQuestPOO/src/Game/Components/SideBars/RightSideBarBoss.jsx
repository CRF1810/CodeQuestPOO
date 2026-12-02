import { useState, useEffect, useRef } from "react";
import BossBannerImgMap1 from "../../..../../../Assets/Maps/BannerBoss-Map1.png";
import BossBannerImgMap2 from "../../..../../../Assets/Maps/BannerBoss-Map2.png";
import BossBannerImgMap3 from "../../..../../../Assets/Maps/BannerBoss-Map3.png";

import { CheckSquare, Info, Lightbulb, Timer, X } from "lucide-react";

// ─── PALETA ────────────────────────────────────────────────────────────────

const GOLD = "#c4a878";
const GOLD_SOFT = "rgba(212, 175, 55, 0.18)";
const PANEL_BG = "rgba(6, 16, 12, 0.72)";

const BOSS_HP_CONFIG = {
    maxHp: 1000,
};

// Proporção real de cada banner, para a arte aparecer inteira sem cortes.
const BOSS_ASPECT = {
    1: "1423 / 752",
    2: "1672 / 941",
    3: "1671 / 941",
};

const OBJETIVO = {
    texto: "Complete 3 desafios sem usar dicas",
    atual: 1,
    total: 3,
    recompensa: "+100 XP",
};

const bossBarStyles = `
  @keyframes bossShimmer {
    0% { transform: translateX(-120%); }
    100% { transform: translateX(250%); }
  }
  @keyframes bossFlash {
    0% { opacity: 1; }
    30% { opacity: 0.15; }
    60% { opacity: 0.85; }
    100% { opacity: 0; }
  }
  @keyframes bossShake {
    0%,100% { transform: translateX(0); }
    20% { transform: translateX(-4px); }
    40% { transform: translateX(4px); }
    60% { transform: translateX(-3px); }
    80% { transform: translateX(3px); }
  }
  @keyframes bossPulseLow {
    0%,100% { box-shadow: 0 0 6px 1px rgba(224,90,90,0.5); }
    50% { box-shadow: 0 0 18px 4px rgba(224,90,90,0.9); }
  }
  .boss-bar-fill.low { animation: bossPulseLow 1.2s ease-in-out infinite; }
  .boss-bar-track.shaking { animation: bossShake 0.4s ease-out; }
  .boss-flash.active { animation: bossFlash 0.45s ease-out forwards; }
`;

function Panel({ children }) {
    return (
        <section
            className="rounded-2xl p-3.5"
            style={{ background: PANEL_BG, border: `1px solid ${GOLD_SOFT}`, backdropFilter: "blur(8px)" }}
        >
            {children}
        </section>
    );
}

function PanelTitle({ icon, children }) {
    return (
        <div className="flex items-center gap-2">
            <span style={{ color: GOLD, display: "flex" }}>{icon}</span>
            <h2
                className="text-[11px] font-bold uppercase tracking-[0.14em]"
                style={{ fontFamily: "'Cinzel', Georgia, serif", color: "rgba(255,255,255,0.85)" }}
            >
                {children}
            </h2>
        </div>
    );
}

function ObjetivoBox({ objetivo }) {
    const pct = Math.min((objetivo.atual / objetivo.total) * 100, 100);
    const done = objetivo.atual >= objetivo.total;

    return (
        <Panel>
            <PanelTitle icon={<CheckSquare size={13} />}>Missão</PanelTitle>
            <p className="mt-2 text-[11px] leading-relaxed text-gray-400">{objetivo.texto}</p>

            <div className="mt-2.5 flex items-center justify-between text-[10px] text-gray-500">
                <span>Progresso</span>
                <span className="font-bold" style={{ color: done ? GOLD : "#9db4c8" }}>
                    {objetivo.atual}/{objetivo.total}
                </span>
            </div>

            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                        width: `${pct}%`,
                        background: done ? `linear-gradient(90deg, #8b5e1a, ${GOLD})` : "rgba(157, 180, 200, 0.7)",
                    }}
                />
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-[10px]" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
                <span className="text-gray-500">Recompensa</span>
                <span className="font-bold" style={{ color: GOLD }}>{objetivo.recompensa}</span>
            </div>
        </Panel>
    );
}

function PedirDica({ hints }) {
    const [mostrarDica, setMostrarDica] = useState(false);
    const dica = typeof hints === "string"
        ? hints
        : hints?.start ?? Object.values(hints ?? {}).find(value => typeof value === "string")
            ?? "Lê a pergunta com atenção, identifica o conceito principal e elimina as opções que não respondem diretamente ao que é pedido.";

    return (
        <Panel>
            <div className="flex items-start justify-between gap-2">
                <PanelTitle icon={<Lightbulb size={13} />}>Dica</PanelTitle>
                <button
                    type="button"
                    aria-expanded={mostrarDica}
                    onClick={() => setMostrarDica(value => !value)}
                    className="shrink-0 rounded-md px-2.5 py-1 text-[10px] font-bold transition-colors hover:brightness-110"
                    style={{
                        background: "rgba(212, 175, 55, 0.12)",
                        color: "#f8deb0",
                        border: `1px solid ${GOLD_SOFT}`,
                        cursor: "pointer",
                    }}
                >
                    {mostrarDica ? "Ocultar" : "Ver"}
                </button>
            </div>
            <p aria-live="polite" className="mt-2 text-[11px] leading-relaxed text-gray-400">
                {mostrarDica ? dica : "Revela uma pista para esta pergunta."}
            </p>
        </Panel>
    );
}

function BossBanner({ correct = 0, totalFases = 5, mapaId = 1 }) {
    const [shaking, setShaking] = useState(false);
    const [flashing, setFlashing] = useState(false);
    const prevCorrect = useRef(correct);

    const BOSS_BANNERS = {
        1: BossBannerImgMap1,
        2: BossBannerImgMap2,
        3: BossBannerImgMap3,
    };
    const bossImg = BOSS_BANNERS[mapaId] ?? BossBannerImgMap1;

    const maxHp = BOSS_HP_CONFIG.maxHp;
    const hpAtual = Math.max(0, Math.round(maxHp - (correct / totalFases) * maxHp));
    const pct = (hpAtual / maxHp) * 100;

    useEffect(() => {
        if (correct > prevCorrect.current) {
            // Reinicia a animação no frame seguinte, fora do corpo do efeito.
            const id = setTimeout(() => {
                setFlashing(false);
                setShaking(false);

                requestAnimationFrame(() => {
                    setFlashing(true);
                    setShaking(true);
                    setTimeout(() => setShaking(false), 1000);
                    setTimeout(() => setFlashing(false), 1100);
                });
            }, 0);

            prevCorrect.current = correct;

            return () => clearTimeout(id);
        }
        prevCorrect.current = correct;
    }, [correct]);

    const barStyle = pct <= 0
        ? { bg: "linear-gradient(90deg,#1a1a1a,#444)", state: "Derrotado" }
        : pct <= 30
            ? { bg: "linear-gradient(90deg,#6b1212,#b03030)", state: "Crítico!" }
            : pct <= 60
                ? { bg: "linear-gradient(90deg,#7a3a0a,#e08a2a)", state: "Ferido" }
                : { bg: "linear-gradient(90deg,#6b1212,#e05a5a)", state: "Saudável" };

    return (
        <Panel>
            <PanelTitle icon={<span className="text-[11px]">⚔️</span>}>Boss</PanelTitle>

            <div
                className="mt-2.5 w-full overflow-hidden rounded-xl"
                style={{
                    aspectRatio: BOSS_ASPECT[mapaId] ?? "16 / 9",
                    background: "#050d09",
                    border: `1px solid ${GOLD_SOFT}`,
                    position: "relative",
                }}
            >
                <style>{bossBarStyles}</style>

                <img
                    src={bossImg}
                    alt="Boss Banner"
                    style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        objectPosition: "center",
                        display: "block",
                    }}
                />

                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.25) 45%, rgba(0,0,0,0) 70%)",
                        pointerEvents: "none",
                    }}
                />

                <div style={{ position: "absolute", bottom: 10, left: 12, right: 12, zIndex: 10 }}>
                    <div
                        className={`boss-bar-track h-3 overflow-hidden rounded-full border relative ${shaking ? "shaking" : ""}`}
                        style={{ background: "rgba(0,0,0,0.5)", borderColor: "rgba(224, 90, 90, 0.35)" }}
                    >
                        <div
                            className={`boss-bar-fill h-full rounded-full relative overflow-hidden ${pct <= 30 && pct > 0 ? "low" : ""}`}
                            style={{
                                width: `${pct}%`,
                                background: barStyle.bg,
                                transition: "width 0.7s cubic-bezier(0.25,0.46,0.45,0.94)",
                            }}
                        >
                            <div style={{
                                position: "absolute", inset: 0,
                                background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.3) 50%,transparent)",
                                animation: "bossShimmer 2s ease-in-out infinite",
                            }} />
                        </div>

                        <div
                            className={`boss-flash absolute inset-0 rounded-full bg-white pointer-events-none opacity-0 ${flashing ? "active" : ""}`}
                        />
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[9px]">
                        <span style={{ color: pct <= 30 ? "#e05a5a" : "rgba(255,255,255,0.45)" }}>{barStyle.state}</span>
                        <span className="text-gray-400">{hpAtual} / {maxHp} HP</span>
                    </div>
                </div>
            </div>
        </Panel>
    );
}

function getWrongStyle(wrong, limit = 5) {
    const ratio = wrong / limit

    if (ratio === 0) return "text-white"
    if (ratio <= 0.4) return "text-yellow-300"
    if (ratio <= 0.6) return "text-orange-400"
    if (ratio < 1) return "text-red-400"
    return "text-red-500"
}

function RailSkeleton() {
    return (
        <div className="flex flex-col gap-3">
            {[72, 88, 200].map((height) => (
                <div
                    key={height}
                    className="animate-pulse rounded-2xl"
                    style={{ height, background: "rgba(6, 16, 12, 0.6)", border: `1px solid ${GOLD_SOFT}` }}
                />
            ))}
        </div>
    );
}

export default function RightSideBarBoss({ time, attempts, wrong = 0, correct = 0, totalFases = 8, mapaId = 1, hints }) {
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState(null);
    const [aberto, setAberto] = useState(false);

    const objetivo = OBJETIVO;

    function formatTime(totalSeconds) {
        const horas = Math.floor(totalSeconds / 3600);
        const minutos = Math.floor((totalSeconds % 3600) / 60);
        const segundos = totalSeconds % 60;

        const partes = [];
        if (horas > 0) partes.push(`${horas}h`);
        if (minutos > 0 || horas > 0) partes.push(`${minutos}m`);
        partes.push(`${segundos}s`);

        return partes.join(" ");
    }

    useEffect(() => {
        const token = localStorage.getItem("cq_token");
        const storedUser = localStorage.getItem("cq_user");

        const id = setTimeout(() => {
            if (!storedUser || !token) setErro("Utilizador não autenticado");
            setLoading(false);
        }, 0);

        return () => clearTimeout(id);
    }, [mapaId]);

    return (
        <>
            <button
                type="button"
                aria-expanded={aberto}
                aria-controls="painel-boss"
                onClick={() => setAberto((valor) => !valor)}
                className="fixed bottom-4 right-3 z-[46] flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold text-white shadow-lg lg:hidden"
                style={{ background: PANEL_BG, border: `1px solid ${GOLD_SOFT}`, backdropFilter: "blur(8px)" }}
            >
                <Info size={14} style={{ color: GOLD }} />
                {aberto ? "Fechar" : "Desafio"}
            </button>

            {aberto && (
                <button
                    type="button"
                    aria-label="Fechar informação do desafio"
                    onClick={() => setAberto(false)}
                    className="fixed inset-0 z-[44] bg-black/60 lg:hidden"
                />
            )}

        <aside
            id="painel-boss"
            className={`fixed right-0 top-[72px] bottom-0 z-[45] flex w-[320px] max-w-[86vw] flex-col transition-transform duration-300 lg:z-40 lg:translate-x-0 lg:transition-none xl:w-[340px] ${aberto ? "translate-x-0" : "translate-x-full"}`}
        >
            <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 py-5 [scrollbar-width:none]">
                {loading ? (
                    <RailSkeleton />
                ) : (
                    <>
                        {erro && (
                            <Panel>
                                <p className="text-[11px] leading-relaxed text-red-300">{erro}</p>
                            </Panel>
                        )}

                        <ObjetivoBox objetivo={objetivo} />
                        <PedirDica hints={hints} />
                        <BossBanner correct={correct} totalFases={totalFases} mapaId={mapaId} />

                        <div
                            className="mt-auto flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[11px]"
                            style={{ background: PANEL_BG, border: `1px solid ${GOLD_SOFT}` }}
                        >
                            <span className="flex items-center gap-1.5 text-gray-500">
                                <Timer size={12} /> {formatTime(time)}
                            </span>

                            {attempts !== undefined ? (
                                <span className="text-gray-500">
                                    Tentativas <strong className="text-white">{attempts}</strong>
                                </span>
                            ) : (
                                <span className="flex items-center gap-1.5 text-gray-500">
                                    <X size={12} />
                                    <strong className={getWrongStyle(wrong)}>{wrong ?? 0}</strong>
                                </span>
                            )}
                        </div>
                    </>
                )}
            </div>
        </aside>
        </>
    );
}
