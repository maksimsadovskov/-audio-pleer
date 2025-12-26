import { DOMGenerator } from "../../services/DOMgenerator";

export class Header {
  private container: HTMLElement;
  private onLogout?: () => void;
  private onNavigate?: (route: string) => void;

  constructor() {
    this.container = DOMGenerator.createElement("header", "app-header");
    this.render();
  }

  setOnLogout(handler: () => void): void {
    this.onLogout = handler;
  }

  setOnNavigate(handler: (route: string) => void): void {
    this.onNavigate = handler;
  }

  setUsername(username: string | null): void {
    const usernameElement = this.container.querySelector(".header-username");
    const avatarElement = this.container.querySelector(".header-avatar");
    
    if (usernameElement) {
      usernameElement.textContent = username || "";
    }
    
    if (avatarElement && username) {
      // Получаем первую букву username для аватара
      const initial = username.charAt(0).toUpperCase();
      avatarElement.textContent = initial;
    } else if (avatarElement) {
      avatarElement.textContent = "";
    }
  }

  private updateLogo(): void {
    const logoImg = this.container.querySelector(".header-logo") as HTMLImageElement;
    if (!logoImg) {
      console.error("Элемент логотипа не найден!");
      return;
    }
    
    const isDesktop = window.innerWidth >= 1440;
    
    // Максимально простой путь - используем относительный путь от текущей страницы
    const logoPath = isDesktop ? "img/logo.png" : "img/logo-mobile.png";
    const logo2xPath = isDesktop ? "img/logo@2x.png" : "img/logo-mobile@2x.png";
    
    console.log(`🔍 Загрузка логотипа: ${logoPath}`);
    
    // Устанавливаем обработчики
    logoImg.onload = () => {
      console.log(`✅ Логотип загружен: ${logoImg.src}`);
      logoImg.style.display = "block";
      const fallback = this.container.querySelector(".header-logo-fallback");
      if (fallback) {
        fallback.remove();
      }
    };
    
    logoImg.onerror = () => {
      console.error(`❌ Ошибка загрузки: ${logoPath}, пробуем абсолютный путь`);
      // Пробуем абсолютный путь
      const absPath = isDesktop ? "/img/logo.png" : "/img/logo-mobile.png";
      logoImg.src = absPath;
      logoImg.onerror = () => {
        console.error("❌ Абсолютный путь тоже не сработал, показываем fallback");
        logoImg.style.display = "none";
        const fallback = this.container.querySelector(".header-logo-fallback");
        if (!fallback) {
          const fallbackText = DOMGenerator.createElement("div", "header-logo-fallback", "🎵 Аудиоплеер");
          const container = this.container.querySelector(".header-logo-container");
          if (container) {
            container.appendChild(fallbackText);
          }
        }
      };
    };
    
    // Устанавливаем src
    logoImg.src = logoPath;
    logoImg.srcset = `${logoPath} 1x, ${logo2xPath} 2x`;
  }

  private render(): void {
    this.container.innerHTML = "";

    // Логотип с изображением
    const logoContainer = DOMGenerator.createContainer("header-logo-container");
    const logoImg = DOMGenerator.createElement("img", "header-logo") as HTMLImageElement;
    logoImg.alt = "Логотип";
    
    const isDesktop = window.innerWidth >= 1440;
    const logoPath = isDesktop ? "/img/logo.png" : "/img/logo-mobile.png";
    const logo2xPath = isDesktop ? "/img/logo@2x.png" : "/img/logo-mobile@2x.png";
    
    logoImg.src = logoPath;
    logoImg.srcset = `${logoPath} 1x, ${logo2xPath} 2x`;
    logoImg.style.display = "block";
    logoImg.style.width = "auto";
    logoImg.style.height = "30px";
    
    logoImg.onerror = () => {
      const fallback = DOMGenerator.createElement("div", "header-logo-fallback", "🎵 Аудиоплеер");
        logoImg.style.display = "none";
      if (!logoContainer.querySelector(".header-logo-fallback")) {
        logoContainer.appendChild(fallback);
      }
    };
    
    logoContainer.appendChild(logoImg);
    
    // Обновляем логотип при изменении размера окна
    let resizeTimeout: number;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        const isDesktop = window.innerWidth >= 1440;
        const logoPath = isDesktop ? "img/logo.png" : "img/logo-mobile.png";
        logoImg.src = logoPath;
      }, 100);
    });
    
    // Правая часть: аватар + username
    const userInfo = DOMGenerator.createContainer("header-user-info");
    
    const avatar = DOMGenerator.createElement("div", "header-avatar");
    
    const username = DOMGenerator.createElement("div", "header-username", "");
    
    userInfo.appendChild(avatar);
    userInfo.appendChild(username);

    this.container.appendChild(logoContainer);
    this.container.appendChild(userInfo);
  }

  getElement(): HTMLElement {
    return this.container;
  }
}

