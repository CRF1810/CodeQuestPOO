export class ErroHttp extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ErroHttp";
    this.status = status;
  }
}

export const handleError = (msg: string, error: unknown) => {
  const normalizedError = error instanceof Error ? error.message : String(error);
  console.error(msg, error);
  return new Error(`${msg}${normalizedError}`);
};
