import QuizHeader from "./QuizHeader";
import LevelInfoBar from "../LevelInfoBar";
import AnswerOptions from "./AnswerOptions";

export default function QuizContainer({
    headerProps,
    answerOptionsProps,
    children,
    transitioning
}) {
    return (
        <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 pb-6 pt-[84px] sm:px-6 lg:pr-[356px] xl:pr-[372px]">

            {transitioning && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="text-center text-white">
                        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-yellow-500 border-t-transparent"></div>

                        <p className="text-xl font-bold">Próxima pergunta...</p>
                    </div>
                </div>
            )}

            <div className="relative flex w-full max-w-[46rem] flex-col gap-3">

                <LevelInfoBar />

                <QuizHeader {...headerProps} />

                <div
                    className={`flex flex-col gap-4 transition-all duration-500 ${
                        transitioning ? "translate-y-2 opacity-0" : "opacity-100"
                    }`}
                >
                    {children}
                    <AnswerOptions {...answerOptionsProps} />
                </div>

            </div>
        </div>
    );
}
