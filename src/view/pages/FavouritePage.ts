import { DOMGenerator } from "../../services/DOMgenerator";
import { Track } from "../../types";

export class FavouritePage {
  private container: HTMLDivElement;
  private tracks: Track[] = [];
  private onTrackClick?: (track: Track) => void;
  private onFavoriteClick?: (trackId: number) => void;
  private favoriteIds: number[] = [];
  private currentPage: number = 1;
  private tracksPerPage: number = 8;

  constructor() {
    this.container = DOMGenerator.createContainer("favourite-page");
  }

  setTracks(tracks: Track[]): void {
    this.tracks = tracks;
    this.currentPage = 1;
    this.render();
    if (this.favoriteIds.length > 0) {
      this.setFavoriteIds(this.favoriteIds);
    }
  }

  setCurrentPage(page: number): void {
    this.currentPage = page;
    this.render();
    if (this.favoriteIds.length > 0) {
      this.setFavoriteIds(this.favoriteIds);
    }
  }

  setOnTrackClick(handler: (track: Track) => void): void {
    this.onTrackClick = handler;
  }

  setOnFavoriteClick(handler: (trackId: number) => void): void {
    this.onFavoriteClick = handler;
  }


  setFavoriteIds(ids: number[]): void {
    this.favoriteIds = ids;
    const isDesktop = window.innerWidth >= 1440;
    
    if (isDesktop) {
      const startIndex = (this.currentPage - 1) * this.tracksPerPage;
      const endIndex = startIndex + this.tracksPerPage;
      const tracksToShow = this.tracks.slice(startIndex, endIndex);
      
      tracksToShow.forEach((track) => {
        const row = this.container.querySelector(`tr[data-track-id="${track.id}"]`) as HTMLElement;
        if (row) {
          const favoriteButton = row.querySelector(".track-favorite-button") as HTMLElement;
          if (favoriteButton) {
            const isFavorite = ids.includes(track.id);
            if (isFavorite) {
              favoriteButton.classList.add("active");
            } else {
              favoriteButton.classList.remove("active");
            }
          }
        }
      });
    } else {
      this.tracks.forEach((track) => {
        const trackItem = this.container.querySelector(`[data-track-id="${track.id}"]`) as HTMLElement;
        if (trackItem) {
          const favoriteButton = trackItem.querySelector(".track-favorite-button") as HTMLElement;
          if (favoriteButton) {
            const isFavorite = ids.includes(track.id);
            if (isFavorite) {
              favoriteButton.classList.add("active");
            } else {
              favoriteButton.classList.remove("active");
            }
          }
        }
      });
    }
  }

  private formatDuration(seconds: number): string {
    const mins = Math.floor(seconds);
    const secs = Math.floor((seconds - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  private render(): void {
    this.container.innerHTML = "";

    const isDesktop = window.innerWidth >= 1440;

    if (isDesktop) {
      this.renderDesktop();
    } else {
      this.renderMobile();
    }
  }

  private renderDesktop(): void {
    const header = DOMGenerator.createElement("h1", "page-title", "Избранное");
    this.container.appendChild(header);

    if (this.tracks.length === 0) {
      const emptyMessage = DOMGenerator.createElement(
        "div",
        "empty-message",
        "У вас пока нет избранных треков"
      );
      this.container.appendChild(emptyMessage);
      return;
    }

    const tableContainer = DOMGenerator.createContainer("desktop-tracks-table");
    const table = DOMGenerator.createElement("table", "tracks-table") as HTMLTableElement;

    const thead = DOMGenerator.createElement("thead", "tracks-table-header") as HTMLTableSectionElement;
    const headerRow = DOMGenerator.createElement("tr") as HTMLTableRowElement;

    const headers = [
      { text: "", iconId: "icon-number", width: "40px" },
      { text: "Название", iconId: null, width: "434px" },
      { text: "АЛЬБОМ", iconId: null, width: "262px" },
      { text: "", iconId: "icon-calendar", width: "195px" },
      { text: "", iconId: null, width: "44px" },
      { text: "", iconId: "icon-clock", width: "56px" },
      { text: "", iconId: null, width: "43px" }
    ];

    headers.forEach((header) => {
      const th = DOMGenerator.createElement("th") as HTMLTableCellElement;
      if (header.iconId) {
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.innerHTML = `<use href="img/sprite.svg#${header.iconId}"></use>`;
        icon.setAttribute("width", header.iconId === "icon-number" ? "11" : "16");
        icon.setAttribute("height", header.iconId === "icon-number" ? "9" : "16");
        th.appendChild(icon);
      } else if (header.text) {
        th.textContent = header.text;
      }
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = DOMGenerator.createElement("tbody") as HTMLTableSectionElement;

    const startIndex = (this.currentPage - 1) * this.tracksPerPage;
    const endIndex = startIndex + this.tracksPerPage;
    const tracksToShow = this.tracks.slice(startIndex, endIndex);

    tracksToShow.forEach((track, index) => {
      const globalIndex = startIndex + index;
      const row = DOMGenerator.createElement("tr", "tracks-table-row") as HTMLTableRowElement;
      row.setAttribute("data-track-id", track.id.toString());
      
      const numCell = DOMGenerator.createElement("td", "track-table-number") as HTMLTableCellElement;
      numCell.textContent = (globalIndex + 1).toString();
      row.appendChild(numCell);

      const titleCell = DOMGenerator.createElement("td") as HTMLTableCellElement;
      const titleWrapper = DOMGenerator.createContainer("track-table-title-wrapper");
      
      const poster = DOMGenerator.createContainer("track-table-poster");
      if (track.poster) {
        const posterImg = DOMGenerator.createElement("img", "track-poster-img") as HTMLImageElement;
        posterImg.src = track.poster;
        posterImg.alt = `${track.title} - ${track.artist}`;
        posterImg.onerror = () => {
          posterImg.style.display = "none";
          const placeholder = DOMGenerator.createContainer("track-poster-placeholder");
          placeholder.textContent = "🎵";
          poster.appendChild(placeholder);
        };
        poster.appendChild(posterImg);
      } else {
        const placeholder = DOMGenerator.createContainer("track-poster-placeholder");
        placeholder.textContent = "🎵";
        poster.appendChild(placeholder);
      }
      
      const titleInfo = DOMGenerator.createContainer("track-table-title-info");
      const title = DOMGenerator.createElement("div", "track-table-title", track.title);
      const artist = DOMGenerator.createElement("div", "track-table-artist", track.artist);
      titleInfo.appendChild(title);
      titleInfo.appendChild(artist);
      
      titleWrapper.appendChild(poster);
      titleWrapper.appendChild(titleInfo);
      titleCell.appendChild(titleWrapper);
      row.appendChild(titleCell);

      const albumCell = DOMGenerator.createElement("td", "track-table-album") as HTMLTableCellElement;
      albumCell.textContent = track.artist;
      row.appendChild(albumCell);

      const dateCell = DOMGenerator.createElement("td", "track-table-date") as HTMLTableCellElement;
      const dateText = DOMGenerator.createElement("span", "", "6 дней назад");
      dateCell.appendChild(dateText);
      row.appendChild(dateCell);

      const favoriteCell = DOMGenerator.createElement("td", "track-table-favorite") as HTMLTableCellElement;
      const favoriteButton = DOMGenerator.createContainer("track-favorite-button");
      const heartIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      heartIcon.classList.add("heart-icon");
      heartIcon.setAttribute("viewBox", "0 0 24 24");
      heartIcon.setAttribute("width", "24");
      heartIcon.setAttribute("height", "24");
      heartIcon.innerHTML = '<use href="img/sprite.svg#icon-heart"></use>';
      if (this.favoriteIds.includes(track.id)) {
        favoriteButton.classList.add("active");
      }
      favoriteButton.appendChild(heartIcon);
      favoriteButton.addEventListener("click", () => {
        if (this.onFavoriteClick) {
          this.onFavoriteClick(track.id);
        }
      });
      favoriteCell.appendChild(favoriteButton);
      row.appendChild(favoriteCell);

      const durationCell = DOMGenerator.createElement("td", "track-table-duration") as HTMLTableCellElement;
      durationCell.textContent = this.formatDuration(track.duration);
      row.appendChild(durationCell);

      const moreCell = DOMGenerator.createElement("td", "track-table-more") as HTMLTableCellElement;
      const moreButton = DOMGenerator.createContainer("track-more-button");
      const moreIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      moreIcon.classList.add("more-icon");
      moreIcon.setAttribute("viewBox", "0 0 24 24");
      moreIcon.setAttribute("width", "24");
      moreIcon.setAttribute("height", "24");
      moreIcon.innerHTML = '<use href="img/sprite.svg#icon-more-dots"></use>';
      moreButton.appendChild(moreIcon);
      moreButton.addEventListener("click", (event) => {
        event.stopPropagation();
        this.openTrackActions(track);
      });
      moreCell.appendChild(moreButton);
      row.appendChild(moreCell);

      row.addEventListener("click", () => {
        if (this.onTrackClick) {
          this.onTrackClick(track);
        }
      });

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    tableContainer.appendChild(table);
    this.container.appendChild(tableContainer);

    const totalPages = Math.ceil(this.tracks.length / this.tracksPerPage);
    if (totalPages > 1) {
      const pagination = DOMGenerator.createContainer("desktop-pagination");
      
      if (this.currentPage > 1) {
        const prevButton = DOMGenerator.createButton(
          "←",
          "pagination-button",
          () => {
            this.setCurrentPage(this.currentPage - 1);
          }
        );
        prevButton.classList.add("pagination-prev");
        pagination.appendChild(prevButton);
      }

      for (let i = 1; i <= totalPages; i++) {
        const pageButton = DOMGenerator.createButton(
          i.toString(),
          "pagination-button",
          () => {
            this.setCurrentPage(i);
          }
        );
        if (i === this.currentPage) {
          pageButton.classList.add("active");
        }
        pagination.appendChild(pageButton);
      }

      if (this.currentPage < totalPages) {
        const nextButton = DOMGenerator.createButton(
          "→",
          "pagination-button",
          () => {
            this.setCurrentPage(this.currentPage + 1);
          }
        );
        nextButton.classList.add("pagination-next");
        pagination.appendChild(nextButton);
      }

      this.container.appendChild(pagination);
    }
  }

  private renderMobile(): void {
    const header = DOMGenerator.createElement("h1", "page-title", "Избранное");
    this.container.appendChild(header);

    if (this.tracks.length === 0) {
      const emptyMessage = DOMGenerator.createElement(
        "div",
        "empty-message",
        "У вас пока нет избранных треков"
      );
      this.container.appendChild(emptyMessage);
      return;
    }

    const tracksList = DOMGenerator.createContainer("tracks-list");

    this.tracks.forEach((track) => {
      const trackItem = DOMGenerator.createContainer("track-item");
      trackItem.setAttribute("data-track-id", track.id.toString());
      
      const trackPoster = DOMGenerator.createContainer("track-poster");
      if (track.poster) {
        const posterImg = DOMGenerator.createElement("img", "track-poster-img") as HTMLImageElement;
        posterImg.src = track.poster;
        posterImg.alt = `${track.title} - ${track.artist}`;
        posterImg.onerror = () => {
          posterImg.style.display = "none";
          const placeholder = DOMGenerator.createContainer("track-poster-placeholder");
          placeholder.textContent = "🎵";
          trackPoster.appendChild(placeholder);
        };
        trackPoster.appendChild(posterImg);
      } else {
        const placeholder = DOMGenerator.createContainer("track-poster-placeholder");
        placeholder.textContent = "🎵";
        trackPoster.appendChild(placeholder);
      }
       trackPoster.addEventListener("click", () => {
         if (this.onTrackClick) {
           this.onTrackClick(track);
         }
       });
      
      const trackInfo = DOMGenerator.createContainer("track-info");
      const title = DOMGenerator.createElement("div", "track-title", track.title);
      const artist = DOMGenerator.createElement("div", "track-artist", track.artist);
      const duration = DOMGenerator.createElement(
        "div",
        "track-duration",
        this.formatDuration(track.duration)
      );

      trackInfo.appendChild(title);
      trackInfo.appendChild(artist);
      trackInfo.appendChild(duration);
      
      trackItem.appendChild(trackPoster);

      const trackActions = DOMGenerator.createContainer("track-actions");
      
      const favoriteButton = DOMGenerator.createContainer("track-favorite-button");
      const isFavorite = this.favoriteIds.includes(track.id);
      if (isFavorite) {
        favoriteButton.classList.add("active");
      }
      
      const heartIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      heartIcon.classList.add("heart-icon");
      heartIcon.setAttribute("viewBox", "0 0 24 24");
      heartIcon.innerHTML = '<use href="img/sprite.svg#icon-heart"></use>';
      
      favoriteButton.appendChild(heartIcon);
      favoriteButton.addEventListener("click", () => {
        if (this.onFavoriteClick) {
          this.onFavoriteClick(track.id);
        }
      });

      const moreButton = DOMGenerator.createContainer("track-more-button");
      const moreIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      moreIcon.classList.add("more-icon");
      moreIcon.setAttribute("viewBox", "0 0 24 24");
      moreIcon.setAttribute("width", "24");
      moreIcon.setAttribute("height", "24");
      moreIcon.innerHTML = '<use href="img/sprite.svg#icon-more-dots"></use>';
      moreButton.appendChild(moreIcon);
      moreButton.addEventListener("click", (event) => {
        event.stopPropagation();
        this.openTrackActions(track);
      });

      trackActions.appendChild(favoriteButton);
      trackActions.appendChild(moreButton);

      trackItem.appendChild(trackInfo);
      trackItem.appendChild(trackActions);
      tracksList.appendChild(trackItem);
    });

    this.container.appendChild(tracksList);
  }

  /**
   * Меню действий по треку (три точки) — такое же, как на главной странице.
   */
  private openTrackActions(track: Track): void {
    const existingOverlay = document.querySelector(".track-actions-overlay");
    if (existingOverlay && existingOverlay.parentNode) {
      existingOverlay.parentNode.removeChild(existingOverlay);
    }

    const overlay = DOMGenerator.createContainer("track-actions-overlay");

    const sheet = DOMGenerator.createContainer("track-actions-sheet");

    const title = DOMGenerator.createElement(
      "div",
      "track-actions-title",
      track.title
    );

    const list = DOMGenerator.createContainer("track-actions-list");

    // 1. Воспроизвести трек
    const playAction = DOMGenerator.createElement(
      "button",
      "track-actions-item",
      "Воспроизвести"
    );
    playAction.addEventListener("click", () => {
      if (this.onTrackClick) {
        this.onTrackClick(track);
      }
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });
    list.appendChild(playAction);

    // 2. Поделиться треком
    const shareAction = DOMGenerator.createElement(
      "button",
      "track-actions-item",
      "Поделиться треком"
    );
    shareAction.addEventListener("click", () => {
      if (navigator.share) {
        navigator
          .share({
            title: track.title,
            text: `${track.title} - ${track.artist}`,
          })
          .catch(() => {
            // пользователь отменил
          });
      } else {
        navigator.clipboard
          .writeText(`${track.title} - ${track.artist}`)
          .then(() => {
            alert("Ссылка скопирована в буфер обмена");
          })
          .catch(() => {
            alert("Не удалось скопировать");
          });
      }
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });
    list.appendChild(shareAction);

    // 3. Сведения о треке
    const infoAction = DOMGenerator.createElement(
      "button",
      "track-actions-item",
      "Сведения о треке"
    );
    infoAction.addEventListener("click", () => {
      const info = `${track.title} — ${track.artist}\nДлительность: ${this.formatDuration(
        track.duration
      )}`;
      alert(info);
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });
    list.appendChild(infoAction);

    const cancelButton = DOMGenerator.createElement(
      "button",
      "track-actions-cancel",
      "Отмена"
    );
    cancelButton.addEventListener("click", () => {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });

    sheet.appendChild(title);
    sheet.appendChild(list);
    sheet.appendChild(cancelButton);

    overlay.appendChild(sheet);

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });

    document.body.appendChild(overlay);
  }

  getElement(): HTMLDivElement {
    return this.container;
  }
}

