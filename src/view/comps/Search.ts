import { DOMGenerator } from "../../services/DOMgenerator";
import { Track } from "../../types";

export class Search {
  private container: HTMLDivElement;
  private searchInput: HTMLInputElement | null = null;
  private dropdown: HTMLDivElement | null = null;
  private onSearch?: (query: string) => void;
  private onTrackClick?: (track: Track) => void;
  private onFavoriteClick?: (trackId: number) => void;
  private favoriteIds: number[] = [];

  constructor() {
    this.container = DOMGenerator.createContainer("search-container");
  }

  setOnSearch(handler: (query: string) => void): void {
    this.onSearch = handler;
  }

  setOnTrackClick(handler: (track: Track) => void): void {
    this.onTrackClick = handler;
  }

  setOnFavoriteClick(handler: (trackId: number) => void): void {
    this.onFavoriteClick = handler;
  }

  setFavoriteIds(ids: number[]): void {
    this.favoriteIds = ids;
    this.updateDropdownFavorites();
  }

  refreshResults(): void {
    // Обновляем результаты поиска, если они отображаются
    if (this.searchInput && this.searchInput.value.trim().length > 0) {
      // Перерисовываем результаты с обновленными сердечками
      const query = this.searchInput.value.trim();
      if (this.onSearch) {
        this.onSearch(query);
      }
    }
  }

  showResults(tracks: Track[]): void {
    if (!this.dropdown) return;
    
    this.dropdown.innerHTML = "";
    
    if (tracks.length === 0) {
      const emptyMessage = DOMGenerator.createElement("div", "search-dropdown-empty", "Ничего не найдено");
      this.dropdown.appendChild(emptyMessage);
      return;
    }

    // Показываем максимум 4 результата
    const limitedTracks = tracks.slice(0, 4);
    
    limitedTracks.forEach((track) => {
      const resultItem = DOMGenerator.createContainer("search-result-item");
      resultItem.setAttribute("data-track-id", track.id.toString());
      
      const trackInfo = DOMGenerator.createContainer("search-result-info");
      const title = DOMGenerator.createElement("div", "search-result-title", track.title);
      const artist = DOMGenerator.createElement("div", "search-result-artist", track.artist);
      
      trackInfo.appendChild(title);
      trackInfo.appendChild(artist);
      
      const favoriteButton = DOMGenerator.createContainer("search-result-favorite");
      const isFavorite = this.favoriteIds.includes(track.id);
      if (isFavorite) {
        favoriteButton.classList.add("active");
      }
      
      const heartIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      heartIcon.classList.add("heart-icon");
      heartIcon.setAttribute("viewBox", "0 0 24 24");
      heartIcon.setAttribute("width", "20");
      heartIcon.setAttribute("height", "20");
      heartIcon.innerHTML = '<use href="img/sprite.svg#icon-heart"></use>';
      
      favoriteButton.appendChild(heartIcon);
      favoriteButton.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (this.onFavoriteClick) {
          this.onFavoriteClick(track.id);
        }
      });
      
      resultItem.appendChild(trackInfo);
      resultItem.appendChild(favoriteButton);
      
      resultItem.addEventListener("click", (e) => {
        // Не запускаем трек, если кликнули на сердечко
        if ((e.target as HTMLElement).closest(".search-result-favorite")) {
          return;
        }
        if (this.onTrackClick) {
          this.onTrackClick(track);
        }
        this.hideDropdown();
      });
      
      if (this.dropdown) {
      this.dropdown.appendChild(resultItem);
      }
    });
  }

  showDropdown(): void {
    if (this.dropdown) {
      this.dropdown.style.display = "block";
    }
  }

  hideDropdown(): void {
    if (this.dropdown) {
      this.dropdown.style.display = "none";
    }
    if (this.searchInput) {
      this.searchInput.blur();
    }
  }

  private updateDropdownFavorites(): void {
    if (!this.dropdown) return;
    const favoriteButtons = this.dropdown.querySelectorAll(".search-result-favorite");
    favoriteButtons.forEach((button) => {
      const resultItem = button.closest(".search-result-item");
      if (resultItem) {
        const trackId = parseInt(resultItem.getAttribute("data-track-id") || "0");
        const isFavorite = this.favoriteIds.includes(trackId);
        console.log("Обновление сердечка в поиске. Трек:", trackId, "В избранном:", isFavorite);
        if (isFavorite) {
          button.classList.add("active");
        } else {
          button.classList.remove("active");
        }
      }
    });
  }

  private render(): void {
    this.container.innerHTML = "";

    const searchInput = DOMGenerator.createElement("input", "search-input") as HTMLInputElement;
    searchInput.type = "text";
    searchInput.placeholder = "Что будем искать?";
    this.searchInput = searchInput;
    
    const searchIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    searchIcon.classList.add("search-icon");
    searchIcon.innerHTML = '<use href="img/sprite.svg#icon-search"></use>';
    searchIcon.setAttribute("width", "24");
    searchIcon.setAttribute("height", "24");

    const searchWrapper = DOMGenerator.createContainer("search-wrapper");
    searchWrapper.appendChild(searchIcon);
    searchWrapper.appendChild(searchInput);
    
    // При клике на весь контейнер поиска фокусируем поле ввода
    searchWrapper.addEventListener("click", (e) => {
      // Если клик не на поле ввода, фокусируем его
      if (e.target !== searchInput) {
        e.preventDefault();
        if (this.searchInput) {
          this.searchInput.focus();
        }
      }
    });

    // Выпадающий список результатов
    const dropdown = DOMGenerator.createContainer("search-dropdown");
    dropdown.style.display = "none";
    this.dropdown = dropdown;

    searchInput.addEventListener("input", (e) => {
      const target = e.target as HTMLInputElement;
      const query = target.value.trim();
      
      if (query.length > 0) {
        if (this.onSearch) {
          this.onSearch(query);
        }
        this.showDropdown();
      } else {
        this.hideDropdown();
      }
    });

    searchInput.addEventListener("focus", () => {
      if (this.searchInput && this.searchInput.value.trim().length > 0) {
        this.showDropdown();
      }
    });

    // Закрытие при клике вне области поиска
    document.addEventListener("click", (e) => {
      if (!this.container.contains(e.target as Node)) {
        this.hideDropdown();
      }
    });

    // Закрытие при нажатии Escape
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.hideDropdown();
      }
    });

    this.container.appendChild(searchWrapper);
    this.container.appendChild(dropdown);
  }

  getElement(): HTMLDivElement {
    if (this.container.children.length === 0) {
      this.render();
    }
    return this.container;
  }
}


