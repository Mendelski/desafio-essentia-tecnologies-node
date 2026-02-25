import { CursorPaginatedResponse, CursorPaginationLinks, CursorPaginationMeta } from '../../../common/dto/cursor-paginated-response.dto';

export interface ActivityLogMetadataDto {
  ip: string;
  user_agent: string;
}

export interface ActivityLogResponseDto {
  id: string;
  task_id: number;
  user_id: number;
  action: 'created' | 'updated' | 'deleted';
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  timestamp: string;
  metadata: ActivityLogMetadataDto;
}

export interface PaginatedActivityLogsResponseDto extends CursorPaginatedResponse<ActivityLogResponseDto> {
  data: ActivityLogResponseDto[];
  links: CursorPaginationLinks;
  meta: CursorPaginationMeta;
}

