import { DOMGenerator } from "../../services/DOMgenerator";

export class Navigation {
  private container: HTMLDivElement;
  private onNavigate?: (route: string) => void;
  private currentRoute: string = "/";

  constructor() {
    this.container = DOMGenerator.createContainer("navigation");
    this.render();
  }

  setOnNavigate(handler: (route: string) => void): void {
    this.onNavigate = handler;
  }

  setCurrentRoute(route: string): void {
    this.currentRoute = route;
    this.updateButtons();
  }

  private updateButtons(): void {
    const tracksButton = this.container.querySelector(".nav-button-tracks");
    const favoritesButton = this.container.querySelector(".nav-button-favorites");

    if (tracksButton) {
      if (this.currentRoute === "/") {
        tracksButton.classList.add("active");
      } else {
        tracksButton.classList.remove("active");
      }
    }

    if (favoritesButton) {
      if (this.currentRoute === "/favorites") {
        favoritesButton.classList.add("active");
      } else {
        favoritesButton.classList.remove("active");
      }
    }
  }

  private render(): void {
    this.container.innerHTML = "";

    // Кнопка "Аудиокомпозиции"
    const tracksButton = DOMGenerator.createContainer("nav-button nav-button-tracks");
    const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    playIcon.classList.add("nav-button-icon");
    playIcon.innerHTML = '<use href="img/sprite.svg#icon-play"></use>';
    playIcon.setAttribute("width", "24");
    playIcon.setAttribute("height", "24");

    const tracksText = DOMGenerator.createElement("span", "nav-button-text", "Аудиокомпозиции");

    tracksButton.appendChild(playIcon);
    tracksButton.appendChild(tracksText);

    tracksButton.addEventListener("click", () => {
      if (this.onNavigate) {
        this.onNavigate("/");
      }
    });

    // Кнопка "Избранное"
    const favoritesButton = DOMGenerator.createContainer("nav-button nav-button-favorites");
    const favoritesText = DOMGenerator.createElement("span", "nav-button-text", "Избранное");

    favoritesButton.appendChild(favoritesText);

    favoritesButton.addEventListener("click", () => {
      if (this.onNavigate) {
        this.onNavigate("/favorites");
      }
    });

    this.container.appendChild(tracksButton);
    this.container.appendChild(favoritesButton);

    this.updateButtons();
  }

  getElement(): HTMLDivElement {
    return this.container;
  }
}

