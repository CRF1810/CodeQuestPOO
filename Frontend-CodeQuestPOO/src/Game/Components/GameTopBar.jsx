import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Home, Info, Coins, Flame } from "lucide-react";
import logo from "../../Assets/logo.png";
import { getProgressoDashboard } from "../../Services/users/userStatsService";

const GOLD = "#fcd34d";

export default function GameTopBar({ streak, onOpenChallengeInfo }) {
    const navigate = useNavigate();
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
            <div className="flex items-center justify-between gap-4 px-5 py-2">
                <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    title="Início"
                    className="flex items-center shrink-0"
                >
                    <img
                        src={logo}
                        alt="CodeQuest POO"
                        className="h-14 w-auto hover:scale-105 transition-transform duration-300"
                    />
                </button>

                <nav className="flex items-center gap-1 md:gap-2">
                    <TopBarButton onClick={() => navigate(-1)} ariaLabel="Voltar">
                        <ChevronLeft size={15} />
                        <span className="hidden sm:inline">Voltar</span>
                    </TopBarButton>

                    <TopBarButton onClick={() => navigate("/dashboard")} ariaLabel="Início">
                        <Home size={14} />
                        <span className="hidden sm:inline">Início</span>
                    </TopBarButton>

                    <TopBarButton onClick={onOpenChallengeInfo} ariaLabel="Desafio">
                        <Info size={14} />
                        <span className="hidden sm:inline">Desafio</span>
                    </TopBarButton>
                </nav>

                <div className="flex items-center gap-2 shrink-0">
                    <StatPill
                        icon={<Coins size={14} strokeWidth={2.2} />}
                        label="moedas"
                        value={stats.coins ?? 0}
                        accent={GOLD}
                    />
                    <StatPill
                        icon={<Flame size={14} strokeWidth={2.2} />}
                        label="sequência"
                        value={streakValue}
                        accent="#fb923c"
                    />
                </div>
            </div>
        </header>
    );
}

function TopBarButton({ onClick, ariaLabel, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={ariaLabel}
            title={ariaLabel}
            className="flex items-center gap-1.5 px-3 py-2 rounded text-[11px] uppercase tracking-wider transition-colors duration-200 hover:text-[#fcd34d] focus:text-[#fcd34d]"
            style={{
                fontFamily: "'Cinzel', Georgia, serif",
                fontWeight: 700,
                color: "rgba(255, 255, 255, 0.88)",
                background: "transparent",
                border: 0,
                cursor: "pointer",
            }}
        >
            {children}
        </button>
    );
}

function StatPill({ icon, label, value, accent }) {
    return (
        <div
            title={label}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-200 hover:scale-105"
            style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid ${accent}44`,
                boxShadow: `0 0 10px ${accent}22`,
            }}
        >
            <span style={{ color: accent, display: "flex" }}>{icon}</span>
            <span
                className="text-[11px] font-bold"
                style={{ color: "rgba(255, 255, 255, 0.9)", fontFamily: "'Cinzel', Georgia, serif" }}
            >
                {value}
            </span>
        </div>
    );
}
