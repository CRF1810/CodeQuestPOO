import { useEffect, useState, useRef } from "react"
import { getMentorAluno, getReactionMentor } from "../../../Services/mentores/mentores"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
const SERVER_URL = API_URL.replace(/\/api$/, "");

function getImageUrl(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${SERVER_URL}${path}`;
}

function getImageForStatus(mentor, status) {
  if (!mentor) return null;
  switch (status) {
    case "success": return getImageUrl(mentor.imagem_certo);
    case "error":   return getImageUrl(mentor.imagem_errado);
    case "typing":  return getImageUrl(mentor.imagem_duvida);
    default:        return getImageUrl(mentor.reacao_padrao ?? mentor.imagem);
  }
}

const STATUS_CONFIG = {
  idle:    { accent: "#4ade80", label: "Pronto" },
  typing:  { accent: "#60a5fa", label: "A pensar..." },
  error:   { accent: "#f87171", label: "Atenção!" },
  success: { accent: "#facc15", label: "Boa!" },
}

const DEFAULT_MESSAGES = {
  idle:    "Vamos começar! Escreve o teu código.",
  typing:  null,
  error:   "Algo não está certo. Revê o teu código!",
  success: "Perfeito! Passaste para o próximo desafio! 🎉",
}

const BULLET_RE = /^(?:[-*•]|\d+[.)])\s+(.*)$/
const HEADING_RE = /^#{1,6}\s+(.*)$/
const INLINE_RE = /(\*\*[^*]+\*\*|`[^`]+`)/g

function renderInline(text, accent, keyPrefix) {
  const parts = text.split(INLINE_RE).filter((part) => part !== "")

  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`

    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold" style={{ color: accent }}>
          {part.slice(2, -2)}
        </strong>
      )
    }

    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={key}
          className="mx-0.5 rounded border border-white/10 bg-black/50 px-1 py-0.5 text-[11px] text-emerald-200"
        >
          {part.slice(1, -1)}
        </code>
      )
    }

    return <span key={key}>{part}</span>
  })
}

function FeedbackBody({ text, accent }) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

  return (
    <div className="flex flex-col gap-1">
      {lines.map((line, i) => {
        const heading = line.match(HEADING_RE)

        if (heading) {
          return (
            <p
              key={i}
              className="pt-0.5 text-[9px] font-bold uppercase tracking-[0.18em] opacity-90"
              style={{ color: accent }}
            >
              {renderInline(heading[1], accent, `h-${i}`)}
            </p>
          )
        }

        const bullet = line.match(BULLET_RE)

        if (bullet) {
          return (
            <div key={i} className="flex items-start gap-2">
              <span
                className="mt-[6px] h-1 w-1 shrink-0 rounded-full"
                style={{ background: accent }}
              />
              <p className="min-w-0 break-words text-[12px] leading-snug text-slate-200">
                {renderInline(bullet[1], accent, `b-${i}`)}
              </p>
            </div>
          )
        }

        return (
          <p
            key={i}
            className="break-words text-[12px] leading-snug text-slate-200"
          >
            {renderInline(line, accent, `t-${i}`)}
          </p>
        )
      })}
    </div>
  )
}

export default function MentorBox({ status = "idle", messages = {}, aiFeedback = null }) {
  const [mentor, setMentor] = useState(null)
  const [mentorLoading, setMentorLoading] = useState(true)
  const bubbleRef = useRef(null)

  useEffect(() => {
    async function fetchMentor() {
      try {
        const mentorAluno = await getMentorAluno();
        if (!mentorAluno?.id) return;

        const reacoes = await getReactionMentor(mentorAluno.id);

        setMentor({ ...mentorAluno, ...reacoes });
      } catch (err) {
        console.error("Erro ao carregar mentor:", err);
      } finally {
        setMentorLoading(false);
      }
    }
    fetchMentor();
  }, []);

  useEffect(() => {
    const el = bubbleRef.current;
    if (!el) return;
    el.classList.remove("mentor-anim-pop", "mentor-anim-shake");
    void el.offsetWidth;
    el.classList.add(status === "error" ? "mentor-anim-shake" : "mentor-anim-pop");
  }, [status, aiFeedback]);

  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.idle;
  const heroImage = getImageForStatus(mentor, status);
  const mentorNome = mentor?.nome ?? "Mentor";

  const mergedMessages = {
    ...DEFAULT_MESSAGES,
    ...(messages?.phase || {}),
  };

  const hasAiFeedback = typeof aiFeedback === "string" && aiFeedback.trim().length > 0;
  const text = hasAiFeedback
    ? aiFeedback
    : (mergedMessages[status] ?? DEFAULT_MESSAGES[status]);

  return (
    <>
      <style>{`
        @keyframes mentorPop {
          0%   { transform: scale(0.95); opacity: 0; }
          70%  { transform: scale(1.01); }
          100% { transform: scale(1);    opacity: 1; }
        }
        @keyframes mentorShake {
          0%,100% { transform: translateX(0); }
          20%,60% { transform: translateX(-4px); }
          40%,80% { transform: translateX(4px); }
        }
        @keyframes mentorBounce {
          0%,60%,100% { transform: translateY(0); }
          30%         { transform: translateY(-5px); }
        }
        .mentor-anim-pop   { animation: mentorPop   0.3s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .mentor-anim-shake { animation: mentorShake 0.4s ease; }
        .mentor-dot { animation: mentorBounce 1.2s infinite; }
        .mentor-dot:nth-child(2) { animation-delay: 0.2s; }
        .mentor-dot:nth-child(3) { animation-delay: 0.4s; }
      `}</style>

      <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-gray-800 bg-gray-900 p-3.5 shadow-lg shadow-black/30">

        <div className="flex shrink-0 items-center gap-3">
          <div
            className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 transition-colors duration-300"
            style={{
              borderColor: cfg.accent,
              background: "rgba(17, 24, 39, 0.8)",
            }}
          >
            {mentorLoading ? (
              <div className="h-full w-full animate-pulse bg-gray-800" />
            ) : heroImage ? (
              <img
                key={`${mentor?.id}-${status}`}
                src={heroImage}
                alt={`${mentorNome} ${status}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gray-800 text-lg font-black text-gray-500">
                {mentorNome[0]}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight text-white">{mentorNome}</p>

            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${status === "typing" ? "animate-pulse" : ""}`}
                style={{ background: cfg.accent }}
              />
              <span
                className="font-mono text-[9px] font-bold uppercase tracking-[0.12em]"
                style={{ color: cfg.accent }}
              >
                {cfg.label}
              </span>
            </div>
          </div>
        </div>

        <div
          ref={bubbleRef}
          className="relative mt-2.5 min-h-0 flex-1 overflow-y-auto rounded-xl border p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            borderColor: `${cfg.accent}40`,
            background: "linear-gradient(180deg, rgba(30,41,59,0.95) 0%, rgba(15,23,42,0.95) 100%)",
          }}
        >
          {status === "typing" && !hasAiFeedback ? (
            <div className="flex h-5 items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="mentor-dot block h-1.5 w-1.5 rounded-full"
                  style={{ background: cfg.accent }}
                />
              ))}
            </div>
          ) : (
            <FeedbackBody text={text ?? ""} accent={cfg.accent} />
          )}
        </div>

      </div>
    </>
  );
}
