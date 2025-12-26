import { DOMGenerator } from "../../services/DOMgenerator";

export class Sidebar {
  private container: HTMLDivElement;
  private onNavigate?: (route: string) => void;
  private currentRoute: string = "/";

  constructor() {
    this.container = DOMGenerator.createContainer("sidebar");
  }

  setCurrentRoute(route: string): void {
    this.currentRoute = route;
    this.updateActiveButton();
  }

  setOnNavigate(handler: (route: string) => void): void {
    this.onNavigate = handler;
  }

  private updateActiveButton(): void {
    const buttons = this.container.querySelectorAll(".sidebar-nav-item");
    buttons.forEach((button) => {
      const route = button.getAttribute("data-route");
      if (route === this.currentRoute) {
        button.classList.add("active");
      } else {
        button.classList.remove("active");
      }
    });
  }

  private render(): void {
    this.container.innerHTML = "";

    // Логотип 289x69
    const logoContainer = DOMGenerator.createContainer("sidebar-logo");
    const logoImg = DOMGenerator.createElement("img", "sidebar-logo-img") as HTMLImageElement;
    logoImg.src = "img/logo.png";
    logoImg.alt = "Логотип";
    logoImg.style.width = "289px";
    logoImg.style.height = "69px";
    logoContainer.appendChild(logoImg);

    // Блок навигации с фоном #F5F5F5, отступ 46px от логотипа
    const navContainer = DOMGenerator.createContainer("sidebar-nav");
    
    // Избранное - на 12px от SVG нот
    const favoritesItem = DOMGenerator.createContainer("sidebar-nav-item");
    favoritesItem.setAttribute("data-route", "/favorites");
    
    const favoritesIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    favoritesIcon.classList.add("sidebar-nav-icon");
    favoritesIcon.innerHTML = '<use href="img/sprite.svg#icon-music-notes"></use>';
    favoritesIcon.setAttribute("width", "32");
    favoritesIcon.setAttribute("height", "32");
    
    const favoritesText = DOMGenerator.createElement("span", "sidebar-nav-text", "Избранное");
    
    favoritesItem.appendChild(favoritesIcon);
    favoritesItem.appendChild(favoritesText);
    
    if (this.currentRoute === "/favorites") {
      favoritesItem.classList.add("active");
    }
    
    favoritesItem.addEventListener("click", () => {
      if (this.onNavigate) {
        this.onNavigate("/favorites");
      }
    });

    // Аудиокомпозиции - на 30px ниже
    const tracksItem = DOMGenerator.createContainer("sidebar-nav-item");
    tracksItem.setAttribute("data-route", "/");
    
    const tracksIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    tracksIcon.classList.add("sidebar-nav-icon");
    tracksIcon.innerHTML = '<use href="img/sprite.svg#icon-music-notes"></use>';
    tracksIcon.setAttribute("width", "32");
    tracksIcon.setAttribute("height", "32");
    
    const tracksText = DOMGenerator.createElement("span", "sidebar-nav-text", "Аудиокомпозиции");
    
    tracksItem.appendChild(tracksIcon);
    tracksItem.appendChild(tracksText);
    
    if (this.currentRoute === "/") {
      tracksItem.classList.add("active");
    }
    
    tracksItem.addEventListener("click", () => {
      if (this.onNavigate) {
        this.onNavigate("/");
      }
    });

    navContainer.appendChild(favoritesItem);
    navContainer.appendChild(tracksItem);

    this.container.appendChild(logoContainer);
    this.container.appendChild(navContainer);
  }

  getElement(): HTMLDivElement {
    if (this.container.children.length === 0) {
      this.render();
    }
    return this.container;
  }
}

