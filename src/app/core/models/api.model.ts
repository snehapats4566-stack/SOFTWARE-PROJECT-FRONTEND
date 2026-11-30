export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first?: boolean;
  last?: boolean;
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fields?: Record<string, string>;
  fieldErrors?: { field: string; message: string }[];
}

export interface ComplaintQuery {
  page?: number;
  size?: number;
  q?: string;
  status?: string;
  priority?: string;
  categoryId?: number | null;
  from?: string | null;
  to?: string | null;
}
