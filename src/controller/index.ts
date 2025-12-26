import { Routes, Route } from "./Routes";
import { HandleFunctionsClass } from "./HandleFunctionsClass";
import { AuthPage } from "../view/pages/AuthPage";
import { MainPage } from "../view/pages/MainPage";
import { FavouritePage } from "../view/pages/FavouritePage";
import { Header } from "../view/comps/Header";
import { Navigation } from "../view/comps/Navigation";
import { Sidebar } from "../view/comps/Sidebar";
import { Search } from "../view/comps/Search";
import { AudioPlayer } from "../view/comps/AudioPlayer";
import localStorageClass from "../model/localStorageClass";
import requestsClass from "../model/requestsClass";
import { Track, getErrorMessage } from "../types";

class AppController {
  private routes: Routes;
  private handlers: HandleFunctionsClass;
  private authPage: AuthPage;
  private mainPage: MainPage;
  private favouritePage: FavouritePage;
  private header: Header;
  private navigation: Navigation;
  private sidebar: Sidebar;
  private search: Search;
  private audioPlayer: AudioPlayer;
  private appContainer: HTMLElement;
  private tracks: Track[] = [];
  private favoriteTracks: Track[] = [];

  constructor() {
    this.routes = new Routes();
    this.handlers = new HandleFunctionsClass();
    this.authPage = new AuthPage();
    this.mainPage = new MainPage();
    this.favouritePage = new FavouritePage();
    this.header = new Header();
    this.navigation = new Navigation();
    this.sidebar = new Sidebar();
    this.search = new Search();
    this.audioPlayer = new AudioPlayer();

    this.appContainer = document.getElementById("app")!;

    this.setupRoutes();
    this.setupHandlers();
    this.init();
  }

  private setupRoutes(): void {
    this.routes.setOnRouteChange((route) => {
      this.render(route);
    });

    this.navigation.setOnNavigate((route) => {
      if (route === "/") {
        this.routes.navigate(Route.MAIN);
      } else if (route === "/favorites") {
        this.routes.navigate(Route.FAVORITES);
      }
    });

    this.sidebar.setOnNavigate((route) => {
      if (route === "/") {
        this.routes.navigate(Route.MAIN);
      } else if (route === "/favorites") {
        this.routes.navigate(Route.FAVORITES);
      }
    });

    this.header.setOnLogout(() => {
      this.handlers.handleLogout();
      this.routes.navigate(Route.AUTH);
    });
  }

  private setupHandlers(): void {
    // Auth handlers
    this.authPage.setOnLogin(async (username, password) => {
      try {
        const success = await this.handlers.handleLogin(username, password);
        if (success) {
          await this.loadData();
          this.routes.navigate(Route.MAIN);
        }
      } catch (error: unknown) {
        this.authPage.showError(getErrorMessage(error));
      }
    });

    this.authPage.setOnRegister(async (username, password) => {
      try {
        await this.handlers.handleRegister(username, password);
        const success = await this.handlers.handleLogin(username, password);
        if (success) {
          await this.loadData();
          this.routes.navigate(Route.MAIN);
        }
      } catch (error: unknown) {
        this.authPage.showError(getErrorMessage(error));
      }
    });

    // Track handlers
    this.mainPage.setOnTrackClick((track) => {
      this.audioPlayer.playTrack(track);
    });

    this.mainPage.setOnFavoriteClick(async (trackId) => {
      const isFavorite = this.favoriteTracks.some((t) => t.id === trackId);
      console.log("MainPage: клик по сердечку, трек:", trackId, "уже в избранном:", isFavorite);
      
      try {
        await this.handlers.toggleFavorite(trackId, isFavorite);
        console.log("MainPage: toggleFavorite успешно выполнен");
        await this.loadFavorites();
        console.log("MainPage: после loadFavorites, треков в избранном:", this.favoriteTracks.length);
        
        const currentRoute = this.routes.getCurrentRoute();
        if (currentRoute === Route.FAVORITES) {
          this.favouritePage.setTracks(this.favoriteTracks);
        }
      } catch (error: unknown) {
        console.error("MainPage: ошибка при toggleFavorite:", getErrorMessage(error));
        await this.loadFavorites();
        alert(getErrorMessage(error));
      }
    });

    this.favouritePage.setOnTrackClick((track) => {
      this.audioPlayer.playTrack(track);
    });

    this.favouritePage.setOnFavoriteClick(async (trackId) => {
      const isFavorite = this.favoriteTracks.some((t) => t.id === trackId);
      try {
        await this.handlers.toggleFavorite(trackId, isFavorite);
        await this.loadFavorites();
      } catch (error: unknown) {
        alert(getErrorMessage(error));
      }
    });

    // Обработчик для сердечка в плеере
    this.audioPlayer.setOnFavoriteClick(async (trackId) => {
      const isFavorite = this.favoriteTracks.some((t) => t.id === trackId);
      try {
        await this.handlers.toggleFavorite(trackId, isFavorite);
        await this.loadFavorites();
        
        const currentRoute = this.routes.getCurrentRoute();
        if (currentRoute === Route.FAVORITES) {
          this.favouritePage.setTracks(this.favoriteTracks);
        }
      } catch (error: unknown) {
        await this.loadFavorites();
        alert(getErrorMessage(error));
      }
    });

    // Обработчик изменения трека (для синхронизации с UI)
    this.audioPlayer.setOnTrackChange((track) => {
      // Можно добавить логику для обновления UI при переключении трека
      // Например, подсветка текущего трека в списке
    });
  }

  private async loadData(): Promise<void> {
    await Promise.all([this.loadTracks(), this.loadFavorites()]);
  }

  private async loadTracks(): Promise<void> {
    try {
      this.tracks = await this.handlers.loadTracks();
      this.mainPage.setTracks(this.tracks);
      this.audioPlayer.setTracks(this.tracks);
    } catch (error: unknown) {
      console.error("Ошибка загрузки треков:", error);
    }
  }

  private async loadFavorites(): Promise<void> {
    try {
      const loadedTracks = await this.handlers.loadFavorites();
      this.favoriteTracks = loadedTracks;
      console.log("loadFavorites: загружено треков:", this.favoriteTracks.length);
      console.log("loadFavorites: ID треков:", this.favoriteTracks.map(t => t.id));
      this.updateFavoriteStates();
      const currentRoute = this.routes.getCurrentRoute();
      if (currentRoute === Route.FAVORITES) {
        console.log("loadFavorites: обновляем страницу избранного с", this.favoriteTracks.length, "треками");
        this.favouritePage.setTracks(this.favoriteTracks);
      }
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      console.error("loadFavorites: ошибка:", errorMessage);
      if (errorMessage.includes("403") || errorMessage.includes("401") || errorMessage.includes("токен")) {
        console.warn("Ошибка загрузки избранного (возможно, токен истек):", errorMessage);
      }
      this.favoriteTracks = [];
      this.updateFavoriteStates();
      const currentRoute = this.routes.getCurrentRoute();
      if (currentRoute === Route.FAVORITES) {
        this.favouritePage.setTracks(this.favoriteTracks);
      }
    }
  }

  private updateFavoriteStates(): void {
    const favoriteIds = this.favoriteTracks.map((t) => t.id);
    console.log("updateFavoriteStates: ID избранных:", favoriteIds);
    this.mainPage.setFavoriteIds(favoriteIds);
    this.audioPlayer.setFavoriteIds(favoriteIds);
    this.search.setFavoriteIds(favoriteIds);
    this.favouritePage.setFavoriteIds(favoriteIds);
  }

  /**
   * Открывает панель настроек аккаунта (для зарегистрированного пользователя).
   * Здесь можно изменить имя профиля и выйти из аккаунта.
   */
  private openAccountSettings(username: string | null): void {
    // Если панель уже открыта — сначала удаляем её
    const existingOverlay = document.querySelector(".account-settings-overlay");
    if (existingOverlay && existingOverlay.parentNode) {
      existingOverlay.parentNode.removeChild(existingOverlay);
    }

    const overlay = document.createElement("div");
    overlay.className = "account-settings-overlay";

    const panel = document.createElement("div");
    panel.className = "account-settings-panel";

    const title = document.createElement("h2");
    title.className = "account-settings-title";
    title.textContent = "Настройки аккаунта";

    const nameBlock = document.createElement("div");
    nameBlock.className = "account-settings-name-block";

    const nameLabel = document.createElement("label");
    nameLabel.className = "account-settings-label";
    nameLabel.textContent = "Имя профиля";

    const nameInput = document.createElement("input");
    nameInput.className = "account-settings-input";
    nameInput.type = "text";
    nameInput.value = username || "";
    nameInput.placeholder = "Введите имя";

    nameBlock.appendChild(nameLabel);
    nameBlock.appendChild(nameInput);

    // Блок выбора цвета имени (учебная настройка, без сохранения на сервер)
    const colorBlock = document.createElement("div");
    colorBlock.className = "account-settings-name-block";

    const colorLabel = document.createElement("label");
    colorLabel.className = "account-settings-label";
    colorLabel.textContent = "Цвет имени";

    const colorRow = document.createElement("div");
    colorRow.className = "account-settings-color-row";

    type NamedColor = { name: string; value: string };
    const colors: NamedColor[] = [
      { name: "По умолчанию", value: "#11253D" },
      { name: "Оранжевый", value: "#FC6D3E" },
      { name: "Фиолетовый", value: "#667eea" },
      { name: "Серый", value: "#666666" },
    ];

    colors.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "account-settings-color-swatch";
      btn.style.backgroundColor = c.value;
      btn.title = c.name;

      btn.addEventListener("click", () => {
        const headerUsername = document.querySelector(".header-username") as HTMLElement | null;
        const desktopUsername = document.querySelector(".desktop-username") as HTMLElement | null;
        if (headerUsername) {
          headerUsername.style.color = c.value;
        }
        if (desktopUsername) {
          desktopUsername.style.color = c.value;
        }
      });

      colorRow.appendChild(btn);
    });

    colorBlock.appendChild(colorLabel);
    colorBlock.appendChild(colorRow);

    // Блок для загрузки фото (учебный, картинка хранится только в текущей сессии)
    const photoBlock = document.createElement("div");
    photoBlock.className = "account-settings-name-block";

    const photoLabel = document.createElement("label");
    photoLabel.className = "account-settings-label";
    photoLabel.textContent = "Фото профиля";

    const photoInput = document.createElement("input");
    photoInput.type = "file";
    photoInput.accept = "image/*";
    photoInput.className = "account-settings-input account-settings-input-file";

    photoInput.addEventListener("change", (event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files && target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const url = reader.result as string;
        const headerAvatar = document.querySelector(".header-avatar") as HTMLElement | null;
        const desktopAvatar = document.querySelector(".desktop-user-avatar") as HTMLElement | null;

        const applyAvatar = (el: HTMLElement | null) => {
          if (!el) return;
          el.style.backgroundImage = `url(${url})`;
          el.style.backgroundSize = "cover";
          el.style.backgroundPosition = "center";
          el.style.color = "transparent"; // скрываем букву
        };

        applyAvatar(headerAvatar);
        applyAvatar(desktopAvatar);
      };
      reader.readAsDataURL(file);
    });

    photoBlock.appendChild(photoLabel);
    photoBlock.appendChild(photoInput);

    const actions = document.createElement("div");
    actions.className = "account-settings-actions";

    const saveButton = document.createElement("button");
    saveButton.className = "account-settings-button primary";
    saveButton.textContent = "Сохранить имя";
    saveButton.addEventListener("click", () => {
      const newName = nameInput.value.trim();
      if (!newName) {
        return;
      }

      localStorageClass.saveUsername(newName);
      // Обновляем имя в шапке (мобильной)
      this.header.setUsername(newName);

      // Обновляем имя и инициал в десктопной панели
      const desktopUsername = document.querySelector(".desktop-username");
      const desktopAvatar = document.querySelector(".desktop-user-avatar");
      if (desktopUsername) {
        desktopUsername.textContent = newName;
      }
      if (desktopAvatar) {
        desktopAvatar.textContent = newName.charAt(0).toUpperCase();
      }

      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });

    const logoutButton = document.createElement("button");
    logoutButton.className = "account-settings-button danger";
    logoutButton.textContent = "Выйти из аккаунта";
    logoutButton.addEventListener("click", () => {
      this.handlers.handleLogout();
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
      this.routes.navigate(Route.AUTH);
    });

    const closeButton = document.createElement("button");
    closeButton.className = "account-settings-button secondary";
    closeButton.textContent = "Закрыть";
    closeButton.addEventListener("click", () => {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });

    actions.appendChild(saveButton);
    actions.appendChild(logoutButton);
    actions.appendChild(closeButton);

    panel.appendChild(title);
    panel.appendChild(nameBlock);
    panel.appendChild(colorBlock);
    panel.appendChild(photoBlock);
    panel.appendChild(actions);

    overlay.appendChild(panel);

    // Закрытие по клику на подложку
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });

    document.body.appendChild(overlay);
  }

  private render(route: Route): void {
    this.appContainer.innerHTML = "";
    
    // Удаляем старый плеер из body, если есть
    const oldPlayer = document.querySelector(".audio-player");
    if (oldPlayer && oldPlayer.parentNode) {
      oldPlayer.parentNode.removeChild(oldPlayer);
    }

    if (route === Route.AUTH) {
      this.appContainer.appendChild(this.authPage.getElement());
    } else {
      const isDesktop = window.innerWidth >= 1440;
      const username = localStorageClass.getUsername();

      if (isDesktop) {
        this.renderDesktop(route, username);
      } else {
        this.renderMobile(route, username);
      }
    }
  }

  private renderDesktop(route: Route, username: string | null): void {
    // Боковая панель
    if (route === Route.MAIN) {
      this.sidebar.setCurrentRoute("/");
    } else if (route === Route.FAVORITES) {
      this.sidebar.setCurrentRoute("/favorites");
    }
    this.appContainer.appendChild(this.sidebar.getElement());

    // Обертка для основного контента и плеера
    const contentWrapper = document.createElement("div");
    contentWrapper.className = "desktop-content-wrapper";

    // Основной контент
    const mainContent = document.createElement("div");
    mainContent.className = "desktop-main-content";

    // Верхняя панель
    const topBar = document.createElement("div");
    topBar.className = "desktop-top-bar";

    // Поиск
    this.search.setOnSearch((query) => {
      // Поиск треков по названию и артисту
      const filteredTracks = this.tracks.filter((track) => {
        const searchQuery = query.toLowerCase();
        return (
          track.title.toLowerCase().includes(searchQuery) ||
          track.artist.toLowerCase().includes(searchQuery)
        );
      });
      this.search.showResults(filteredTracks);
    });

    this.search.setOnTrackClick((track) => {
      this.audioPlayer.playTrack(track);
    });

    this.search.setOnFavoriteClick(async (trackId) => {
      const isFavorite = this.favoriteTracks.some((t) => t.id === trackId);
      console.log("Добавление в избранное из поиска:", trackId, "Уже в избранном:", isFavorite);
      try {
        await this.handlers.toggleFavorite(trackId, isFavorite);
        await this.loadFavorites();
        this.updateFavoriteStates();
        this.search.refreshResults();
        } catch (error: unknown) {
          alert(getErrorMessage(error));
      }
    });
    topBar.appendChild(this.search.getElement());

    // Пользователь
    const userInfo = document.createElement("div");
    userInfo.className = "desktop-user-info";
    
    const avatar = document.createElement("div");
    avatar.className = "desktop-user-avatar";
    if (username) {
      avatar.textContent = username.charAt(0).toUpperCase();
    } else {
      avatar.textContent = "?";
    }
    
    const usernameEl = document.createElement("div");
    usernameEl.className = "desktop-username";
    usernameEl.textContent = username || "Пользователь";
    
    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.classList.add("desktop-user-arrow");
    arrow.setAttribute("width", "6");
    arrow.setAttribute("height", "10");
    arrow.innerHTML = '<use href="img/sprite.svg#icon-arrow-right"></use>';

    userInfo.appendChild(avatar);
    userInfo.appendChild(usernameEl);
    userInfo.appendChild(arrow);

    // При клике по блоку пользователя открываем настройки аккаунта
    userInfo.addEventListener("click", () => {
      this.openAccountSettings(username);
    });
    topBar.appendChild(userInfo);

    mainContent.appendChild(topBar);

    // Контент страницы
    if (route === Route.MAIN) {
      mainContent.appendChild(this.mainPage.getElement());
      this.mainPage.setTracks(this.tracks);
    } else if (route === Route.FAVORITES) {
      mainContent.appendChild(this.favouritePage.getElement());
      this.favouritePage.setTracks(this.favoriteTracks);
    }

    contentWrapper.appendChild(mainContent);

    this.appContainer.appendChild(contentWrapper);

    // Плеер добавляем в body для полной ширины viewport
    document.body.appendChild(this.audioPlayer.getElement());
  }

  private renderMobile(route: Route, username: string | null): void {
    this.header.setUsername(username);
    const headerElement = this.header.getElement();
    this.appContainer.appendChild(headerElement);

    // Клик по аватару и имени в мобильном хедере открывает те же настройки аккаунта,
    // что и оранжевая стрелка на десктопе
    const mobileUserInfo = headerElement.querySelector(".header-user-info") as HTMLElement | null;
    if (mobileUserInfo) {
      mobileUserInfo.onclick = () => {
        this.openAccountSettings(username);
      };
    }
    
    // Обновляем активную кнопку навигации
    if (route === Route.MAIN) {
      this.navigation.setCurrentRoute("/");
    } else if (route === Route.FAVORITES) {
      this.navigation.setCurrentRoute("/favorites");
    }
    this.appContainer.appendChild(this.navigation.getElement());

    if (route === Route.MAIN) {
      this.appContainer.appendChild(this.mainPage.getElement());
      this.mainPage.setTracks(this.tracks);
    } else if (route === Route.FAVORITES) {
      this.appContainer.appendChild(this.favouritePage.getElement());
      this.favouritePage.setTracks(this.favoriteTracks);
    }
    
    // Плеер добавляем в body для полной ширины viewport
    document.body.appendChild(this.audioPlayer.getElement());
  }

  private async init(): Promise<void> {
    this.routes.init();

    // Обработчик изменения размера окна
    window.addEventListener("resize", () => {
      const currentRoute = this.routes.getCurrentRoute();
      if (currentRoute !== Route.AUTH) {
        this.render(currentRoute);
        // Перерисовываем страницы при изменении размера
        if (currentRoute === Route.MAIN) {
          this.mainPage.setTracks(this.tracks);
        } else if (currentRoute === Route.FAVORITES) {
          this.favouritePage.setTracks(this.favoriteTracks);
        }
      }
    });

    const token = localStorageClass.getToken();
    console.log("AppController: токен из localStorage:", token ? "найден" : "не найден");
    if (token) {
      requestsClass.setToken(token);
      console.log("AppController: токен установлен в requestsClass");
      await this.loadData();
      const path = window.location.pathname;
      if (path === Route.FAVORITES) {
        this.routes.navigate(Route.FAVORITES);
      } else {
        this.routes.navigate(Route.MAIN);
      }
    } else {
      this.routes.navigate(Route.AUTH);
    }
  }
}

new AppController();

