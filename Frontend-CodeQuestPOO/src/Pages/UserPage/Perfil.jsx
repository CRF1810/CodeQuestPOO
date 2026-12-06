import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMe, editarPerfil, getMentores } from "../../Services/users/userService";
import { obterXPAluno } from "../../Services/gameplay/xpProgressService";
import DashBoardHeader from "../../Components/Header/HeaderDashBoard";
import {
    ArrowLeft,
    CalendarDays,
    Clock,
    GraduationCap,
    Mail,
    Map as MapIcon,
    Save,
    School,
    Settings,
    Sparkles,
    Star,
    X,
} from "lucide-react";
import loadingVideo from "../../Assets/Loading/loading.webm";
import "../../css/Perfil.css";

function formatDate(iso) {
    if (!iso) return "—";

    return new Date(iso).toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

// O tempo total vem em segundos (igual ao resto da aplicação).
function formatTempo(segundos = 0) {
    const total = Math.max(0, Math.floor(Number(segundos) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;

    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
}

// O avatar vem como objeto ({ nome, caminho_imagem }) a partir de /alunos/getMe.
function imagemAvatar(avatar) {
    if (!avatar) return null;
    if (typeof avatar === "string") return avatar;
    return avatar.caminho_imagem || null;
}

function Avatar({ nome, avatar, size = 96 }) {
    const imagem = imagemAvatar(avatar);
    const iniciais = nome
        ? nome
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((palavra) => palavra[0])
            .join("")
            .toUpperCase()
        : "U";

    return (
        <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
            <span
                className="perfil-avatar-glow absolute -inset-2 rounded-full"
                style={{
                    background: "radial-gradient(circle, rgba(6,182,212,0.35), transparent 68%)",
                    filter: "blur(6px)",
                }}
            />

            <div
                className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full font-bold text-white"
                style={{
                    background: imagem ? "#0b0b0b" : "linear-gradient(135deg, #06b6d4, #0891b2)",
                    border: "3px solid rgba(6,182,212,0.35)",
                    boxShadow: "0 0 22px rgba(6,182,212,0.28), inset 0 0 18px rgba(0,0,0,0.35)",
                    fontSize: size * 0.32,
                }}
            >
                {imagem ? (
                    <img
                        src={imagem}
                        alt={nome ? `Avatar de ${nome}` : "Avatar"}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    iniciais
                )}
            </div>
        </div>
    );
}

const ICONE_ROW = "perfil-row-icon flex-shrink-0 text-gray-600";

function InfoRow({ icon, label, value, destaque = false }) {
    return (
        <div
            className="perfil-row flex items-center justify-between gap-3 rounded-xl border border-white/5 px-3 py-3"
            style={{
                background: "repeating-linear-gradient(60deg,#191919 0px,#191919 3px,#141414 3px,#141414 8px)",
            }}
        >
            <div className="flex min-w-0 items-center gap-3">
                {icon}
                <span className="text-xs uppercase tracking-[0.14em] text-gray-500">{label}</span>
            </div>

            <span
                className={`truncate text-right text-sm font-semibold ${destaque ? "text-cyan-300" : "text-white"}`}
                title={typeof value === "string" ? value : undefined}
            >
                {value || "—"}
            </span>
        </div>
    );
}

function LevelPanel({ nivel, titulo, xpTotal, xpAtualNivel, xpProximoNivel, progressoPct, mapaAtual, tempoJogo }) {
    const [animado, setAnimado] = useState(false);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setAnimado(true));

        return () => cancelAnimationFrame(frame);
    }, []);

    // No último nível o backend devolve o mesmo valor nos dois limites:
    // nesse caso o anel fica cheio em vez de dividir por zero.
    const noMaximo = !(xpProximoNivel > xpAtualNivel);
    const percentagem = noMaximo
        ? 100
        : Math.min(100, Math.max(0, Number.isFinite(progressoPct) ? progressoPct : 0));

    const raio = 82;
    const circunferencia = 2 * Math.PI * raio;
    const arco = (circunferencia * (animado ? percentagem : 0)) / 100;
    const falta = noMaximo ? 0 : Math.max(0, xpProximoNivel - xpTotal);

    return (
        <section
            className="perfil-card perfil-enter perfil-delay-2 flex h-full flex-col rounded-4xl border-2 border-gray-800 p-5"
            style={{ background: "#151414" }}
        >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gray-500">
                <Sparkles size={14} className="text-cyan-400" />
                Progresso
            </div>

            <div className="mt-4 flex flex-col items-center">
                <div className="relative h-[168px] w-[168px] sm:h-[196px] sm:w-[196px]">
                    <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                        <circle cx="100" cy="100" r={raio} fill="none" stroke="#1b1b1b" strokeWidth="9" />

                        <circle
                            cx="100"
                            cy="100"
                            r={raio}
                            fill="none"
                            stroke="#0891b2"
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray={`${arco} ${circunferencia - arco}`}
                            className="perfil-ring-arc opacity-40"
                            style={{ filter: "blur(7px)" }}
                        />

                        <circle
                            cx="100"
                            cy="100"
                            r={raio}
                            fill="none"
                            stroke="#22d3ee"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={`${arco} ${circunferencia - arco}`}
                            className="perfil-ring-arc"
                            style={{ filter: "drop-shadow(0 0 6px rgba(8,145,178,0.8))" }}
                        />
                    </svg>

                    <div className="absolute inset-0 flex select-none flex-col items-center justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-gray-500">
                            {noMaximo ? "MAX" : "Nível"}
                        </span>

                        <span className="my-0.5 text-5xl font-extrabold leading-none tracking-tighter text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
                            {nivel}
                        </span>

                        <span className="rounded-md border border-white/5 bg-black/50 px-2 py-0.5 text-[11px] text-gray-400">
                            <span className="text-gray-300">{Number(xpTotal || 0).toLocaleString("pt-PT")}</span> XP
                        </span>
                    </div>
                </div>

                <p className="mt-3 text-center text-lg font-bold text-white">{titulo}</p>
            </div>

            <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-500">
                    <span>Barra de XP</span>
                    <span className="text-cyan-300">{Math.round(percentagem)}%</span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-black/70">
                    <div
                        className="perfil-xp-bar h-full rounded-full"
                        style={{
                            width: `${animado ? percentagem : 0}%`,
                            background: "linear-gradient(90deg, #0e7490, #22d3ee)",
                            boxShadow: "0 0 10px rgba(34,211,238,0.55)",
                        }}
                    />
                </div>

                <p className="mt-2 text-center text-[11px] text-gray-500">
                    {noMaximo
                        ? "Chegaste ao nível máximo."
                        : `Faltam ${falta.toLocaleString("pt-PT")} XP para subir de nível.`}
                </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
                <div className="flex flex-col items-center gap-1 rounded-xl border border-white/5 bg-black/30 py-3">
                    <MapIcon size={15} className="text-gray-500" />
                    <span className="text-[10px] uppercase tracking-[0.14em] text-gray-500">Mapa</span>
                    <span className="text-sm font-bold text-white">{mapaAtual}</span>
                </div>

                <div className="flex flex-col items-center gap-1 rounded-xl border border-white/5 bg-black/30 py-3">
                    <Clock size={15} className="text-gray-500" />
                    <span className="text-[10px] uppercase tracking-[0.14em] text-gray-500">Tempo</span>
                    <span className="text-sm font-bold text-white">{tempoJogo}</span>
                </div>
            </div>
        </section>
    );
}

function normalizarListaMentores(resposta) {
    if (Array.isArray(resposta)) return resposta;
    if (Array.isArray(resposta?.herois)) return resposta.herois;
    if (Array.isArray(resposta?.mentores)) return resposta.mentores;
    if (Array.isArray(resposta?.data)) return resposta.data;
    return [];
}

function getNomeMentor(stats, mentores) {
    const direto = stats?.mentor?.nome || stats?.heroi?.nome;
    if (direto) return direto;

    const mentorId = stats?.mentor_id;
    if (!mentorId) return "";

    const mentor = mentores.find((m) => Number(m.id) === Number(mentorId));
    return mentor?.nome || "";
}

export default function Perfil() {
    const [stats, setStats] = useState(null);
    const [xpData, setXpData] = useState(null);
    const [mentores, setMentores] = useState([]);
    const [loading, setLoading] = useState(true);

    const [modalAberto, setModalAberto] = useState(false);
    const [guardarLoading, setGuardarLoading] = useState(false);
    const [erroEdicao, setErroEdicao] = useState("");

    const [formPerfil, setFormPerfil] = useState({
        nome: "",
        turma: "",
        escola: "",
        mentor_id: "",
    });

    const navigate = useNavigate();

    useEffect(() => {
        async function fetchAll() {
            try {
                const [userData, xpResult] = await Promise.all([
                    getMe(),
                    obterXPAluno(),
                ]);

                setStats(userData);
                setXpData(xpResult);

                try {
                    const mentoresResult = await getMentores();
                    setMentores(normalizarListaMentores(mentoresResult));
                } catch (err) {
                    console.error("Erro ao carregar mentores:", err);
                    setMentores([]);
                }
            } catch (err) {
                console.error("Erro ao carregar perfil:", err);
            } finally {
                setLoading(false);
            }
        }

        fetchAll();
    }, []);

    function abrirConfiguracoes() {
        setFormPerfil({
            nome: stats?.nome || "",
            turma: stats?.turma || "",
            escola: stats?.escola || "",
            mentor_id: stats?.mentor_id ?? "",
        });

        setErroEdicao("");
        setModalAberto(true);
    }

    function fecharConfiguracoes() {
        if (guardarLoading) return;

        setModalAberto(false);
        setErroEdicao("");
    }

    function handleChangePerfil(e) {
        const { name, value } = e.target;

        setFormPerfil((prev) => ({
            ...prev,
            [name]: value,
        }));
    }

    async function guardarPerfil(e) {
        e.preventDefault();

        if (!formPerfil.nome.trim()) {
            setErroEdicao("O nome não pode ficar vazio.");
            return;
        }

        try {
            setGuardarLoading(true);
            setErroEdicao("");

            // O backend só aceita estes campos e o mentor vai em mentor_id.
            const dadosAtualizados = {
                nome: formPerfil.nome.trim(),
                turma: formPerfil.turma.trim(),
                escola: formPerfil.escola.trim(),
                mentor_id: formPerfil.mentor_id ? Number(formPerfil.mentor_id) : null,
            };

            const resposta = await editarPerfil(dadosAtualizados);
            const atualizado = resposta?.aluno || resposta?.alunoAtualizado || resposta;

            if (atualizado && typeof atualizado === "object" && atualizado.id) {
                setStats(atualizado);
            } else {
                setStats((prev) => ({ ...prev, ...dadosAtualizados }));
            }

            setModalAberto(false);
        } catch (err) {
            console.error("Erro ao editar perfil:", err);
            setErroEdicao("Não foi possível guardar as alterações.");
        } finally {
            setGuardarLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="relative min-h-screen bg-[#000000] flex flex-col items-center justify-center overflow-hidden select-none">
                <div className="flex flex-col items-center gap-6 z-10">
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

    const {
        nome,
        email,
        escola,
        turma,
        data_registo,
        avatar,
        ativo,
        progresso = {},
    } = stats || {};

    const {
        mapa_atual = 1,
        nivel_atual = 1,
        tempo_total_jogo = 0,
        xp: xpBase = 0,
    } = progresso;

    const progressao = xpData?.progressao || {};
    const nivel = progressao.nivel ?? nivel_atual;
    const titulo = progressao.titulo || "Aprendiz";
    const xpTotal = progressao.xpTotal ?? xpData?.xp ?? xpBase;
    const xpAtualNivel = progressao.xpAtualNivel ?? 0;
    const xpProximoNivel = progressao.xpProximoNivel ?? 0;
    const progressoPct = progressao.progresso ?? 0;
    const nomeMentor = getNomeMentor(stats, mentores);
    const membroDesde = formatDate(data_registo);
    const tempoJogo = formatTempo(tempo_total_jogo);
    const contaAtiva = ativo !== false;

    return (
        <div className="relative min-h-screen overflow-hidden bg-black">
            <DashBoardHeader user={stats} layout="sidebar" />

            <div className="perfil-bg pointer-events-none absolute inset-0" aria-hidden="true" />

            <main className="relative ml-20 px-4 pt-6 pb-10 md:ml-64 md:px-6">
                <div className="mx-auto w-full max-w-5xl 2xl:max-w-6xl">
                    <div className="perfil-enter mb-6 flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            aria-label="Voltar"
                            className="perfil-button flex h-9 w-9 items-center justify-center rounded-full border border-gray-800 text-gray-400 hover:border-cyan-600/60 hover:text-cyan-300"
                        >
                            <ArrowLeft size={17} />
                        </button>

                        <div>
                            <h1 className="text-2xl font-bold leading-tight text-white">Perfil</h1>
                            <p className="text-xs text-gray-500">Os teus dados de jogador e o teu progresso</p>
                        </div>

                        <button
                            type="button"
                            onClick={abrirConfiguracoes}
                            className="perfil-button ml-auto flex items-center gap-1.5 rounded-2xl border border-gray-700 px-4 py-2 text-xs text-gray-400 hover:border-cyan-600/60 hover:text-cyan-300"
                        >
                            <Settings size={13} />
                            Configurações
                        </button>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
                        <section
                            className="perfil-card perfil-enter perfil-delay-1 rounded-4xl border-2 border-gray-800 p-5 md:p-6"
                            style={{ background: "#151414" }}
                        >
                            <div className="flex flex-wrap items-center gap-5">
                                <Avatar nome={nome} avatar={avatar} />

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="truncate text-xl font-bold leading-tight text-white">
                                            {nome || "Jogador"}
                                        </h2>

                                        <span
                                            className="flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]"
                                            style={{
                                                borderColor: contaAtiva ? "rgba(34,197,94,0.35)" : "rgba(239,68,68,0.35)",
                                                background: contaAtiva ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
                                                color: contaAtiva ? "#4ade80" : "#f87171",
                                            }}
                                        >
                                            <span
                                                className="h-1.5 w-1.5 rounded-full"
                                                style={{ background: contaAtiva ? "#4ade80" : "#f87171" }}
                                            />
                                            {contaAtiva ? "Ativa" : "Inativa"}
                                        </span>
                                    </div>

                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                                        <CalendarDays size={12} />
                                        Membro desde {membroDesde}
                                    </p>
                                </div>
                            </div>

                            <div className="my-5 h-px bg-gradient-to-r from-transparent via-gray-700/70 to-transparent" />

                            <div className="grid gap-2 sm:grid-cols-2">
                                <InfoRow icon={<Mail size={15} className={ICONE_ROW} />} label="Email" value={email} />
                                <InfoRow icon={<School size={15} className={ICONE_ROW} />} label="Turma" value={turma} />
                                <InfoRow icon={<School size={15} className={ICONE_ROW} />} label="Escola" value={escola} />
                                <InfoRow
                                    icon={<GraduationCap size={15} className={ICONE_ROW} />}
                                    label="Mentor"
                                    value={nomeMentor}
                                    destaque
                                />
                            </div>

                            <div className="mt-5 flex flex-wrap items-center gap-2">
                                <span className="flex items-center gap-1.5 rounded-xl border border-yellow-500/20 bg-yellow-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-yellow-400">
                                    <Star size={12} />
                                    {Number(xpTotal || 0).toLocaleString("pt-PT")} XP totais
                                </span>

                                <span className="flex items-center gap-1.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-cyan-300">
                                    <MapIcon size={12} />
                                    Mapa {mapa_atual}
                                </span>

                                <span className="flex items-center gap-1.5 rounded-xl border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-violet-300">
                                    <Clock size={12} />
                                    {tempoJogo} de jogo
                                </span>
                            </div>
                        </section>

                        <LevelPanel
                            nivel={nivel}
                            titulo={titulo}
                            xpTotal={xpTotal}
                            xpAtualNivel={xpAtualNivel}
                            xpProximoNivel={xpProximoNivel}
                            progressoPct={progressoPct}
                            mapaAtual={mapa_atual}
                            tempoJogo={tempoJogo}
                        />
                    </div>
                </div>
            </main>

            {modalAberto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
                    <form
                        onSubmit={guardarPerfil}
                        className="perfil-enter w-full max-w-[520px] rounded-3xl border border-gray-800 bg-[#151414] p-6 shadow-2xl"
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-white">Configurações do perfil</h2>

                                <p className="mt-1 text-xs text-gray-500">
                                    Altera o teu nome, turma, escola e mentor.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={fecharConfiguracoes}
                                aria-label="Fechar"
                                className="perfil-button flex h-9 w-9 items-center justify-center rounded-full border border-gray-800 text-gray-500 hover:border-gray-600 hover:text-white"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {erroEdicao && (
                            <div className="mb-4 rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm text-red-300">
                                {erroEdicao}
                            </div>
                        )}

                        <div className="flex flex-col gap-4">
                            <div>
                                <label htmlFor="perfil-nome" className="mb-1.5 block text-xs font-semibold text-gray-400">
                                    Nome
                                </label>

                                <input
                                    id="perfil-nome"
                                    name="nome"
                                    value={formPerfil.nome}
                                    onChange={handleChangePerfil}
                                    className="w-full rounded-xl border border-gray-800 bg-black/40 px-4 py-3 text-sm text-white outline-none transition-colors focus:border-cyan-600"
                                    placeholder="O teu nome"
                                />
                            </div>

                            <div>
                                <label htmlFor="perfil-turma" className="mb-1.5 block text-xs font-semibold text-gray-400">
                                    Turma
                                </label>

                                <input
                                    id="perfil-turma"
                                    name="turma"
                                    value={formPerfil.turma}
                                    onChange={handleChangePerfil}
                                    className="w-full rounded-xl border border-gray-800 bg-black/40 px-4 py-3 text-sm text-white outline-none transition-colors focus:border-cyan-600"
                                    placeholder="Ex: 12.º A"
                                />
                            </div>

                            <div>
                                <label htmlFor="perfil-escola" className="mb-1.5 block text-xs font-semibold text-gray-400">
                                    Escola
                                </label>

                                <input
                                    id="perfil-escola"
                                    name="escola"
                                    value={formPerfil.escola}
                                    onChange={handleChangePerfil}
                                    className="w-full rounded-xl border border-gray-800 bg-black/40 px-4 py-3 text-sm text-white outline-none transition-colors focus:border-cyan-600"
                                    placeholder="Nome da escola"
                                />
                            </div>

                            <div>
                                <label htmlFor="perfil-mentor" className="mb-1.5 block text-xs font-semibold text-gray-400">
                                    Mentor
                                </label>

                                <select
                                    id="perfil-mentor"
                                    name="mentor_id"
                                    value={formPerfil.mentor_id}
                                    onChange={handleChangePerfil}
                                    className="w-full rounded-xl border border-gray-800 bg-black/40 px-4 py-3 text-sm text-white outline-none transition-colors focus:border-cyan-600"
                                >
                                    <option value="">Escolhe um mentor</option>

                                    {mentores.map((mentor) => (
                                        <option key={mentor.id} value={mentor.id}>
                                            {mentor.nome}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={fecharConfiguracoes}
                                className="perfil-button rounded-xl border border-gray-800 px-4 py-2 text-sm text-gray-400 hover:border-gray-600 hover:text-white"
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                disabled={guardarLoading}
                                className="perfil-sheen perfil-button flex items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Save size={15} />
                                {guardarLoading ? "A guardar..." : "Guardar"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
