/** შეცდომა, რომელიც მომხმარებელს ეჩვენება (მაგ. 404, 401, 403) */
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}
