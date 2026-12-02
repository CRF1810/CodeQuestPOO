import { useState, useEffect } from "react";
import mapImg from "../../..../../../Assets/Maps/Map1.png";
import mapImg2 from "../../..../../../Assets/Maps/Map2.png";
import mapImg3 from "../../..../../../Assets/Maps/Map3.png";
import { getLevelsByMap } from "../../../Services/maps/levelService";
import { getProgresso } from "../../../Services/users/userStatsService";

import { CheckSquare, Info, Lightbulb, Lock, Timer, X } from "lucide-react";

import Button1 from "../../..../../../Assets/Buttons/1.png"
import Button2 from "../../..../../../Assets/Buttons/2.png"
import Button3 from "../../..../../../Assets/Buttons/3.png"
import Button4 from "../../..../../../Assets/Buttons/4.png"
import Button5 from "../../..../../../Assets/Buttons/5.png"
import Button6 from "../../..../../../Assets/Buttons/6.png"
import Button7 from "../../..../../../Assets/Buttons/7.png"
import Button8 from "../../..../../../Assets/Buttons/8.png"


const GOLD = "#c4a878";
const GOLD_SOFT = "rgba(212, 175, 55, 0.18)";
const PANEL_BG = "rgba(6, 16, 12, 0.72)";

const CHALLENGE_POSITIONS_MAP_1 = {
    1: { x: 34, y: 88 },
    2: { x: 48, y: 78 },
    3: { x: 62, y: 68 },
    4: { x: 30, y: 52 },
    5: { x: 65, y: 42 },
    6: { x: 90, y: 30 },
    7: { x: 10, y: 35 },
    8: { x: 46, y: 18 },
};

const CHALLENGE_POSITIONS_MAP_2 = {
    1: { x: 22, y: 75 },
    2: { x: 58, y: 70 },
    3: { x: 68, y: 58 },
    4: { x: 30, y: 52 },
    5: { x: 49, y: 40 },
    6: { x: 90, y: 30 },
    7: { x: 27, y: 30 },
    8: { x: 55, y: 15 },
};

const CHALLENGE_POSITIONS_MAP_3 = {
    1: { x: 25, y: 88 },
    2: { x: 58, y: 70 },
    3: { x: 48, y: 58 },
    4: { x: 8, y: 65 },
    5: { x: 30, y: 40 },
    6: { x: 75, y: 45 },
    7: { x: 50, y: 35 },
};

const BUTTON_IMAGES = {
    1: Button1,
    2: Button2,
    3: Button3,
    4: Button4,
    5: Button5,
    6: Button6,
    7: Button7,
    8: Button8,
};

const OBJETIVO = {
    texto: "Complete 3 desafios sem usar dicas",
    atual: 1,
    total: 3,
    recompensa: "+100 XP",
};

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

function MiniMapa({ levels, desafiosCompletos, progressoMapa, mapImage, mapTitle }) {
    const challenges = levels.flatMap(l => l.challenges) ?? [];
    const proximo = challenges.find(c => c.state === "available");

    return (
        <Panel>
            <div className="flex items-center justify-between gap-2">
                <PanelTitle icon={<span className="text-[11px]">🗺️</span>}>Mapa</PanelTitle>
                <span className="truncate text-[10px] text-gray-500">{mapTitle}</span>
            </div>

            <div className="relative mt-2.5 aspect-[3/2] w-full overflow-hidden rounded-xl bg-black/40">
                <img
                    src={mapImage}
                    alt="mini mapa"
                    className="absolute inset-0 h-full w-full object-cover opacity-80"
                />

                {challenges.map((ch) => {
                    const buttonImage = BUTTON_IMAGES[ch.posicao] || Button1;
                    const isLocked = ch.state === "locked";
                    const isAvailable = ch.state === "available";

                    return (
                        <div
                            key={ch.id}
                            className="absolute"
                            style={{ left: `${ch.x}%`, top: `${ch.y}%`, transform: "translate(-50%, -50%)" }}
                            title={ch.name}
                        >
                            <div
                                className="relative flex items-center justify-center overflow-hidden rounded-full"
                                style={{
                                    width: 18,
                                    height: 18,
                                    border: `1.5px solid ${isAvailable ? "#9db4c8" : isLocked ? "rgba(255,255,255,0.12)" : GOLD}`,
                                    boxShadow: isAvailable ? "0 0 8px rgba(157,180,200,0.6)" : "none",
                                    background: "#050d09",
                                }}
                            >
                                <img
                                    src={buttonImage}
                                    alt={ch.name}
                                    className="h-[85%] w-[85%] rounded-full object-cover"
                                    style={{ filter: isLocked ? "grayscale(100%) opacity(0.45)" : "none" }}
                                />
                                {isLocked && (
                                    <Lock size={8} color="#9aa0a6" className="absolute" />
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px] text-gray-500">
                <span className="shrink-0">{desafiosCompletos}/{progressoMapa} desafios</span>
                <span className="truncate">{proximo ? `A seguir: ${proximo.name}` : "Fim do mapa"}</span>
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
            {[72, 88, 196].map((height) => (
                <div
                    key={height}
                    className="animate-pulse rounded-2xl"
                    style={{ height, background: "rgba(6, 16, 12, 0.6)", border: `1px solid ${GOLD_SOFT}` }}
                />
            ))}
        </div>
    );
}

export default function RightSideBar({ time, attempts, wrong = 0, mapaId = 1, hints }) {
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState(null);
    const [desafiosCompletos, setDesafiosCompletos] = useState(0);
    const [progressoMapa, setProgressoMapa] = useState(0);
    const [levels, setLevels] = useState([]);
    const [aberto, setAberto] = useState(false);

    const objetivo = OBJETIVO;

    const isMap2 = mapaId === 2;
    const isMap3 = mapaId === 3;
    const mapTitle = isMap2 ? "Vila da Lógica" : isMap3 ? "Castelo do Caos" : "Floresta dos Algoritmos";
    const mapImage = isMap2 ? mapImg2 : isMap3 ? mapImg3 : mapImg;
    const routePrefix = isMap2 ? "vila" : isMap3 ? "castelo" : "floresta";
    const challengePositions = isMap2 ? CHALLENGE_POSITIONS_MAP_2 : isMap3 ? CHALLENGE_POSITIONS_MAP_3 : CHALLENGE_POSITIONS_MAP_1;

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

    async function fetchLevelsData(mapaId, token) {
        const [niveisDB, progressoTotal] = await Promise.all([
            getLevelsByMap(mapaId),
            getProgresso(token),
        ]);

        const progressoMapaData = progressoTotal.find(p => p.mapa === mapaId) || {};
        const desafiosCompletosData = progressoMapaData.desafios_completos || 0;

        let posicaoGlobal = 0;

        const levelsData = niveisDB.map((nivel) => ({
            id: nivel.id,
            name: nivel.nome,
            challenges: nivel.desafios.map((desafio) => {
                const minhaPosicao = posicaoGlobal++;
                const pos = challengePositions[minhaPosicao + 1] ?? { x: 50, y: 50 };

                let state;
                if (minhaPosicao < desafiosCompletosData) state = "completed";
                else if (minhaPosicao === desafiosCompletosData) state = "available";
                else state = "locked";

                return {
                    id: desafio.id,
                    posicao: minhaPosicao + 1,
                    name: desafio.nome,
                    description: desafio.descricao,
                    xpReward: desafio.xp,
                    route: `/${routePrefix}/nivel-${nivel.id}/desafio-${desafio.id}`,
                    x: pos.x,
                    y: pos.y,
                    state,
                };
            }),
        }));

        return {
            levels: levelsData,
            desafiosCompletos: desafiosCompletosData,
            totalDesafios: niveisDB.reduce((acc, n) => acc + n.desafios.length, 0),
        };
    }

    useEffect(() => {
        async function loadData() {
            try {
                const token = localStorage.getItem("cq_token");
                const storedUser = localStorage.getItem("cq_user");

                if (!storedUser || !token) {
                    setErro("Utilizador não autenticado");
                    setLoading(false);
                    return;
                }

                const levelsResult = await fetchLevelsData(mapaId, token);

                setLevels(levelsResult.levels);
                setDesafiosCompletos(levelsResult.desafiosCompletos);
                setProgressoMapa(levelsResult.totalDesafios);
            } catch (err) {
                console.error("Erro ao carregar dados do sidebar:", err);
                setErro(err.message || "Erro ao carregar dados");
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [mapaId]);

    return (
        <>
            <button
                type="button"
                aria-expanded={aberto}
                aria-controls="painel-desafio"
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
            id="painel-desafio"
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
                        <MiniMapa
                            levels={levels}
                            desafiosCompletos={desafiosCompletos}
                            progressoMapa={progressoMapa}
                            mapImage={mapImage}
                            mapTitle={mapTitle}
                        />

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
