export interface IResponse<T> {
  data: T;
  message?: string;
  status: number;
}

export interface IPaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface IResponseError {
  statusCode: number | string;
  message: string;
}
