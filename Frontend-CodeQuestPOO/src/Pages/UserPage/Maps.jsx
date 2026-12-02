import { useState, useEffect, useRef } from "react";

import { getProgresso } from "../../Services/users/userStatsService";

import { getMapas } from "../../Services/maps/mapasService";

import DashBoardHeader from "../../Components/Header/HeaderDashBoard";


import map1 from "../../Assets/Maps/FirstMap.png";

import map2 from "../../Assets/Maps/SecondMap.png";

import map3 from "../../Assets/Maps/ThirdMap.png";

import mundoMapa from "../../Assets/Maps/MapasMundo.jpg";

import { useNavigate } from "react-router-dom";

import { Lock, Swords, X } from "lucide-react";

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

// Dimensões reais do MapasMundo.jpg, usadas para a imagem cobrir a área toda.
const LARGURA_MUNDO = 5504;
const ALTURA_MUNDO = 3072;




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



// Cartão retrato com a arte do mapa: sem caixa visível, só a imagem assenta no
// mapa. No hover a imagem cresce apenas 7,5%, se estiver desbloqueada.
function MapIlha({ mapaData, imgSrc, route, navigate, onBlockedClick, left, top, estatico = false }) {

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
            className={
                estatico
                    ? "z-20"
                    : "absolute z-20 -translate-x-1/2 -translate-y-1/2 hover:z-40"
            }
            style={estatico ? undefined : { left: `${left}%`, top: `${top}%` }}
        >
            <button
                type="button"
                onClick={entrar}
                disabled={locked}
                title={locked ? `${nome} — bloqueado` : `Jogar ${nome}`}
                aria-label={locked ? `${nome} (bloqueado)` : `Jogar ${nome}`}
                className={`group block focus:outline-none ${
                    locked ? "cursor-not-allowed" : "cursor-pointer"
                }`}
            >
                <div
                    className={`relative origin-center transition-transform duration-300 ease-out ${
                        estatico ? "w-[150px]" : "w-[132px] sm:w-[176px] lg:w-[208px]"
                    } ${locked ? "" : "group-hover:scale-[1.075]"}`}
                >
                    <div
                        className={`relative aspect-[2/3] w-full overflow-hidden rounded-xl drop-shadow-[0_16px_26px_rgba(0,0,0,0.75)] transition-[filter,opacity] duration-300 ${
                            locked
                                ? "opacity-60 grayscale"
                                : done
                                    ? "group-hover:drop-shadow-[0_18px_30px_rgba(16,185,129,0.55)]"
                                    : "group-hover:drop-shadow-[0_18px_30px_rgba(242,199,92,0.55)]"
                        }`}
                    >
                        <img
                            src={imgSrc}
                            alt={nome}
                            draggable={false}
                            className="h-full w-full select-none object-cover object-top"
                        />

                        {locked && (
                            <span className="absolute inset-0 flex items-center justify-center">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-neutral-200 backdrop-blur-sm">
                                    <Lock size={14} />
                                </span>
                            </span>
                        )}
                    </div>

                    {/* Nome e progresso soltos sob a imagem, sem caixa à volta. */}
                    <div className="mt-1.5 flex flex-col gap-1 px-0.5">
                        <div className="flex items-center justify-between gap-1.5">
                            <span
                                className={`truncate text-[10px] font-black uppercase leading-tight tracking-[0.1em] [text-shadow:0_1px_4px_rgba(0,0,0,0.95)] sm:text-xs ${
                                    locked ? "text-neutral-300" : "text-white"
                                }`}
                            >
                                {nome}
                            </span>
                            <span className="shrink-0 text-[9px] font-bold tabular-nums text-neutral-100 [text-shadow:0_1px_4px_rgba(0,0,0,0.95)]">
                                {pct.toFixed(0)}%
                            </span>
                        </div>

                        <div className="h-1 overflow-hidden rounded-full bg-black/60">
                            <div
                                className="h-1 rounded-full transition-all duration-1000"
                                style={{
                                    width: `${pct}%`,
                                    backgroundColor: locked ? "#6b7280" : done ? "#34d399" : "#f2c75c",
                                }}
                            />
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

    // Área disponível ao lado da sidebar. A imagem do mundo é escalada para a
    // cobrir por inteiro (comportamento cover) e as ilhas vivem dentro dessa
    // caixa, por isso continuam sempre alinhadas com a arte.
    const areaMapaRef = useRef(null);
    const [areaMapa, setAreaMapa] = useState({ w: 0, h: 0 });

    useEffect(() => {

        const el = areaMapaRef.current;

        if (!el) return;

        const medir = () => {

            const { width, height } = el.getBoundingClientRect();

            setAreaMapa((atual) => (
                atual.w === width && atual.h === height ? atual : { w: width, h: height }
            ));

        };

        medir();

        const observer = new ResizeObserver(medir);

        observer.observe(el);

        window.addEventListener("resize", medir);

        return () => {

            observer.disconnect();

            window.removeEventListener("resize", medir);

        };

    }, [loading]);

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

    const escalaMapa = areaMapa.w && areaMapa.h
        ? Math.max(areaMapa.w / LARGURA_MUNDO, areaMapa.h / ALTURA_MUNDO)
        : 0;

    // Com a área estreita o mapa-mundo só mostraria o centro, por isso as ilhas
    // passam a lista vertical (telemóvel e tablet em pé).
    const mapaEmLista = areaMapa.w > 0 && areaMapa.h > 0 && areaMapa.w / areaMapa.h < 1.2;



    return (

        <div className="maps flex h-screen flex-col overflow-hidden bg-[#08080a]">

            <DashBoardHeader user={user} layout="sidebar" />

            {showSemMentor && (
                <SemMentorModal
                    onClose={() => setShowSemMentor(false)}
                    onEscolher={() => navigate("/mentores")}
                />
            )}

            <div
                ref={areaMapaRef}
                className="relative ml-20 min-h-0 min-w-0 flex-1 overflow-hidden md:ml-64"
            >

                {/* Em ecrãs estreitos o mapa-mundo não cabe: as ilhas passam a lista. */}
                {mapaEmLista && (

                <div className="flex h-full flex-col items-center gap-7 overflow-y-auto px-4 py-6">
                    {ILHAS.map((ilha, i) => (
                        mapas[i] && (
                            <MapIlha
                                key={ilha.rota}
                                mapaData={mapas[i]}
                                imgSrc={ilha.img}
                                route={ilha.rota}
                                navigate={navigate}
                                onBlockedClick={semMentor ? () => setShowSemMentor(true) : null}
                                estatico
                            />
                        )
                    ))}
                </div>

                )}

                {!mapaEmLista && escalaMapa > 0 && (

                    <div
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                        style={{
                            width: LARGURA_MUNDO * escalaMapa,
                            height: ALTURA_MUNDO * escalaMapa,
                        }}
                    >

                        <img
                            src={mundoMapa}
                            alt="Mapa do mundo: floresta, vila e castelo"
                            className="block h-full w-full select-none"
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

                )}

            </div>

        </div>

    );

}
