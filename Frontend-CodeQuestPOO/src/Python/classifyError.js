// Categorias alinhadas com a tabela tipos_erro:
//   1 = Sintaxe      2 = Lógica      3 = Compreensão
//
// A ordem dos testes importa: um TypeError causado por um método chamado com
// o número errado de argumentos é uma dificuldade de compreensão de POO,
// enquanto um TypeError de operação inválida entre tipos é um problema de
// lógica. Por isso a compreensão é testada antes da lógica genérica.
export default function classifyError(rawError) {
    if (!rawError) return null

    const err = String(rawError)

    // 1. Sintaxe — o código nem chega a executar
    if (/SyntaxError|IndentationError|TabError/.test(err)) {
        return 1
    }

    // 3. Compreensão — classes, atributos, métodos, herança e estrutura
    if (
        /AttributeError|has no attribute/.test(err) ||
        /super\(|MRO|__bases__|__init__|__str__|__repr__|__eq__/.test(err) ||
        /takes .*argument|unexpected keyword argument|positional argument|missing .*required positional/.test(err) ||
        /NameError: name '(self|cls)' is not defined/.test(err) ||
        /must be an instance of|object is not an instance/.test(err)
    ) {
        return 3
    }

    // 2. Lógica — executa, mas o raciocínio ou o fluxo de controlo falham
    if (
        /NameError|TypeError|ValueError|ZeroDivisionError|IndexError|KeyError|RecursionError|StopIteration|UnboundLocalError|OverflowError|ArithmeticError|FileNotFoundError|EOFError/.test(err)
    ) {
        return 2
    }

    return 2
}
