export interface ApiMetadata {
  requestId: string
}

export interface ApiSuccess<T> {
  data: T
  meta: ApiMetadata
}

export interface ApiValidationErrorDetail {
  path: string
  message: string
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: ApiValidationErrorDetail[]
  }
  meta: ApiMetadata
}
