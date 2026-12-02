
export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errors?: FieldError[]
  ) {
    super(message);
    this.name = "AppError";
  }
}
