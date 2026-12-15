import DashBoardHeader from "../../Components/Header/HeaderDashBoard";
import { useNavigate } from "react-router-dom";
import { getProgresso, getProgressoDashboard } from "../../Services/users/userStatsService";
import { getResumoErros } from "../../Services/users/errorsUsers";
import SemicircleErrorChart from "../../Components/Charts/SemicircleErrorChart";
import { getDesempenhoCodigo } from "../../Services/users/performaceService";
import { getUserTempo } from "../../Services/users/jogTemService";
import { obterXPAluno, mapearProgressaoXp } from "../../Services/gameplay/xpProgressService";
import { getMapas } from "../../Services/maps/mapasService";
import { getMissoesHoje } from "../../Services/users/missoesService";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import mago from "../../Assets/DashBoard/mago.png";
import loadingVideo from "../../Assets/Loading/loading.webm";
import "../../css/DashBoard.css";
import {
    ChartNoAxesCombined,
    Map as MapIcon,
    Lock,
    Target,
    BookOpen,
    Flame,
    Coins,
    Swords,
    ShieldCheck,
    ClipboardList,
    CheckCircle2,
    ChevronRight,
    X,
} from "lucide-react";

const DAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const ICONES_PROXIMAS = [Swords, BookOpen, ShieldCheck];

function getDayofWeek() {
    try {
        const today = new Date();
        const dayLisbon = new Intl.DateTimeFormat("pt-PT", {
            weekday: "long",
            timeZone: "Europe/Lisbon",
        }).format(today);

        const shortDay = dayLisbon.split("-")[0];
        const currentDayOfWeek = DAYS.indexOf(shortDay);

        console.log(`Dia: ${shortDay}, Índice: ${currentDayOfWeek}`);
        return currentDayOfWeek;
    } catch (erro) {
        console.error("Erro ao obter dia da semana:", erro);
        return -1;
    }
}

// ============================================================
// 🔷 AccuracyChart
// ============================================================
function AccuracyChart({ accuracy, errors }) {
    const r = 50;
    const circ = 2 * Math.PI * r;

    const aDash = circ * (accuracy / 100);
    const eDash = circ * (errors / 100);

    return (
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="relative h-20 w-20 flex-shrink-0">
                <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                    <circle cx="65" cy="65" r={r} fill="none" stroke="#1a1a1a" strokeWidth="11" />
                    <circle
                        cx="65" cy="65" r={r}
                        fill="none" stroke="#2a2a2a" strokeWidth="11"
                        strokeDasharray={`${eDash} ${circ}`}
                    />
                    <circle
                        cx="65" cy="65" r={r}
                        fill="none" stroke="#c89a0e" strokeWidth="11"
                        strokeDasharray={`${aDash} ${circ}`}
                        strokeDashoffset={-eDash}
                        style={{ filter: "drop-shadow(0 0 5px #d4a01788)" }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-white font-bold text-base leading-none">{accuracy}%</span>
                    <span className="text-gray-500 text-[10px]">acerto</span>
                </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2.5 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-600 flex-shrink-0" />
                    <span className="text-gray-400 text-xs">Acertos:</span>
                    <span className="text-white font-bold text-xs ml-auto">{accuracy}%</span>
                </div>
                <div className="flex min-w-0 items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-gray-600 flex-shrink-0" />
                    <span className="text-gray-400 text-xs">Erros:</span>
                    <span className="text-white font-bold text-xs ml-auto">{errors}%</span>
                </div>
            </div>
        </div>
    );
}

// ============================================================
// 🔷 WeeklyBars
// ============================================================
function WeeklyBars({ activity, currentDayOfWeek }) {
    const max = Math.max(...activity, 1);

    return (
        <div className="flex h-full min-h-[110px] w-full min-w-0 items-end gap-1 sm:gap-1.5">
            {activity.map((val, i) => {
                const h = (val / max) * 100;
                const active = i === currentDayOfWeek;
                const hasActivity = val > 0;

                // Dias com atividade ficam sempre coloridos. O índice do dia não
                // serve para isto porque a semana começa na segunda-feira.
                const barClass = active
                    ? "bg-gradient-to-t from-yellow-500 to-green-400 shadow-md shadow-green-500/40"
                    : hasActivity
                        ? "bg-gradient-to-t from-yellow-600/80 to-green-500/60"
                        : "bg-gray-700/40 hover:bg-gray-600/50";

                const labelClass = active
                    ? "text-green-400"
                    : hasActivity
                        ? "text-gray-400"
                        : "text-gray-600";

                return (
                    <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                        <div
                            style={{ height: `${Math.max(h, 2)}%` }}
                            className={`w-full rounded-sm ${barClass}`}
                        />
                        <span className={`w-full truncate text-center text-[8px] font-medium sm:text-[9px] ${labelClass}`}>
                            {DAYS[i]}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}


// ============================================================
// 🔷 XPBar
// ============================================================
function XPBar({ current = 0, total = 0 }) {
    const safeCurrent = current ?? 0;
    const safeTotal = total ?? 0;
    const pct = safeTotal > 0 ? Math.min((safeCurrent / safeTotal) * 100, 100) : 100;

    return (
        <div className="flex flex-col gap-1 mt-1">
            <div className="flex justify-between text-xs">
                <span className="text-gray-500">Nível</span>
                <span className="text-yellow-400 font-bold">
                    {safeCurrent.toLocaleString()} / {safeTotal > 0 ? safeTotal.toLocaleString() : "MAX"} XP
                </span>
            </div>
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                    className="h-2 rounded-full"
                    style={{
                        width: `${pct}%`,
                        background: "linear-gradient(to right, #d4a017, #84cc16)",
                        boxShadow: "0 0 8px #d4a01755",
                    }}
                />
            </div>
            <span className="text-gray-600 text-[10px] text-right">
                {safeTotal > 0
                    ? `Faltam ${(safeTotal - safeCurrent).toLocaleString()} XP para o próximo nível`
                    : "👑 Nível Máximo Atingido!"}
            </span>
        </div>
    );
}

// ============================================================
// 🔷 MainCard
// ============================================================
function StatBox({ label, value }) {
    return (
        <div className="rounded-xl border border-gray-800 bg-[#1a1a1a] px-4 py-2 text-center">
            <p className="text-lg font-bold leading-none text-white">{value}</p>
            <p className="mt-1 text-[10px] text-gray-500">{label}</p>
        </div>
    );
}

function getInicioSemana(diaSemana) {
    const hoje = new Date();
    const offset = diaSemana >= 0 ? (diaSemana + 6) % 7 : 0;
    hoje.setDate(hoje.getDate() - offset);
    return hoje.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function MainCard({ player, calculoXp, currentDayOfWeek, navigate }) {
    const progressaoXp = mapearProgressaoXp(calculoXp);

    const diasAtivos = (player.weekActivity ?? []).filter(valor => valor > 0).length;
    const pctDias = Math.round((diasAtivos / 7) * 100);
    const minutosSemana = player.minutosSemana ?? 0;
    const pctHoras = Math.min(Math.round((minutosSemana / 600) * 100), 100);
    const reseta = player.diasAteReset ?? 7;

    return (
        <div className="relative h-full min-w-0 overflow-hidden rounded-3xl border border-gray-800 bg-[#151414]">
            <div
                className="pointer-events-none absolute inset-y-0 right-0 z-0 hidden w-64 opacity-60 xl:block 2xl:w-72"
                style={{
                    WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 45%)",
                    maskImage: "linear-gradient(to right, transparent 0%, black 45%)",
                }}
            >
                <img src={mago} alt="" className="h-full w-full object-contain object-right-bottom" />
            </div>

            <div className="relative z-10 flex h-full min-w-0 flex-col gap-3 p-3 sm:p-4 md:gap-3 md:p-4 2xl:p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-0 break-words text-lg font-black uppercase tracking-tight text-white sm:text-xl md:text-2xl">
                        Bem-vindo, {player.name}!
                    </h2>

                    <span className="rounded-lg border border-gray-700 bg-[#1a1a1a] px-2.5 py-1 text-[10px] font-semibold text-gray-300">
                        {progressaoXp.titulo ?? "Aprendiz"}
                    </span>
                </div>

                <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-[minmax(0,216px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,236px)_minmax(0,1fr)]">
                    <div className="flex min-w-0 flex-col gap-2">
                        <AccuracyChart accuracy={player.accuracy} errors={player.errors} />

                        <div className="rounded-2xl border border-gray-800 bg-[#1a1a1a] p-2.5">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[10px] text-gray-500">Semana reseta em</p>
                                    <p className="mt-0.5 text-lg font-bold leading-none text-white">
                                        {reseta} {reseta === 1 ? "dia" : "dias"}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-gray-500">Semana iniciada</p>
                                    <p className="mt-1 text-[11px] font-semibold text-gray-300">
                                        {getInicioSemana(currentDayOfWeek)}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-1.5 flex flex-col gap-1">
                                <div>
                                    <div className="h-1.5 overflow-hidden rounded-full bg-gray-900">
                                        <div
                                            className="h-full rounded-full transition-all duration-700"
                                            style={{ width: `${pctDias}%`, background: "#d4a017" }}
                                        />
                                    </div>
                                    <p className="mt-0.5 text-[9px] text-gray-500">
                                        {diasAtivos}/7 dias ativos
                                    </p>
                                </div>
                                <div>
                                    <div className="h-1.5 overflow-hidden rounded-full bg-gray-900">
                                        <div
                                            className="h-full rounded-full transition-all duration-700"
                                            style={{ width: `${pctHoras}%`, background: "#2dd4bf" }}
                                        />
                                    </div>
                                    <p className="mt-0.5 text-[9px] text-gray-500">
                                        {player.hoursThisWeek} esta semana
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => navigate("/HistoricoSemanal")}
                                className="mt-1.5 w-full rounded-lg border border-gray-700 py-1 text-[10px] font-medium text-gray-300 transition-colors duration-200 hover:border-gray-600 hover:text-white"
                            >
                                Ver histórico semanal
                            </button>
                        </div>
                    </div>

                    <div className="flex min-h-[130px] min-w-0 flex-col gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                            Atividade da semana
                        </span>
                        <div className="flex-1">
                            <WeeklyBars activity={player.weekActivity} currentDayOfWeek={currentDayOfWeek} />
                        </div>
                    </div>
                </div>

                <XPBar current={progressaoXp.xpTotal} total={progressaoXp.xpProximoNivel ?? 0} />

                <div className="mt-auto grid grid-cols-2 gap-2 sm:gap-3">
                    <StatBox label="Desafios" value={player.desafios} />
                    <StatBox label="Dicas usadas" value={player.dicasUsadas} />
                </div>
            </div>
        </div>
    );
}

// ============================================================
// 🔷 MapsPanel — três anéis de progresso, clicáveis
// ============================================================
const ROTAS_MAPA = ["/FlorestaDosAlgoritmos", "/VilaDaLogica", "/CasteloDoCaos"];

function MapRing({ mapa, onOpen }) {
    const pct = mapa.total > 0 ? Math.min((mapa.desafios / mapa.total) * 100, 100) : 0;
    const raio = 34;
    const circunferencia = 2 * Math.PI * raio;

    const cor = mapa.locked ? "#3f3f46" : mapa.done ? "#22c55e" : "#d4a017";
    const estado = mapa.locked ? "Bloqueado" : mapa.done ? "Completo" : "Em curso";
    const estadoClasse = mapa.locked
        ? "border-gray-700 text-gray-600"
        : mapa.done
            ? "border-green-500/25 bg-green-500/10 text-green-400"
            : "border-yellow-500/25 bg-yellow-500/10 text-yellow-400";

    return (
        <button
            type="button"
            onClick={onOpen}
            title={mapa.locked ? `${mapa.nome} — bloqueado` : `Abrir ${mapa.nome}`}
            aria-label={mapa.locked ? `${mapa.nome} (bloqueado)` : `Abrir ${mapa.nome}`}
            className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.05] bg-white/[0.02] px-1 py-3 transition-colors duration-200 hover:border-white/[0.12] hover:bg-white/[0.04] focus:outline-none focus-visible:ring-1 focus-visible:ring-yellow-500/60 sm:px-2 sm:py-4"
        >
            <div className="relative aspect-square w-full max-w-[clamp(56px,10.5vh,116px)]">
                <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
                    <circle cx="40" cy="40" r={raio} fill="none" stroke="#1f1f1f" strokeWidth="6" />
                    <circle
                        cx="40"
                        cy="40"
                        r={raio}
                        fill="none"
                        stroke={cor}
                        strokeWidth="6"
                        strokeLinecap={pct > 0 ? "round" : "butt"}
                        strokeDasharray={`${circunferencia * (pct / 100)} ${circunferencia}`}
                    />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {mapa.locked ? (
                        <Lock size={16} className="text-neutral-500" />
                    ) : (
                        <>
                            <span className="text-xs font-black leading-none text-white sm:text-base">
                                {Math.round(pct)}%
                            </span>
                            <span className="mt-0.5 text-[8px] text-neutral-500 sm:mt-1 sm:text-[9px]">
                                {mapa.desafios}/{mapa.total}
                            </span>
                        </>
                    )}
                </div>
            </div>

            <span className="line-clamp-2 px-1 text-center text-[10px] font-semibold leading-tight text-neutral-300">
                {mapa.nome}
            </span>

            <span className={`max-w-full truncate rounded-full border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider sm:px-2 sm:text-[9px] ${estadoClasse}`}>
                {estado}
            </span>
        </button>
    );
}

function MapsPanel({ maps }) {
    const navigate = useNavigate();
    const abrirMapa = (mapa, indice) => {
        if (mapa.locked) {
            navigate("/Maps");
            return;
        }

        const destino = ROTAS_MAPA[(mapa.id ?? indice + 1) - 1] ?? "/Maps";
        navigate(destino);
    };

    const comProgresso = maps.filter(mapa => (mapa.total ?? 0) > 0);
    const desafiosFeitos = comProgresso.reduce((soma, mapa) => soma + (mapa.desafios ?? 0), 0);
    const desafiosTotais = comProgresso.reduce((soma, mapa) => soma + (mapa.total ?? 0), 0);
    const pctGlobal = desafiosTotais > 0
        ? Math.round((desafiosFeitos / desafiosTotais) * 100)
        : 0;

    const mapaAtual = maps.find(mapa => !mapa.locked && !mapa.done)
        ?? maps.find(mapa => !mapa.locked)
        ?? maps[0];

    const continuar = () => {
        if (!mapaAtual || mapaAtual.locked) {
            navigate("/Maps");
            return;
        }

        navigate(ROTAS_MAPA[(mapaAtual.id ?? 1) - 1] ?? "/Maps");
    };

    return (
        <div className="bg-[#151414] rounded-4xl border border-gray-800 p-3 sm:p-4 flex min-w-0 flex-col gap-4 flex-1">
            <div className="flex min-w-0 items-center justify-between gap-2">
                <h3 className="flex min-w-0 items-center gap-1 text-sm font-semibold text-white">
                    <MapIcon size={18} />
                    Mapas de Aprendizado
                </h3>
                <button
                    onClick={() => navigate("/Maps")}
                    className="text-[10px] font-semibold text-gray-500 transition-colors duration-200 hover:text-white"
                >
                    Ver todos
                </button>
            </div>

            {maps.length === 0 ? (
                <p className="flex flex-1 items-center justify-center py-10 text-[11px] text-gray-600">
                    A carregar mapas…
                </p>
            ) : (
                <>
                    <div className="flex min-w-0 flex-1 items-stretch gap-1.5 sm:gap-2.5">
                        {maps.slice(0, 3).map((mapa, indice) => (
                            <MapRing
                                key={mapa.id ?? indice}
                                mapa={mapa}
                                onOpen={() => abrirMapa(mapa, indice)}
                            />
                        ))}
                    </div>

                    <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-3">
                        <div className="flex items-center justify-between text-[10px]">
                            <span className="font-semibold uppercase tracking-wider text-gray-500">
                                Progresso total
                            </span>
                            <span className="font-bold text-gray-300">
                                {desafiosFeitos}/{desafiosTotais} desafios · {pctGlobal}%
                            </span>
                        </div>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-900">
                            <div
                                className="h-full rounded-full"
                                style={{
                                    width: `${pctGlobal}%`,
                                    background: "linear-gradient(to right, #d4a017, #84cc16)",
                                }}
                            />
                        </div>

                        <button
                            onClick={continuar}
                            className="mt-3 w-full rounded-xl border border-yellow-500/20 bg-yellow-500/10 py-2 text-[11px] font-bold text-yellow-400 transition-colors duration-200 hover:bg-yellow-500/20"
                        >
                            Continuar a aventura
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

// ============================================================
// 🔷 ErrorTypesPanel — três categorias, gráfico de semicírculo
// ============================================================
function ErrorTypesPanel({ resumo }) {
    const navigate = useNavigate();

    const total = resumo?.total ?? 0;

    return (
        <div className="bg-[#151414] rounded-4xl border border-gray-800 p-3 sm:p-4 flex min-w-0 flex-col gap-3 flex-1">
            <div className="flex min-w-0 items-center justify-between gap-2">
                <h3 className="flex min-w-0 items-center gap-1 text-sm font-semibold text-white">
                    <ChartNoAxesCombined size={18} />
                    Tipos de Erros
                    {total > 0 && (
                        <span className="ml-1.5 text-[10px] font-normal text-gray-500">({total})</span>
                    )}
                </h3>
                <button
                    onClick={() => navigate("/Erros")}
                    className="h-7 shrink-0 whitespace-nowrap rounded-lg border border-gray-700 px-2.5 text-[10px] text-gray-500 transition-colors duration-200 hover:text-white"
                >
                    Ver mais
                </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col justify-center">
                <SemicircleErrorChart
                    categorias={resumo?.categorias ?? []}
                    total={total}
                    semClassificacao={resumo?.sem_classificacao ?? 0}
                    larguraMaxima="clamp(210px, 26vh, 320px)"
                />
            </div>
        </div>
    );
}

function DailyMissionsPanel({
    mission,
    missoes = [],
    concluidas = 0,
    totalMissoes = 0,
    todasConcluidas = false,
    onOpen,
}) {
    const pct = mission?.total > 0 ? Math.min((mission.current / mission.total) * 100, 100) : 0;
    const done = Boolean(mission?.concluida) || (mission?.total > 0 && mission.current >= mission.total);
    const total = totalMissoes || missoes.length || 0;
    const proximas = mission?.proximas ?? [];

    return (
        <section className="h-full min-w-0 rounded-4xl border border-gray-800 bg-[#151414] p-3 sm:p-4 flex flex-col gap-2.5 xl:col-start-2">
            <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Target size={15} className="text-yellow-500" />
                    Missão Diária
                </h3>
                <span className="rounded-lg border border-gray-800 px-2 py-0.5 text-[11px] text-gray-400">
                    {total > 0 ? `${concluidas}/${total}` : `${mission?.current ?? 0}/${mission?.total ?? 0}`}
                </span>
            </div>

            {todasConcluidas ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 text-center">
                    <CheckCircle2 size={28} className="text-emerald-400" />
                    <p className="text-sm font-semibold text-emerald-300">Missões de hoje concluídas</p>
                    <p className="text-[11px] leading-relaxed text-gray-400">
                        Já concluíste as {total} missões diárias. Volta amanhã para novas missões.
                    </p>
                    <button
                        type="button"
                        onClick={onOpen}
                        className="mt-1 w-full rounded-xl bg-emerald-500/10 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
                    >
                        Ver missões concluídas
                    </button>
                </div>
            ) : mission ? (
                <div className="flex flex-col gap-2.5 rounded-2xl border border-gray-800 bg-[#1a1a1a] p-3">
                    <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-yellow-500/30 bg-yellow-500/10 text-[10px] font-bold text-yellow-400">
                            {mission.id ?? 1}
                        </span>
                        <span className="text-xs leading-relaxed text-gray-300">{mission.text}</span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-[10px]">
                            <span className="text-gray-500">Progresso</span>
                            <span className="font-semibold text-yellow-400">{mission.current} / {mission.total}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-gray-900">
                            <div
                                className="h-full rounded-full"
                                style={{ width: `${pct}%`, background: done ? "#34d399" : "#3b82f6" }}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-gray-800 pt-2">
                        <span className="text-[10px] text-gray-500">Recompensa</span>
                        <span className="flex items-center gap-1 text-xs font-bold text-yellow-400">
                            <Coins size={13} />
                            {mission.reward}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate("/Maps")}
                        disabled={done}
                        className="w-full rounded-xl bg-cyan-500/10 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {done ? "Já concluída" : "Começar missão"}
                    </button>
                </div>
            ) : null}

            {!todasConcluidas && mission?.streak?.active && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-yellow-500/20 bg-yellow-500/[0.06] p-2.5">
                    <Flame size={17} className="mt-0.5 shrink-0 text-orange-400" />
                    <div className="flex flex-col gap-1">
                        <p className="text-xs font-semibold text-yellow-400">Streak Ativo!</p>
                        <p className="text-[11px] leading-relaxed text-gray-500">
                            Continua por mais <span className="font-bold text-gray-200">{mission.streak.daysLeft} dias</span>
                            {" "}para desbloquear "{mission.streak.goal}".
                        </p>
                    </div>
                </div>
            )}

            {!todasConcluidas && (
                <div className="flex flex-1 flex-col gap-2 rounded-2xl border border-gray-800 bg-[#1a1a1a] p-3">
                    <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
                        <ClipboardList size={13} />
                        Próximas missões
                    </p>
                    {proximas.slice(0, 3).map((item, index) => {
                        const Icone = ICONES_PROXIMAS[index % ICONES_PROXIMAS.length];

                        return (
                            <div key={index} className="flex items-center gap-2 opacity-60">
                                <span className="text-gray-500"><Icone size={14} /></span>
                                <span className="flex-1 text-[11px] text-gray-500">{item.text}</span>
                                <span className="text-[10px] font-bold text-gray-600">{item.xp}</span>
                            </div>
                        );
                    })}
                </div>
            )}

            {!todasConcluidas && (
                <button
                    type="button"
                    onClick={onOpen}
                    className="flex w-full items-center justify-center gap-1 rounded-xl border border-gray-800 py-1.5 text-[11px] font-semibold text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
                >
                    Ver todas as missões ({total})
                    <ChevronRight size={13} />
                </button>
            )}
        </section>
    );
}

function MissoesModal({
    aberto,
    missoes = [],
    concluidas = 0,
    totalMissoes = 0,
    todasConcluidas = false,
    selecionada,
    onSelecionar,
    onFechar,
    onIrParaMapas,
}) {
    const fecharRef = useRef(null);

    useEffect(() => {
        if (!aberto) return undefined;

        const overflowAnterior = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const timer = window.setTimeout(() => fecharRef.current?.focus(), 0);

        function aoTeclar(evento) {
            if (evento.key === "Escape") {
                evento.preventDefault();
                onFechar();
            }
        }

        window.addEventListener("keydown", aoTeclar);

        return () => {
            window.clearTimeout(timer);
            window.removeEventListener("keydown", aoTeclar);
            document.body.style.overflow = overflowAnterior;
        };
    }, [aberto, onFechar]);

    if (!aberto) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
            onMouseDown={(evento) => {
                if (evento.target === evento.currentTarget) onFechar();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-label="Missões diárias"
                className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-gray-800 bg-[#151414] text-white shadow-2xl"
            >
                <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-3.5">
                    <div>
                        <h2 className="flex items-center gap-2 text-base font-semibold">
                            <Target size={17} className="text-yellow-500" />
                            Missões diárias
                        </h2>
                        <p className="mt-0.5 text-[11px] text-gray-500">
                            {concluidas} de {totalMissoes} concluídas hoje
                        </p>
                    </div>
                    <button
                        ref={fecharRef}
                        type="button"
                        onClick={onFechar}
                        aria-label="Fechar missões diárias"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-700 text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
                    >
                        <X size={17} />
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                    {selecionada ? (
                        <div className="flex flex-col items-center gap-3 rounded-2xl border border-gray-800 bg-[#1a1a1a] p-5 text-center">
                            {selecionada.concluida ? (
                                <CheckCircle2 size={38} className="text-emerald-400" />
                            ) : (
                                <Target size={34} className="text-yellow-500" />
                            )}
                            <h3 className="text-base font-semibold text-white">
                                {selecionada.concluida ? "Missão já concluída" : "Missão em progresso"}
                            </h3>
                            <p className="text-xs leading-relaxed text-gray-300">{selecionada.text}</p>
                            <div className="w-full">
                                <div className="mb-1.5 flex justify-between text-[10px]">
                                    <span className="text-gray-500">Progresso</span>
                                    <span className="font-semibold text-yellow-400">{selecionada.current} / {selecionada.total}</span>
                                </div>
                                <div className="h-1.5 overflow-hidden rounded-full bg-gray-900">
                                    <div
                                        className="h-full rounded-full"
                                        style={{
                                            width: `${Math.min(100, (selecionada.current / Math.max(1, selecionada.total)) * 100)}%`,
                                            background: selecionada.concluida ? "#34d399" : "#3b82f6",
                                        }}
                                    />
                                </div>
                            </div>
                            <p className="text-[11px] text-gray-500">
                                Recompensa <span className="font-bold text-yellow-400">{selecionada.reward}</span>
                            </p>
                            {selecionada.concluida ? (
                                <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-[11px] leading-relaxed text-emerald-200">
                                    Esta missão já foi concluída hoje. Volta amanhã para uma nova missão.
                                </p>
                            ) : (
                                <button
                                    type="button"
                                    onClick={onIrParaMapas}
                                    className="w-full rounded-xl bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/20"
                                >
                                    Começar missão
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => onSelecionar(null)}
                                className="w-full rounded-xl border border-gray-800 py-2 text-xs font-semibold text-gray-300 transition-colors hover:bg-white/5"
                            >
                                Voltar às missões
                            </button>
                        </div>
                    ) : (
                        <>
                            {todasConcluidas && (
                                <div className="mb-3 flex flex-col items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 text-center">
                                    <CheckCircle2 size={30} className="text-emerald-400" />
                                    <p className="text-sm font-semibold text-emerald-300">
                                        Todas as missões de hoje já foram concluídas
                                    </p>
                                    <p className="text-[11px] text-gray-400">Volta amanhã para novas missões diárias.</p>
                                </div>
                            )}

                            <ul className="flex flex-col gap-2">
                                {missoes.map((item) => {
                                    const pct = item.total > 0 ? Math.min(100, (item.current / item.total) * 100) : 0;

                                    return (
                                        <li key={item.id}>
                                            <button
                                                type="button"
                                                onClick={() => onSelecionar(item)}
                                                className="flex w-full items-center gap-3 rounded-xl border border-gray-800 bg-[#1a1a1a] px-3 py-2.5 text-left transition-colors hover:border-gray-700 hover:bg-white/[0.03]"
                                            >
                                                {item.concluida ? (
                                                    <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
                                                ) : (
                                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-yellow-500/30 bg-yellow-500/10 text-[10px] font-bold text-yellow-400">
                                                        {item.id}
                                                    </span>
                                                )}
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-xs font-medium text-gray-200">{item.text}</span>
                                                    <span className="mt-1.5 flex items-center gap-2">
                                                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-900">
                                                            <span
                                                                className="block h-full rounded-full"
                                                                style={{
                                                                    width: `${pct}%`,
                                                                    background: item.concluida ? "#34d399" : "#3b82f6",
                                                                }}
                                                            />
                                                        </span>
                                                        <span className="text-[10px] text-gray-500">{item.current}/{item.total}</span>
                                                    </span>
                                                </span>
                                                <span className={`shrink-0 text-[10px] font-semibold ${item.concluida ? "text-emerald-400" : "text-yellow-400"}`}>
                                                    {item.concluida ? "Já concluída" : item.reward}
                                                </span>
                                                <ChevronRight size={14} className="shrink-0 text-gray-600" />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </>
                    )}
                </div>
            </section>
        </div>,
        document.body
    );
}

// ============================================================
// 🔷 Helpers
// ============================================================
function formatTempo(minutos = 0) {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return `${h} H ${m} M`;
}

function mapProgressToPlayer(userData, data, tempo) {
    const progressao = data.progressao || {};

    return {
        name: userData.nome,
        heroi: mago,
        memberSince: userData.data_registo,

        weekActivity: tempo?.weekActivity || [0, 0, 0, 0, 0, 0, 0],
        hoursThisWeek: tempo?.hoursThisWeek || "0 H 0 M",
        minutosSemana: tempo?.minutosSemana || 0,
        maxPerDay: tempo?.maxPerDay || "0 H 0 M",
        diasAteReset: tempo?.diasAteReset || 7,
        ultimaAtualizado: tempo?.ultimaAtualizado || null,

        diasSeguidos: data.streak_dias ?? 0,
        dicasUsadas: data.dicas_usadas ?? 0,
        desafios: data.desafios_completos ?? 0,
        accuracy: data.acertos ?? 0,
        errors: data.errors ?? 0,

        totalXP: progressao.xpTotal ?? data.xp_total ?? 0,
        nextLevelXP: progressao.xpProximoNivel ?? null,
        level: progressao.nivel ?? 1,
        rank: progressao.titulo ?? "Aprendiz",
    };
}

function mapTempoToUI(apiTempo) {
    const tempo = apiTempo?.getTempo;

    if (!tempo) {
        return {
            hoursThisWeek: "0 H 0 M",
            minutosSemana: 0,
            maxPerDay: "0 H 0 M",
            tempoTotal: "0 H 0 M",
            weekActivity: [0, 0, 0, 0, 0, 0, 0],
            ultimaAtualizado: null,
            diasAteReset: 7,
        };
    }

    const minutosSemana = Number(
        tempo.tempo_semana_minutos ?? tempo.horas_semana ?? 0
    );

    return {
        hoursThisWeek: formatTempo(minutosSemana),
        minutosSemana,
        maxPerDay: formatTempo(tempo.max_tempo_dia || 0),
        tempoTotal: formatTempo(tempo.tempo_total || 0),
        weekActivity: tempo.atividade_semana || [0, 0, 0, 0, 0, 0, 0],
        ultimaAtualizado: tempo.ultimoAtualizado || null,
        diasAteReset: tempo.diasAteReset || 7,
    };
}

// ============================================================
// 🔷 DashBoard (componente principal)
// ============================================================
export function DashBoard() {
    const [user, setUser] = useState(null);
    const [progresso, setProgresso] = useState(null);
    const [loading, setLoading] = useState(true);
    const [mapasProgresso, setMapasProgresso] = useState([]);
    const [progressaoXp, setProgressaoXp] = useState(null);
    const [resumoErros, setResumoErros] = useState(null);
    const [desempenho, setDesempenho] = useState(null);
    const [missoesHoje, setMissoesHoje] = useState(null);
    const [missoesAbertas, setMissoesAbertas] = useState(false);
    const [missaoSelecionada, setMissaoSelecionada] = useState(null);

    const navigate = useNavigate();
    const token = localStorage.getItem("cq_token");

    const abrirMissoes = useCallback(() => {
        setMissaoSelecionada(null);
        setMissoesAbertas(true);
    }, []);

    const fecharMissoes = useCallback(() => {
        setMissoesAbertas(false);
        setMissaoSelecionada(null);
    }, []);

    const irParaMapas = useCallback(() => {
        setMissoesAbertas(false);
        setMissaoSelecionada(null);
        navigate("/Maps");
    }, [navigate]);

    useEffect(() => {
        try {
            if (!token) {
                navigate("/login");
            }
        } catch (err) {
            console.error("Erro ao verificar autenticação", err.response || err);
        }
    }, [navigate, token]);

    useEffect(() => {
        async function fetchProgressao() {
            try {
                const resultado = await obterXPAluno();
                if (resultado) {
                    console.log("[Dashboard] Progressão carregada:", resultado);
                    setProgressaoXp(resultado);
                }
            } catch (err) {
                console.error("Erro ao carregar progressão", err);
            }
        }
        fetchProgressao();
    }, []);

    useEffect(() => {
        const storedUser = localStorage.getItem("cq_user");

        if (!storedUser) {
            queueMicrotask(() => setLoading(false));
            queueMicrotask(() => {
                setLoading(false);
                console.error("[Dashboard] Sem utilizador no localStorage");
            });
            return;
        }

        const userData = JSON.parse(storedUser);
        console.log("[Dashboard] User data:", userData);
        queueMicrotask(() => setUser(userData));

        const token = localStorage.getItem("cq_token");

        Promise.all([
            getProgressoDashboard(token),
            getUserTempo(),
            getMissoesHoje().catch(() => null),
        ])
            .then(([dashboardData, tempoData, missoesData]) => {
                const tempoUI = mapTempoToUI(tempoData);
                console.log("Tempo vindo da Api", tempoUI);
                const player = mapProgressToPlayer(userData, dashboardData, tempoUI);
                setProgresso(player);

                if (missoesData?.missao) {
                    setMissoesHoje(missoesData);
                }
            })
            .catch(err => {
                const errorMsg = err.response?.data?.error || err.message || "Erro desconhecido";
                console.error("[Dashboard] Erro ao carregar progresso:", errorMsg);
                setProgresso({ name: userData.nome });
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const token = localStorage.getItem("cq_token");
        try {
            getMapas()
                .then(mapas => getProgresso(token).then(progresso => ({ mapas, progresso })))
                .then(({ mapas, progresso }) => {

                    const combinados = mapas.map((m) => {
                        const prog = progresso.find(p => p.mapa === m.id) || {};
                        return {
                            ...m,
                            desafios: prog.desafios_completos || 0,
                            total: prog.total_desafios || 0,
                            locked: !prog.desbloqueado,
                            done: prog.porcentagem === 100,
                            color: "#22c55e",
                            bgColor: "#333",
                            boss: "Boss",
                        };
                    });
                    console.log("Mapas e progresso:", combinados);
                    setMapasProgresso(combinados);
                });
        } catch (err) {
            console.error("Erro ao carregar mapas e progresso", err.response || err);
        }
    }, []);

    useEffect(() => {
        let ativo = true;

        const fetchErros = async () => {
            try {
                const data = await getResumoErros();
                if (!ativo) return;
                setResumoErros(data ?? null);
            } catch (err) {
                console.error("Erro ao carregar erros", err.response || err);
                if (ativo) setResumoErros(null);
            }
        };

        fetchErros();

        return () => { ativo = false; };
    }, []);

    useEffect(() => {
        async function fetchDesempenho() {
            try {
                const data = await getDesempenhoCodigo();
                setDesempenho(data?.resumo ?? null);
            } catch (err) {
                console.error("Erro ao carregar desempenho:", err);
            }
        }
        fetchDesempenho();
    }, []);

    useEffect(() => {
        if (!missoesHoje?.todasConcluidas) return;

        const hoje = new Date().toISOString().slice(0, 10);
        const chave = `cq_missoes_diarias_concluidas_${hoje}`;

        try {
            if (localStorage.getItem(chave)) return;
            localStorage.setItem(chave, "1");
        } catch (err) {
            console.error("Erro ao guardar estado das missões diárias", err);
        }

        setMissaoSelecionada(null);
        setMissoesAbertas(true);
    }, [missoesHoje]);

    if (loading) {
        return (
            <div className="relative min-h-screen bg-[#000000]">
                <DashBoardHeader user={user} layout="sidebar" />
                <div className="ml-20 flex min-h-screen flex-col items-center justify-center overflow-hidden select-none md:ml-64">
                  <div className="z-10 flex flex-col items-center gap-6">
                    <div className="relative w-40 h-40 flex items-center justify-center p-2 bg-[#080808]/50 rounded-xl">
                        <video
                            src={loadingVideo}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <div className="flex flex-col items-center gap-3 mt-2">
                        <p className="text-white text-sm font-semibold tracking-[0.3em] uppercase animate-pulse">
                            Carregando
                        </p>
                        <div className="flex gap-1.5 justify-center">
                            {[0, 0.2, 0.4].map((delay, i) => (
                                <div
                                    key={i}
                                    className="w-1 h-1 rounded-full bg-amber-500/80"
                                    style={{
                                        animation: `dot-pulse 1.4s ease-in-out infinite`,
                                        animationDelay: `${delay}s`,
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                  </div>
                </div>
            </div>
        );
    }

    const currentDayOfWeek = getDayofWeek();

    const totalRespostas =
        (desempenho?.total_certas ?? 0) +
        (desempenho?.total_erradas ?? 0);

    const accuracyPct = totalRespostas > 0
        ? Math.round((desempenho.total_certas / totalRespostas) * 100)
        : 0;

    const errorsPct = totalRespostas > 0
        ? Math.round((desempenho.total_erradas / totalRespostas) * 100)
        : 0;
        
    return (
        <div className="relative min-h-screen w-full max-w-full overflow-x-hidden bg-black">
            <DashBoardHeader user={user} layout="sidebar" />

            <main className="ml-20 flex min-h-[100dvh] min-w-0 flex-col px-3 py-4 sm:px-4 md:ml-64 md:px-6 md:py-5">

                <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 md:gap-4 xl:mx-auto xl:mt-auto xl:w-full xl:max-w-[1800px] xl:max-h-[540px] xl:grow-[1] xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
                    {progresso && progressaoXp && (
                        <MainCard
                            player={{
                                ...progresso,
                                accuracy: accuracyPct,
                                errors: errorsPct,
                            }}
                            calculoXp={progressaoXp}
                            currentDayOfWeek={currentDayOfWeek}
                            navigate={navigate}
                        />
                    )}
                    {missoesHoje?.missao && (
                        <DailyMissionsPanel
                            mission={{
                                ...missoesHoje.missao,
                                streak: missoesHoje.streak,
                                proximas: missoesHoje.proximas ?? [],
                            }}
                            missoes={missoesHoje.missoes ?? []}
                            concluidas={missoesHoje.concluidas ?? 0}
                            totalMissoes={missoesHoje.totalMissoes ?? (missoesHoje.missoes?.length ?? 0)}
                            todasConcluidas={Boolean(missoesHoje.todasConcluidas)}
                            onOpen={abrirMissoes}
                        />
                    )}
                </div>

                <div className="mt-3 grid min-w-0 grid-cols-1 gap-3 md:mt-4 md:gap-4 xl:mx-auto xl:mb-auto xl:w-full xl:max-w-[1800px] xl:max-h-[440px] xl:grow-[2] xl:grid-cols-2">
                    <MapsPanel maps={mapasProgresso} />
                    <ErrorTypesPanel resumo={resumoErros} />
                </div>
            </main>

            <MissoesModal
                aberto={missoesAbertas}
                missoes={missoesHoje?.missoes ?? []}
                concluidas={missoesHoje?.concluidas ?? 0}
                totalMissoes={missoesHoje?.totalMissoes ?? 0}
                todasConcluidas={Boolean(missoesHoje?.todasConcluidas)}
                selecionada={missaoSelecionada}
                onSelecionar={setMissaoSelecionada}
                onFechar={fecharMissoes}
                onIrParaMapas={irParaMapas}
            />
        </div>
    );
}
