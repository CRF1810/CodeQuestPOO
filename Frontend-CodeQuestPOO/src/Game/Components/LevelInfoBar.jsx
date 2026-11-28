import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Trophy, Zap } from "lucide-react";
import { obterXPAluno } from "../../Services/gameplay/xpProgressService";

const GOLD = "#c4a878";

export default function LevelInfoBar() {
    const { pathname } = useLocation();
    const [progressao, setProgressao] = useState(null);

    useEffect(() => {
        obterXPAluno()
            .then((data) => setProgressao(data?.progressao ?? data ?? null))
            .catch((err) => console.error("Erro ao carregar progressão:", err));
    }, []);

    const nivelMapa = Number(pathname.match(/nivel-(\d+)/i)?.[1]) || null;

    const xpAtual = Number(progressao?.xpAtualNivel ?? 0);
    const xpProximo = Number(progressao?.xpProximoNivel);
    const temProximo = Number.isFinite(xpProximo) && xpProximo > 0;
    const percentagem = temProximo ? Math.min((xpAtual / xpProximo) * 100, 100) : 100;
    const faltam = temProximo ? Math.max(xpProximo - xpAtual, 0) : 0;

    return (
        <div
            className="w-full flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-2.5 mb-4"
            style={{
                background: "rgba(10, 30, 50, 0.4)",
                border: "1px solid rgba(30, 90, 142, 0.3)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(122, 184, 255, 0.1)",
                backdropFilter: "blur(5px)",
            }}
        >
            {nivelMapa && (
                <span
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] shrink-0"
                    style={{
                        fontFamily: "'Cinzel', Georgia, serif",
                        color: "#f8deb0",
                        background: "linear-gradient(135deg, #3a2010, #8b5e1a)",
                        border: "1px solid rgba(212, 175, 55, 0.45)",
                        boxShadow: "0 0 10px rgba(255, 215, 0, 0.25)",
                    }}
                >
                    Nível {nivelMapa}
                </span>
            )}

            <div className="flex items-center gap-2 shrink-0">
                <Trophy size={14} style={{ color: GOLD }} />
                <span
                    className="text-[11px] font-bold leading-none"
                    style={{ fontFamily: "'Cinzel', Georgia, serif", color: GOLD }}
                >
                    Nível {progressao?.nivel ?? 1}
                </span>
                <span className="text-[10px] leading-none text-gray-400">
                    {progressao?.titulo ?? "Iniciante"}
                </span>
            </div>

            <div className="flex-1 min-w-[130px]">
                <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{
                        background: "rgba(10, 30, 50, 0.9)",
                        border: "1px solid rgba(30, 90, 142, 0.35)",
                    }}
                >
                    <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                            width: `${percentagem}%`,
                            background: "linear-gradient(90deg, #8b5e1a, #c4a878)",
                            boxShadow: "0 0 8px rgba(255, 215, 0, 0.5)",
                        }}
                    />
                </div>
            </div>

            <span className="flex items-center gap-1 text-[10px] text-gray-400 shrink-0">
                <Zap size={12} style={{ color: GOLD }} />
                <span className="text-white font-bold">{xpAtual.toLocaleString()}</span>
                {temProximo ? `/ ${xpProximo.toLocaleString()} XP` : "XP · MAX"}
                {temProximo && (
                    <span className="text-gray-600 hidden sm:inline">
                        · faltam {faltam.toLocaleString()}
                    </span>
                )}
            </span>
        </div>
    );
}
