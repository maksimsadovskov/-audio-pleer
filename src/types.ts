export interface Track {
  id: number;
  title: string;
  artist: string;
  duration: number;
  size_mb: number;
  encoded_audio: string;
  poster?: string;
}

export interface Podcast {
  id: number;
  title: string;
  host: string;
  duration: number;
  size_mb: number;
  category: string;
  description: string;
  encoded_audio: string;
}

export interface User {
  username: string;
  password?: string;
}

export interface AuthResponse {
  message: string;
  token?: string;
  user?: User;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Неизвестная ошибка";
}








