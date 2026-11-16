export interface ApiMetadata {
  requestId: string
}

export interface ApiSuccess<T> {
  data: T
  meta: ApiMetadata
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
  }
  meta: ApiMetadata
}
