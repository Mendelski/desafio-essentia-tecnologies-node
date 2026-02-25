export interface CursorPaginationLinks {
  first: null;
  last: null;
  prev: string | null;
  next: string | null;
}

export interface CursorPaginationMeta {
  path: string;
  per_page: number;
  next_cursor: string | null;
  prev_cursor: string | null;
}

export interface CursorPaginatedResponse<T> {
  data: T[];
  links: CursorPaginationLinks;
  meta: CursorPaginationMeta;
}

