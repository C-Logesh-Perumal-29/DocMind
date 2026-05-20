export interface DocumentItem {
  id: string;
  filename: string;
  content_type: string;
  status: "queued" | "processing" | "ready" | "failed";
  created_at?: string;
}

export interface DocumentPreviewResponse {
  mode: "pdf" | "image" | "text";
  content_type: string;
  text?: string | null;
  truncated?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
}

export interface Citation {
  chunk_id: string;
  page: number | null;
  snippet: string;
}

export interface ChatSessionListItem {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  document_ids: string[];
}

export interface ChatMessageApi {
  id: string;
  role: string;
  content: string;
  created_at: string;
  citations: Citation[] | null;
}

export interface ChatMessagesApiResponse {
  session_id: string;
  messages: ChatMessageApi[];
}
