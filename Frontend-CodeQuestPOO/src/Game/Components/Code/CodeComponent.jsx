import CodeBox from "./CodeBox"
import LevelInfoBar from "../LevelInfoBar"
import ConsoleBox from "./ConsoleBox"
import Objectives from "./Objectives"
import MentorBox from "./MentorBox"

export default function CodeComponent({
  currentQuestion,
  logs,
  loading,
  mentorStatus,
  aiFeedback,
  objectives,
  runCode,
  addLog,
  hints,
  transitioning,
  onRequestHint,
}) {
  const hintButton = hints?.start ? (
    <button
      type="button"
      onClick={onRequestHint}
      className="rounded-full border border-blue-400/40 bg-blue-600/90 px-4 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
    >
      Pedir dica
    </button>
  ) : null

  return (
    <div className="relative flex w-full flex-col px-4 pb-5 pt-[84px] sm:px-6 md:h-[100dvh] md:overflow-hidden lg:pr-[356px] xl:pr-[372px]">

      {transitioning && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="max-w-md text-center text-white">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-yellow-500 border-t-transparent"></div>

            <p className="text-xl font-bold">
              {mentorStatus === "success"
                ? "Resposta correta!"
                : "Atingiste 3 tentativas sem acertar."}
            </p>
            <p className="mt-2 text-sm text-gray-300">
              {mentorStatus === "success"
                ? "Lê o feedback com atenção e clica em Continuar quando estiveres pronto."
                : "Clica em Continuar para avançar para o próximo desafio."}
            </p>
            <button
              type="button"
              onClick={() => runCode()}
              className="mt-5 rounded-full border border-blue-300/40 bg-blue-600 px-6 py-2 text-sm font-bold text-white transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      <div
        className={`mx-auto flex w-full max-w-[46rem] flex-col gap-3 transition-all duration-300 ease-in-out md:h-full md:min-h-0 ${
          transitioning ? "pointer-events-none scale-95 opacity-0" : "scale-100 opacity-100"
        }`}
      >

        <div className="shrink-0">
          <LevelInfoBar />
        </div>

        <div className="flex min-h-[280px] flex-col md:min-h-0 md:flex-1">
          <CodeBox
            key={currentQuestion?.id ?? currentQuestion?.titulo ?? "desafio"}
            tituloDoDesafio={currentQuestion?.titulo}
            initialCode={currentQuestion?.initialCode}
            onRun={runCode}
            loading={loading || transitioning}
            addLog={addLog}
            hintButton={hintButton}
          />
        </div>

        <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 h-[clamp(150px,24vh,196px)] md:h-[clamp(150px,24vh,188px)]">
          <MentorBox
            status={mentorStatus}
            aiFeedback={aiFeedback}
            messages={{
              phase: {
                error: hints?.error,
                success: hints?.success,
              }
            }}
          />

          <Objectives items={objectives} />
        </div>

        <div className="h-[clamp(120px,18vh,148px)] shrink-0 md:h-[clamp(120px,18vh,156px)]">
          <ConsoleBox
            logs={logs}
            loading={loading || transitioning}
          />
        </div>
      </div>
    </div>
  )
}
