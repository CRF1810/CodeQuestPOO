import QuizHeader from "./QuizHeader";
import LevelInfoBar from "../LevelInfoBar";
import AnswerOptions from "./AnswerOptions";
import QuestionCard from "./QuestionCard";
import QuizResult from "../Result"
import { Children } from "react";

export default function QuizContainer({
    headerProps,
    answerOptionsProps,
    children,
    transitioning
}) {
    return (
        <div className="min-h-screen w-full flex items-center justify-center px-4 sm:px-8 pt-28 pb-10 lg:pr-[356px] xl:pr-[372px]">
            <div className="relative w-full max-w-4xl flex flex-col gap-3 rounded-4xl">
                {transitioning && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center rounded-4xl bg-black/60">

                        <div className="text-center text-white">

                            <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>

                            <p className="font-bold text-xl">
                                Próxima pergunta...
                            </p>

                        </div>

                    </div>
                )}
                <LevelInfoBar />

                <QuizHeader {...headerProps} />

                <div
                    className={`
        px-1 pb-1 flex flex-col gap-4
        transition-all duration-500
        ${transitioning ? "opacity-0 translate-y-2" : "opacity-100"}
      `}
                >
                    {children}
                    <AnswerOptions {...answerOptionsProps} />
                </div>

            </div>
        </div>
    );
}