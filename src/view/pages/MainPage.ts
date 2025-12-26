import { DOMGenerator } from "../../services/DOMgenerator";
import { Track } from "../../types";

export class MainPage {
  private container: HTMLDivElement;
  private tracks: Track[] = [];
  private onTrackClick?: (track: Track) => void;
  private onFavoriteClick?: (trackId: number) => void;
  private favoriteIds: number[] = [];
  private currentPage: number = 1;
  private tracksPerPage: number = 8;
  // Для мобильной версии - ленивая подгрузка
  private mobileTracksLoaded: number = 8;
  private mobileTracksPerLoad: number = 8;
  private mobileObserver: IntersectionObserver | null = null;
  private mobileSentinel: HTMLElement | null = null;
  private isLoadingMore: boolean = false; // Флаг для предотвращения множественных загрузок

  constructor() {
    this.container = DOMGenerator.createContainer("main-page");
  }

  setTracks(tracks: Track[]): void {
    this.tracks = tracks;
    // Сбрасываем счетчик загруженных треков при обновлении списка
    this.mobileTracksLoaded = this.mobileTracksPerLoad;
    this.currentPage = 1;
    
    // Очищаем старый observer перед рендерингом
    if (this.mobileObserver) {
      this.mobileObserver.disconnect();
      this.mobileObserver = null;
      this.mobileSentinel = null;
    }
    
    this.render();
    
    // Принудительно обновляем состояние избранного после рендеринга
    if (this.favoriteIds.length > 0) {
      setTimeout(() => {
        this.setFavoriteIds(this.favoriteIds);
      }, 0);
    }
  }

  setFavoriteIds(ids: number[]): void {
    this.favoriteIds = ids;
    const isMobile = window.innerWidth < 1440;
    let updatedCount = 0;
    
    if (isMobile) {
      const loadedTracks = this.tracks.slice(0, this.mobileTracksLoaded);
      loadedTracks.forEach((track) => {
        const trackItem = this.container.querySelector(`[data-track-id="${track.id}"]`) as HTMLElement;
        if (trackItem) {
          const favoriteButton = trackItem.querySelector(".track-favorite-button") as HTMLElement;
      if (favoriteButton) {
        const isFavorite = ids.includes(track.id);
        if (isFavorite) {
          favoriteButton.classList.add("active");
              updatedCount++;
        } else {
          favoriteButton.classList.remove("active");
            }
        }
      }
    });
    } else {
    this.tracks.forEach((track) => {
        const row = this.container.querySelector(`tr[data-track-id="${track.id}"]`) as HTMLElement;
        if (row) {
          const favoriteButton = row.querySelector(".track-favorite-button") as HTMLElement;
      if (favoriteButton) {
        const isFavorite = ids.includes(track.id);
        if (isFavorite) {
          favoriteButton.classList.add("active");
              updatedCount++;
        } else {
          favoriteButton.classList.remove("active");
            }
        }
      }
    });
    }
    console.log("MainPage.setFavoriteIds: обновлено сердечек:", updatedCount, "из", ids.length, "избранных");
  }

  setOnTrackClick(handler: (track: Track) => void): void {
    this.onTrackClick = handler;
  }

  setOnFavoriteClick(handler: (trackId: number) => void): void {
    this.onFavoriteClick = handler;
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

  setCurrentPage(page: number): void {
    this.currentPage = page;
    this.render();
  }

  private renderDesktop(): void {
    // Заголовок
    const title = DOMGenerator.createElement("h1", "desktop-page-title", "Аудифайлы и треки");
    this.container.appendChild(title);

    // Таблица
    const tableContainer = DOMGenerator.createContainer("desktop-tracks-table");
    const table = DOMGenerator.createElement("table", "tracks-table") as HTMLTableElement;
    
    // Заголовок таблицы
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

    // Тело таблицы
    const tbody = DOMGenerator.createElement("tbody") as HTMLTableSectionElement;

    // Вычисляем треки для текущей страницы
    const startIndex = (this.currentPage - 1) * this.tracksPerPage;
    const endIndex = startIndex + this.tracksPerPage;
    const tracksToShow = this.tracks.slice(startIndex, endIndex);

    tracksToShow.forEach((track, index) => {
      const globalIndex = startIndex + index;
      const row = DOMGenerator.createElement("tr", "tracks-table-row") as HTMLTableRowElement;
      row.setAttribute("data-track-id", track.id.toString());
      
      // Номер
      const numCell = DOMGenerator.createElement("td", "track-table-number") as HTMLTableCellElement;
      numCell.textContent = (globalIndex + 1).toString();
      row.appendChild(numCell);

      // Название (с постером)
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

      // Альбом
      const albumCell = DOMGenerator.createElement("td", "track-table-album") as HTMLTableCellElement;
      albumCell.textContent = track.artist; // Используем artist как альбом, так как в типах нет album
      row.appendChild(albumCell);

      // Дата
      const dateCell = DOMGenerator.createElement("td", "track-table-date") as HTMLTableCellElement;
      const dateText = DOMGenerator.createElement("span", "", "6 дней назад");
      dateCell.appendChild(dateText);
      row.appendChild(dateCell);

      // Сердечко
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

      // Время
      const durationCell = DOMGenerator.createElement("td", "track-table-duration") as HTMLTableCellElement;
      durationCell.textContent = this.formatDuration(track.duration);
      row.appendChild(durationCell);

      // Три точки
      const moreCell = DOMGenerator.createElement("td", "track-table-more") as HTMLTableCellElement;
      const moreButton = DOMGenerator.createContainer("track-more-button");
      const moreIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      moreIcon.classList.add("more-icon");
      moreIcon.setAttribute("viewBox", "0 0 24 24");
      moreIcon.setAttribute("width", "24");
      moreIcon.setAttribute("height", "24");
      moreIcon.innerHTML = '<use href="img/sprite.svg#icon-more-dots"></use>';
      moreButton.appendChild(moreIcon);
      // Меню действий по треку (десктоп)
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

    // Пагинация для десктопа
    const totalPages = Math.ceil(this.tracks.length / this.tracksPerPage);
    if (totalPages > 1) {
      const pagination = DOMGenerator.createContainer("desktop-pagination");
      
      // Кнопка "Назад"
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

      // Номера страниц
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

      // Кнопка "Вперед"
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
    // Очищаем предыдущий observer, если был
    if (this.mobileObserver && this.mobileSentinel) {
      this.mobileObserver.unobserve(this.mobileSentinel);
      this.mobileObserver.disconnect();
      this.mobileObserver = null;
      this.mobileSentinel = null;
    }
    
    // Сбрасываем флаг загрузки
    this.isLoadingMore = false;

    const header = DOMGenerator.createElement("h1", "page-title", "Все треки");
    this.container.appendChild(header);

    const tracksList = DOMGenerator.createContainer("tracks-list");

    // Сбрасываем счетчик при полной перерисовке
    this.mobileTracksLoaded = this.mobileTracksPerLoad;

    // Показываем первые треки (ленивая подгрузка)
    this.renderMobileTracks(tracksList, 0, this.mobileTracksLoaded);

    // Создаем sentinel элемент для отслеживания прокрутки
    if (this.mobileTracksLoaded < this.tracks.length) {
      this.mobileSentinel = DOMGenerator.createContainer("mobile-load-more-sentinel");
      tracksList.appendChild(this.mobileSentinel);

      // Настраиваем Intersection Observer
      this.mobileObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting || this.isLoadingMore) {
              return;
            }
            
            const currentLoaded = this.mobileTracksLoaded;
            
            if (currentLoaded >= this.tracks.length) {
              return;
            }
            
            this.isLoadingMore = true;
            
            const startIndex = currentLoaded;
            const endIndex = Math.min(
              currentLoaded + this.mobileTracksPerLoad,
              this.tracks.length
            );
            
            if (this.mobileSentinel && this.mobileSentinel.parentNode) {
              this.mobileObserver?.unobserve(this.mobileSentinel);
              this.mobileSentinel.parentNode.removeChild(this.mobileSentinel);
              this.mobileSentinel = null;
            }
            
            this.renderMobileTracks(tracksList, startIndex, endIndex);
            this.mobileTracksLoaded = endIndex;

            if (this.mobileTracksLoaded < this.tracks.length) {
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  if (this.mobileTracksLoaded < this.tracks.length && !this.mobileSentinel && tracksList) {
                    this.mobileSentinel = DOMGenerator.createContainer("mobile-load-more-sentinel");
                    tracksList.appendChild(this.mobileSentinel);
                    if (this.mobileObserver && this.mobileSentinel) {
                      this.mobileObserver.observe(this.mobileSentinel);
                    }
                  }
                  this.isLoadingMore = false;
                });
              });
            } else {
              this.mobileSentinel = null;
              this.isLoadingMore = false;
            }
          });
        },
        {
          rootMargin: "100px",
        }
      );

      this.mobileObserver.observe(this.mobileSentinel);
    }

    this.container.appendChild(tracksList);
  }

  private renderMobileTracks(
    tracksList: HTMLDivElement,
    startIndex: number,
    endIndex: number
  ): void {
    // Показываем треки в указанном диапазоне
    this.tracks.slice(startIndex, endIndex).forEach((track) => {
      const trackItem = DOMGenerator.createContainer("track-item");
      
      // Постер 70x70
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
      // При клике по постеру запускаем трек в плеере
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
      
      // Создаем кнопку с SVG сердечком
      const favoriteButton = DOMGenerator.createContainer("track-favorite-button");
      const heartIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      heartIcon.classList.add("heart-icon");
      heartIcon.setAttribute("viewBox", "0 0 24 24");
      heartIcon.innerHTML = '<use href="img/sprite.svg#icon-heart"></use>';
      
      // Если в избранном - оранжевое, иначе серое
      if (this.favoriteIds.includes(track.id)) {
        favoriteButton.classList.add("active");
      }
      
      favoriteButton.appendChild(heartIcon);
      favoriteButton.addEventListener("click", () => {
        if (this.onFavoriteClick) {
          this.onFavoriteClick(track.id);
        }
      });

      // Кнопка с тремя точками (меню)
      const moreButton = DOMGenerator.createContainer("track-more-button");
      const moreIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      moreIcon.classList.add("more-icon");
      moreIcon.setAttribute("viewBox", "0 0 24 24");
      moreIcon.setAttribute("width", "24");
      moreIcon.setAttribute("height", "24");
      moreIcon.innerHTML = '<use href="img/sprite.svg#icon-more-dots"></use>';
      moreButton.appendChild(moreIcon);
      // Расширенное меню действий по треку
      moreButton.addEventListener("click", (event) => {
        event.stopPropagation();
        this.openTrackActions(track);
      });

      trackActions.appendChild(favoriteButton);
      trackActions.appendChild(moreButton);

      trackItem.setAttribute("data-track-id", track.id.toString());
      trackItem.appendChild(trackInfo);
      trackItem.appendChild(trackActions);
      tracksList.appendChild(trackItem);
    });
  }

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

    // 2. Поделиться треком (как в Spotify — share / копирование)
    const shareAction = DOMGenerator.createElement(
      "button",
      "track-actions-item",
      "Поделиться треком"
    );
    shareAction.addEventListener("click", () => {
      // Простая заглушка - можно расширить до реального функционала
      if (navigator.share) {
        navigator.share({
          title: track.title,
          text: `${track.title} - ${track.artist}`,
        }).catch(() => {
          // Пользователь отменил или ошибка
        });
      } else {
        // Fallback: копируем в буфер обмена
        navigator.clipboard.writeText(`${track.title} - ${track.artist}`).then(() => {
          alert("Ссылка скопирована в буфер обмена");
        }).catch(() => {
          alert("Не удалось скопировать");
        });
      }
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    });
    list.appendChild(shareAction);

    // 3. Посмотреть сведения о треке (простая инфо-подсказка)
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

