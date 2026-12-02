import { useState, useEffect } from "react";

import { getProgresso } from "../../Services/users/userStatsService";

import { getMapas } from "../../Services/maps/mapasService";

import DashBoardHeader from "../../Components/Header/HeaderDashBoard";


import map1 from "../../Assets/Maps/FirstMap.png";

import map2 from "../../Assets/Maps/SecondMap.png";

import map3 from "../../Assets/Maps/ThirdMap.png";

import mundoMapa from "../../Assets/Maps/MapasMundo.jpg";

import { useNavigate } from "react-router-dom";

import { Lock, Play, Swords, X } from "lucide-react";

import { getMe } from "../../Services/users/userService";

import loadingVideo from "../../Assets/Loading/loading.webm";



// Posição de cada ilha no mapa do mundo (percentagem da largura/altura da imagem).
// Floresta à esquerda, vila ao centro e castelo em cima à direita.
const ILHAS = [
    { rota: "/FlorestaDosAlgoritmos", img: map1, left: 18.5, top: 34 },
    { rota: "/VilaDaLogica", img: map2, left: 52, top: 57 },
    { rota: "/CasteloDoCaos", img: map3, left: 86, top: 24 },
];

const ROTA_FLORESTA_VILA = "M 18.5 34 C 29 45, 38 57, 52 57";
const ROTA_VILA_CASTELO = "M 52 57 C 66 57, 77 38, 86 24";




function SemMentorModal({ onClose, onEscolher }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative z-10 bg-neutral-900 border border-neutral-800 rounded-3xl p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-5 shadow-2xl">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 w-7 h-7 rounded-xl flex items-center justify-center text-neutral-600 hover:text-neutral-300 hover:bg-neutral-800 transition-all"
                >
                    <X size={14} />
                </button>

                <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 border border-yellow-500/25 flex items-center justify-center">
                    <Swords size={28} className="text-yellow-500" />
                </div>

                <div className="text-center flex flex-col gap-2">
                    <h2 className="text-white font-black text-lg tracking-tight uppercase">
                        Herói não selecionado
                    </h2>
                    <p className="text-neutral-400 text-sm leading-relaxed">
                        Precisas de escolher um herói antes de entrar em batalha. Seleciona o teu companheiro de jornada para continuar.
                    </p>
                </div>

                <button
                    onClick={onEscolher}
                    className="w-full py-3 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-200 hover:scale-105 active:scale-95"
                    style={{
                        background: "linear-gradient(135deg, #d4a017 0%, #84cc16 100%)",
                        color: "#000",
                        boxShadow: "0 0 20px -4px rgba(212,160,23,0.5)",
                    }}
                >
                    <Swords size={15} />
                    Escolher Herói
                </button>
            </div>
        </div>
    );
}



function RotaMapa({ d, destino, desbloqueada }) {

    const cor = desbloqueada ? "#f2c75c" : "rgba(120,120,120,0.55)";

    return (
        <>
            <path
                d={d}
                fill="none"
                stroke="rgba(0,0,0,0.55)"
                strokeWidth={7}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
            />
            <path
                d={d}
                fill="none"
                stroke={cor}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray="9 9"
                vectorEffect="non-scaling-stroke"
            />
            <path
                d={`M ${destino.x} ${destino.y} l 0 0`}
                fill="none"
                stroke={cor}
                strokeWidth={9}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
            />
        </>
    );
}



// Cartão retrato com a arte do mapa. Fica compacto no mapa e cresce até ao
// tamanho antigo (400x580) quando o rato passa por cima, se estiver desbloqueado.
function MapIlha({ mapaData, imgSrc, route, navigate, onBlockedClick, left, top }) {

    const locked = mapaData?.locked ?? true;

    const pct = mapaData?.porcentagem ?? 0;

    const done = mapaData?.done ?? false;

    const nome = mapaData?.nome ?? "";

    const entrar = () => {
        if (locked) return;
        if (onBlockedClick) onBlockedClick();
        else navigate(route);
    };

    return (
        <div
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 hover:z-40"
            style={{ left: `${left}%`, top: `${top}%` }}
        >
            <button
                type="button"
                onClick={entrar}
                disabled={locked}
                title={locked ? `${nome} — bloqueado` : `Jogar ${nome}`}
                aria-label={locked ? `${nome} (bloqueado)` : `Jogar ${nome}`}
                className={`group block rounded-2xl focus:outline-none ${
                    locked ? "cursor-not-allowed" : "cursor-pointer"
                }`}
            >
                <div
                    className={`relative overflow-hidden rounded-2xl border-2 bg-neutral-950 transition-all duration-500 ease-out w-[126px] sm:w-[148px] lg:w-[168px] ${
                        locked
                            ? "border-neutral-700/80 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.95)]"
                            : `border-amber-400/70 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.95)] ${
                                done ? "hover:border-emerald-300/90" : "hover:border-amber-200"
                            } lg:group-hover:w-[400px] lg:group-hover:shadow-[0_0_50px_-8px_rgba(242,199,92,0.6)]`
                    }`}
                >
                    <div className="relative aspect-[2/3] w-full overflow-hidden">
                        <img
                            src={imgSrc}
                            alt={nome}
                            draggable={false}
                            className={`h-full w-full select-none object-cover object-top transition-transform duration-700 ${
                                locked ? "opacity-45 grayscale" : "group-hover:scale-105"
                            }`}
                        />

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/40" />

                        <span
                            className={`absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                                locked
                                    ? "border-white/15 bg-black/60 text-neutral-400"
                                    : "border-amber-300/40 bg-black/55 text-amber-200"
                            }`}
                        >
                            {locked ? <Lock size={12} /> : <Play size={12} className="translate-x-[1px]" />}
                        </span>

                        {!locked && (
                            <span className="pointer-events-none absolute right-2 top-2 rounded-full border border-white/15 bg-black/55 px-2 py-[3px] text-[9px] font-black uppercase tracking-[0.18em] text-neutral-200 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
                                {done ? "Rejogar" : "Jogar"}
                            </span>
                        )}

                        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 px-2.5 pb-2.5 pt-2">
                            <span
                                className={`truncate text-[10px] font-black uppercase leading-tight tracking-[0.12em] drop-shadow sm:text-[11px] lg:text-xs ${
                                    locked ? "text-neutral-400" : "text-white"
                                }`}
                            >
                                {nome}
                            </span>

                            <div className="flex items-center gap-1.5">
                                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                                    <div
                                        className="h-1 rounded-full transition-all duration-1000"
                                        style={{
                                            width: `${pct}%`,
                                            backgroundColor: locked ? "#6b7280" : done ? "#34d399" : "#f2c75c",
                                        }}
                                    />
                                </div>
                                <span className="text-[9px] font-bold tabular-nums text-neutral-200 lg:text-[10px]">
                                    {pct.toFixed(0)}%
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </button>
        </div>
    );
}



export default function Maps() {

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    const [mapasProgresso, setMapasProgresso] = useState([]);
    const [showSemMentor, setShowSemMentor] = useState(false);

    const navigate = useNavigate();

    const semMentor = !user?.mentor_id && user?.mentor === null;

    useEffect(() => {

        const userData = async () => {

            try {

                const u = await getMe();

                if (!u) return;

                setUser(u);

            } catch (error) {

                console.error("Erro ao buscar utilizador:", error);

            }

        };

        userData();



        const carregarDados = async () => {

            try {

                const mapas = await getMapas();

                const progresso = await getProgresso();



                const mapasComProgresso = mapas.map((m) => {

                    const prog = progresso.find(p => p.mapa === m.id) || {};

                    const pct = prog.porcentagem || 0;

                    const desbloqueado = prog.desbloqueado || false;



                    return {

                        ...m,

                        desafios: prog.desafios_completos || 0,

                        total: prog.total_desafios || 0,

                        porcentagem: pct,

                        locked: !desbloqueado,

                        done: pct === 100,

                    };

                });



                setMapasProgresso(mapasComProgresso);

                setLoading(false);

            } catch (err) {

                console.error("[Maps] Erro ao carregar mapas e progresso", err);

                setLoading(false);

            }

        };



        carregarDados();

    }, []);



    if (loading) {

        return (

            <div className="relative min-h-screen bg-[#000000] flex flex-col items-center justify-center overflow-hidden select-none">

                <div className="flex flex-col items-center gap-6 z-10">

                    <div className="relative w-40 h-40 flex items-center justify-center p-2 bg-[#080808]/50 rounded-xl">

                        <video src={loadingVideo} autoPlay loop muted playsInline className="w-full h-full object-contain" />

                    </div>

                    <div className="flex flex-col items-center gap-3 mt-2">

                        <p className="text-white text-sm font-semibold tracking-[0.3em] uppercase animate-pulse">Carregando</p>

                        <div className="flex gap-1.5 justify-center">

                            {[0, 0.2, 0.4].map((delay, i) => (

                                <div key={i} className="w-1 h-1 rounded-full bg-amber-500/80"

                                    style={{ animation: `dot-pulse 1.4s ease-in-out infinite`, animationDelay: `${delay}s` }} />

                            ))}

                        </div>

                    </div>

                </div>

            </div>

        );

    }



    const mapa1 = mapasProgresso[0];

    const mapa2 = mapasProgresso[1];

    const mapa3 = mapasProgresso[2];

    const mapas = [mapa1, mapa2, mapa3];



    return (

        <div className="maps min-h-screen bg-[#08080a] flex flex-col">

            <DashBoardHeader user={user} layout="sidebar" />

            {showSemMentor && (
                <SemMentorModal
                    onClose={() => setShowSemMentor(false)}
                    onEscolher={() => navigate("/mentores")}
                />
            )}

            <div className="ml-20 flex-1 flex flex-col px-4 pb-8 pt-6 md:ml-64 md:px-6">

                <div className="mx-auto w-full max-w-[1400px]">

                    <div className="relative w-full rounded-2xl border border-amber-900/40 shadow-[0_25px_60px_-20px_rgba(0,0,0,0.9)]">

                        <img
                            src={mundoMapa}
                            alt="Mapa do mundo: floresta, vila e castelo"
                            className="block w-full select-none rounded-2xl"
                            draggable={false}
                        />

                        <svg
                            className="pointer-events-none absolute inset-0 h-full w-full"
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                        >
                            <RotaMapa
                                d={ROTA_FLORESTA_VILA}
                                destino={{ x: 52, y: 57 }}
                                desbloqueada={!mapa2?.locked}
                            />
                            <RotaMapa
                                d={ROTA_VILA_CASTELO}
                                destino={{ x: 86, y: 24 }}
                                desbloqueada={!mapa3?.locked}
                            />
                        </svg>

                        {ILHAS.map((ilha, i) => (
                            mapas[i] && (
                                <MapIlha
                                    key={ilha.rota}
                                    mapaData={mapas[i]}
                                    imgSrc={ilha.img}
                                    route={ilha.rota}
                                    left={ilha.left}
                                    top={ilha.top}
                                    navigate={navigate}
                                    onBlockedClick={semMentor ? () => setShowSemMentor(true) : null}
                                />
                            )
                        ))}

                    </div>

                </div>

            </div>

        </div>

    );

}
