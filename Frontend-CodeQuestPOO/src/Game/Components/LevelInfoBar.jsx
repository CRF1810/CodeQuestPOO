import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Trophy } from "lucide-react";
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

    const xpAtual = Number(progressao?.xpTotal ?? 0);
    const xpProximoBruto = progressao?.xpProximoNivel;
    const temProximo =
        progressao?.nivelMaximo !== true &&
        xpProximoBruto !== null &&
        xpProximoBruto !== undefined &&
        Number(xpProximoBruto) > 0;
    const xpProximo = Number(xpProximoBruto ?? 0);
    const percentagem = temProximo
        ? Math.min(100, Math.max(0, Number(progressao?.progresso ?? 0)))
        : 100;

    return (
        <div
            className="w-full flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-3.5 py-2.5"
            style={{
                background: "rgba(6, 16, 12, 0.72)",
                border: "1px solid rgba(212, 175, 55, 0.22)",
                backdropFilter: "blur(8px)",
            }}
        >
            {nivelMapa && (
                <span
                    className="shrink-0 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em]"
                    style={{
                        fontFamily: "'Cinzel', Georgia, serif",
                        color: "#f8deb0",
                        background: "rgba(212, 175, 55, 0.12)",
                        border: "1px solid rgba(212, 175, 55, 0.3)",
                    }}
                >
                    Nível {nivelMapa}
                </span>
            )}

            <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-gray-400">
                <Trophy size={13} style={{ color: GOLD }} />
                {progressao?.titulo ?? "Iniciante"}
            </span>

            <div className="h-1.5 min-w-[110px] flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                        width: `${percentagem}%`,
                        background: `linear-gradient(90deg, #8b5e1a, ${GOLD})`,
                    }}
                />
            </div>

            <span className="shrink-0 text-[11px] tabular-nums text-gray-400">
                <strong className="text-white">{xpAtual.toLocaleString()}</strong>
                {temProximo ? ` / ${xpProximo.toLocaleString()} XP` : " XP · máximo"}
            </span>
        </div>
    );
}
