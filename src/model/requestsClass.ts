import { Track, Podcast, AuthResponse, getErrorMessage } from "../types";

const API_BASE_URL = "http://localhost:8000/api";

class RequestsClass {
  private token: string | null = null;

  constructor() {
    // Загружаем токен из localStorage при инициализации
    if (typeof window !== "undefined") {
      const storedToken = localStorage.getItem("auth_token");
      if (storedToken) {
        this.token = storedToken;
        console.log("RequestsClass: токен загружен из localStorage при инициализации");
      } else {
        console.warn("RequestsClass: токен не найден в localStorage при инициализации");
      }
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      console.log("RequestsClass: токен установлен через setToken(), длина:", token.length);
      // Также сохраняем в localStorage для надежности
      if (typeof window !== "undefined") {
        localStorage.setItem("auth_token", token);
        console.log("RequestsClass: токен также сохранен в localStorage");
      }
    } else {
      console.log("RequestsClass: токен очищен через setToken()");
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    // Используем обычный объект заголовков, чтобы без ошибок добавлять Authorization
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    };

    // Всегда пытаемся получить токен из localStorage, если он не установлен
    if (!this.token && typeof window !== "undefined") {
      const storedToken = localStorage.getItem("auth_token");
      if (storedToken) {
        this.token = storedToken;
        console.log("RequestsClass: токен загружен из localStorage в request()");
      } else {
        console.warn("RequestsClass: токен не найден в this.token и в localStorage");
      }
    }

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
      console.log("RequestsClass: токен добавлен в заголовок Authorization, длина:", this.token.length);
    } else {
      const storedToken = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
      console.warn("RequestsClass: токен не найден в this.token");
      console.warn("RequestsClass: localStorage auth_token =", storedToken ? `найден (длина: ${storedToken.length})` : "не найден");
      
      // Если токен есть в localStorage, но не в this.token - загружаем его
      if (storedToken) {
        this.token = storedToken;
        headers["Authorization"] = `Bearer ${this.token}`;
        console.log("RequestsClass: токен восстановлен из localStorage и добавлен в заголовок");
      }
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        let errorMessage = "Ошибка запроса";
        try {
          const error = await response.json();
          errorMessage = error.message || errorMessage;
        } catch {
          // Если не удалось распарсить JSON, используем статус
          errorMessage = `Ошибка ${response.status}: ${response.statusText}`;
        }
        
        // Если ошибка 403 (доступ запрещен), возможно токен истек или неверен
        if (response.status === 403) {
          console.warn("RequestsClass: получена ошибка 403, но НЕ очищаем токен автоматически");
          // Не очищаем токен автоматически, пусть пользователь сам разберется
        }
        
        throw new Error(errorMessage);
      }

      return response.json();
    } catch (error: unknown) {
      // Перехватываем сетевые ошибки и ошибки парсинга
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error("Ошибка подключения к серверу. Проверьте, что сервер запущен.");
      }
      // Если это уже Error, пробрасываем его
      if (error instanceof Error) {
      throw error;
      }
      // Иначе создаем новый Error с сообщением
      throw new Error(getErrorMessage(error));
    }
  }

  async register(username: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>("/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  }

  async login(username: string, password: string): Promise<AuthResponse> {
    // Для логина не нужен токен, поэтому делаем запрос без Authorization
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers,
      body: JSON.stringify({ username, password }),
    });
    
    if (!response.ok) {
      let errorMessage = "Ошибка запроса";
      try {
        const error = await response.json();
        errorMessage = error.message || errorMessage;
      } catch {
        errorMessage = `Ошибка ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    
    const data = await response.json();
    
    if (data.token) {
      this.setToken(data.token);
      // Сохраняем токен в localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("auth_token", data.token);
      }
    }
    
    return data;
  }

  async getTracks(): Promise<Track[]> {
    return this.request<Track[]>("/tracks");
  }

  async addToFavorites(trackId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>("/favorites", {
      method: "POST",
      body: JSON.stringify({ trackId }),
    });
  }

  async removeFromFavorites(trackId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>("/favorites", {
      method: "DELETE",
      body: JSON.stringify({ trackId }),
    });
  }

  async getFavorites(): Promise<Track[]> {
    console.log("RequestsClass.getFavorites: отправляем запрос GET /favorites");
    const result = await this.request<Track[]>("/favorites");
    console.log("RequestsClass.getFavorites: получен ответ, треков:", result?.length || 0, "данные:", result);
    return result;
  }
}

export default new RequestsClass();


