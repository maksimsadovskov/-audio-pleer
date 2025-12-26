import requestsClass from "../model/requestsClass";
import localStorageClass from "../model/localStorageClass";
import { Track, getErrorMessage } from "../types";

export class HandleFunctionsClass {
  async handleLogin(username: string, password: string): Promise<boolean> {
    try {
      const response = await requestsClass.login(username, password);
      console.log("HandleFunctionsClass: ответ от сервера:", response);
      
      if (response.token) {
        console.log("HandleFunctionsClass: токен получен, сохраняем в localStorage");
        localStorageClass.saveToken(response.token);
        localStorageClass.saveUsername(username);
        requestsClass.setToken(response.token);
        console.log("HandleFunctionsClass: токен сохранен и установлен");
        
        // Проверяем, что токен действительно сохранился
        const savedToken = localStorageClass.getToken();
        console.log("HandleFunctionsClass: проверка сохраненного токена:", savedToken ? "найден" : "не найден");
        
        return true;
      }
      
      console.warn("HandleFunctionsClass: токен не получен в ответе");
      return false;
    } catch (error: unknown) {
      console.error("HandleFunctionsClass: ошибка при логине:", error);
      throw new Error(getErrorMessage(error) || "Ошибка входа");
    }
  }

  async handleRegister(username: string, password: string): Promise<boolean> {
    try {
      await requestsClass.register(username, password);
      return true;
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error) || "Ошибка регистрации");
    }
  }

  handleLogout(): void {
    localStorageClass.clear();
    requestsClass.setToken(null);
  }

  async loadTracks(): Promise<Track[]> {
    try {
      return await requestsClass.getTracks();
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error) || "Ошибка загрузки треков");
    }
  }

  async loadFavorites(): Promise<Track[]> {
    try {
      console.log("HandleFunctionsClass.loadFavorites: запрашиваем избранное");
      const tracks = await requestsClass.getFavorites();
      console.log("HandleFunctionsClass.loadFavorites: получено треков:", tracks?.length || 0);
      return tracks;
    } catch (error: unknown) {
      const message = getErrorMessage(error) || "Ошибка загрузки избранного";
      console.error("HandleFunctionsClass.loadFavorites: ошибка:", message);
      throw new Error(message);
    }
  }

  async toggleFavorite(trackId: number, isFavorite: boolean): Promise<void> {
    try {
      console.log("HandleFunctionsClass.toggleFavorite: трек:", trackId, "удаляем:", isFavorite);
      if (isFavorite) {
        const result = await requestsClass.removeFromFavorites(trackId);
        console.log("HandleFunctionsClass: removeFromFavorites результат:", result);
      } else {
        const result = await requestsClass.addToFavorites(trackId);
        console.log("HandleFunctionsClass: addToFavorites результат:", result);
      }
      console.log("HandleFunctionsClass: toggleFavorite успешно выполнен");
    } catch (error: unknown) {
      console.error("HandleFunctionsClass: ошибка toggleFavorite:", getErrorMessage(error));
      throw new Error(getErrorMessage(error) || "Ошибка изменения избранного");
    }
  }
}

