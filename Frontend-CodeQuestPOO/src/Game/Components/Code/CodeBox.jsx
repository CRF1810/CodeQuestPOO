import { useState } from "react";
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { highlightActiveLine } from "@codemirror/view";

export default function CodeBox({
    tituloDoDesafio = "",
    initialCode = "print('Bem vindo ao Code Quest POO')",
    onRun,
    loading = false,
    addLog,
    hintButton = null,
}) {
    const [code, setCode] = useState(initialCode)

    const handleRun = async () => {
        addLog("info", "Executando código...");

        try {
            if (!onRun) {
                addLog("error", "onRun não definido");
                return;
            }

            const result = await onRun(code);

            if (result?.feedback) {
                addLog("info", `💡 ${result.feedback}`);
            } else if (result?.success) {
                addLog("success", result.message || "Sucesso");
            } else {
                addLog("error", result?.message || "Erro");
            }

        } catch (err) {
            addLog("error", err.message);
        }
    };

    return (
        <div className="flex min-h-0 w-full flex-1 flex-col">

            {/* cabeçalho: título à esquerda, ações alinhadas à direita */}
            <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
                <h2 className="min-w-0 truncate font-mono text-xs font-bold uppercase tracking-wider text-gray-400">
                    {tituloDoDesafio || "Titulo"}
                </h2>

                <div className="flex shrink-0 items-center gap-2">
                    {hintButton}

                    <button
                        onClick={handleRun}
                        disabled={loading}
                        className="rounded-full bg-green-500 px-6 py-1.5 text-xs font-bold text-white transition-all duration-200 hover:bg-green-600 disabled:opacity-50"
                    >
                        {loading ? "Executando..." : "Executar"}
                    </button>
                </div>
            </div>

            {/* editor */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-800 bg-gray-950 shadow-2xl">

                <div className="flex shrink-0 items-center gap-2 border-b border-gray-800 bg-gray-900 px-3 py-2">
                    <div className="flex items-center rounded-md border-b-2 border-green-500 bg-gray-800 px-3 py-1.5">
                        <span className="font-mono text-xs font-semibold text-gray-300">main.py</span>
                    </div>

                    <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-gray-500">
                        Python 3
                    </span>
                </div>

                <div className="min-h-0 flex-1">
                    <CodeMirror
                        value={code}
                        height="100%"
                        theme={vscodeDark}
                        placeholder="Escreve o teu código aqui"
                        extensions={[python(), highlightActiveLine()]}
                        onChange={(value) => setCode(value)}
                        style={{ textAlign: "left", height: "100%" }}
                    />
                </div>
            </div>

            <p className="mt-1.5 shrink-0 text-right text-[10px] text-gray-500">
                Pressione <span className="font-mono text-green-400">Executar</span> para rodar o código
            </p>
        </div>
    )
}
