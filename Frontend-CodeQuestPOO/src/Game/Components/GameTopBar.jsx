import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Coins, Flame, MapPin } from "lucide-react";
import logo from "../../Assets/logo.png";
import { getProgressoDashboard } from "../../Services/users/userStatsService";

const GOLD = "#fcd34d";
const ORANGE = "#fb923c";

const MAPAS = {
    floresta: "Floresta dos Algoritmos",
    vila: "Vila da Lógica",
    castelo: "Castelo do Caos",
};

export default function GameTopBar({ streak }) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [stats, setStats] = useState({ coins: 0, streak: 0 });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const token = localStorage.getItem("cq_token");
                if (!token) return;

                const data = await getProgressoDashboard(token);
                setStats(data ?? { coins: 0, streak: 0 });
            } catch (err) {
                console.error("Erro ao carregar stats:", err);
                setStats({ coins: 0, streak: 0 });
            }
        };

        fetchStats();
    }, []);

    const streakValue = streak !== undefined ? streak : (stats.streak ?? 0);
    const moedasValue = Number(stats.coins) || 0;

    const chaveMapa = pathname.match(/\/(floresta|vila|castelo)\//i)?.[1]?.toLowerCase();
    const nomeMapa = chaveMapa ? MAPAS[chaveMapa] : null;
    const nivelAtual = Number(pathname.match(/nivel-(\d+)/i)?.[1]) || null;

    return (
        <header
            className="fixed top-0 left-0 right-0 z-50"
            style={{
                background: "linear-gradient(180deg, rgba(5, 12, 8, 0.96), rgba(5, 12, 8, 0.84))",
                borderBottom: "1px solid rgba(212, 175, 55, 0.42)",
                boxShadow: "0 8px 28px rgba(0, 0, 0, 0.38)",
                backdropFilter: "blur(14px)",
            }}
        >
            <div className="flex items-center justify-between gap-3 px-4 py-2 sm:px-5">
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/dashboard")}
                        title="Ir para o início"
                        aria-label="Ir para o início"
                        className="flex shrink-0 items-center transition-transform duration-300 hover:scale-105"
                    >
                        <img src={logo} alt="CodeQuest POO" className="h-14 w-auto" />
                    </button>

                    <span className="hidden h-8 w-px shrink-0 sm:block" style={{ background: "rgba(212, 175, 55, 0.22)" }} />

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        title="Voltar ao mapa"
                        aria-label="Voltar ao mapa"
                        className="flex shrink-0 items-center gap-1.5 rounded px-2 py-2 text-[11px] uppercase tracking-wider transition-colors duration-200 hover:text-[#fcd34d] focus-visible:text-[#fcd34d] focus-visible:outline-none sm:px-3"
                        style={{
                            fontFamily: "'Cinzel', Georgia, serif",
                            fontWeight: 700,
                            color: "rgba(255, 255, 255, 0.88)",
                            background: "transparent",
                            border: 0,
                            cursor: "pointer",
                        }}
                    >
                        <ChevronLeft size={15} />
                        <span className="hidden sm:inline">Mapa</span>
                    </button>
                </div>

                {(nomeMapa || nivelAtual) && (
                    <div
                        className="hidden min-w-0 items-center gap-2 rounded-full px-3 py-1.5 md:flex"
                        style={{
                            background: "rgba(255, 255, 255, 0.04)",
                            border: "1px solid rgba(212, 175, 55, 0.22)",
                        }}
                    >
                        {nomeMapa && (
                            <>
                                <MapPin size={13} style={{ color: GOLD, flexShrink: 0 }} />
                                <span
                                    className="truncate text-[11px] uppercase tracking-[0.14em]"
                                    style={{ fontFamily: "'Cinzel', Georgia, serif", color: "rgba(255,255,255,0.82)" }}
                                >
                                    {nomeMapa}
                                </span>
                            </>
                        )}
                        {nivelAtual && (
                            <span
                                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]"
                                style={{
                                    fontFamily: "'Cinzel', Georgia, serif",
                                    color: "#f8deb0",
                                    background: "rgba(212, 175, 55, 0.14)",
                                    border: "1px solid rgba(212, 175, 55, 0.3)",
                                }}
                            >
                                Nível {nivelAtual}
                            </span>
                        )}
                    </div>
                )}

                <div className="flex shrink-0 items-center gap-2">
                    <StatPill icon={<Coins size={14} strokeWidth={2.2} />} label="Moedas" value={moedasValue} accent={GOLD} />
                    <StatPill icon={<Flame size={14} strokeWidth={2.2} />} label="Sequência de dias" value={streakValue} accent={ORANGE} />
                </div>
            </div>
        </header>
    );
}

function StatPill({ icon, label, value, accent }) {
    return (
        <div
            title={label}
            aria-label={`${label}: ${value}`}
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-transform duration-200 hover:scale-105"
            style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid ${accent}44`,
                boxShadow: `0 0 10px ${accent}22`,
            }}
        >
            <span style={{ color: accent, display: "flex" }}>{icon}</span>
            <span
                className="text-[11px] font-bold tabular-nums"
                style={{ color: "rgba(255, 255, 255, 0.9)", fontFamily: "'Cinzel', Georgia, serif" }}
            >
                {value}
            </span>
        </div>
    );
}
