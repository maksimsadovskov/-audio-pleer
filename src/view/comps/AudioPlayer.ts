import { DOMGenerator } from "../../services/DOMgenerator";
import { Track } from "../../types";

export class AudioPlayer {
  private container: HTMLDivElement;
  private audioElement: HTMLAudioElement;
  private currentTrack: Track | null = null;
  private isPlaying: boolean = false;
  private onFavoriteClick?: (trackId: number) => void;
  private favoriteIds: number[] = [];
  private tracks: Track[] = [];
  private isRepeating: boolean = false;
  private onTrackChange?: (track: Track) => void;
  private progressInterval?: number;
  private simulatedCurrentTime: number = 0;

  constructor() {
    this.container = DOMGenerator.createContainer("audio-player");
    this.audioElement = new Audio();
    this.render();
    this.setupAudioEvents();
    this.setupKeyboardControls();
    
    // Перерисовываем при изменении размера окна
    window.addEventListener("resize", () => {
      const currentTrack = this.currentTrack;
      const wasPlaying = this.isPlaying;
      const favoriteIds = this.favoriteIds;
      this.render();
      if (currentTrack) {
        this.currentTrack = currentTrack;
        this.favoriteIds = favoriteIds; // Восстанавливаем список избранных
        if (wasPlaying) {
          this.audioElement.play();
          this.isPlaying = true;
        }
        this.updateTrackInfo();
        this.updateHeartButton(); // Обновляем сердечко после перерисовки
        this.attachEventHandlers();
      }
    });
  }

  private setupAudioEvents(): void {
    this.audioElement.addEventListener("ended", () => {
      this.isPlaying = false;
      this.updatePlayButton();
      // Если включен повтор, начинаем заново, иначе переходим к следующему треку
      if (this.isRepeating && this.currentTrack) {
        this.audioElement.currentTime = 0;
        this.audioElement.play();
        this.isPlaying = true;
        this.updatePlayButton();
      } else {
        this.playNextTrack();
      }
    });

    this.audioElement.addEventListener("timeupdate", () => {
      this.updateProgress();
    });
  }


  private setupKeyboardControls(): void {
    document.addEventListener("keydown", (event) => {
      // Пропускаем, если фокус на input/textarea
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        return;
      }

      switch (event.code) {
        case "Space":
          event.preventDefault();
          this.togglePlayPause();
          break;
        case "ArrowLeft":
          event.preventDefault();
          this.seekBackward();
          break;
        case "ArrowRight":
          event.preventDefault();
          this.seekForward();
          break;
      }
    });
  }

  playTrack(track: Track): void {
    // Останавливаем симуляцию, если была запущена
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = undefined;
    }
    this.simulatedCurrentTime = 0;
    
    this.currentTrack = track;
    this.updateHeartButton();
    
    // Поддержка URL для тестовых аудиофайлов (если encoded_audio начинается с http:// или https://)
    if (track.encoded_audio.startsWith("http://") || track.encoded_audio.startsWith("https://")) {
      this.audioElement.src = track.encoded_audio;
      this.updateTrackInfo();
      
      this.audioElement.addEventListener("loadedmetadata", () => {
        const durationElement = this.container.querySelector(".player-duration");
        if (durationElement && this.audioElement.duration) {
          durationElement.textContent = this.formatDuration(this.audioElement.duration);
        }
      }, { once: true });
      
      this.audioElement.addEventListener("error", () => {
        console.warn("Не удалось загрузить аудиофайл по URL:", track.encoded_audio);
        this.isPlaying = false;
        this.updatePlayButton();
      }, { once: true });
      
      this.audioElement.play().catch((error) => {
        // Тихая обработка ошибок - не показываем в консоли для заглушек
        this.isPlaying = false;
        this.updatePlayButton();
      });
      this.isPlaying = true;
      this.updatePlayButton();
      return;
    }
    
    // Декодируем base64 аудио
    try {
      // Поддерживаем как "чистую" base64-строку, так и data URL вида "data:audio/mpeg;base64,..."
      const base64String = track.encoded_audio.includes(",")
        ? track.encoded_audio.split(",")[1]
        : track.encoded_audio;

      // Проверяем, является ли это реальным аудио (заглушки обычно короткие текстовые строки)
      const decodedText = atob(base64String);
      // Если декодированный текст похож на обычный текст (не бинарные данные), это заглушка
      const isPlaceholder = decodedText.length < 1000 && /^[A-Za-z0-9\s.,!?;:'"()-]+$/.test(decodedText);
      
      if (isPlaceholder) {
        // Это заглушка - не пытаемся воспроизводить, но функционал работает визуально
        this.audioElement.src = "";
        this.updateTrackInfo();
        // Устанавливаем длительность из данных трека
        const durationElement = this.container.querySelector(".player-duration");
        if (durationElement) {
          durationElement.textContent = this.formatDuration(track.duration);
        }
        // Сбрасываем симуляцию
        this.simulatedCurrentTime = 0;
        this.isPlaying = false;
        this.updatePlayButton();
        this.updateProgressForPlaceholder();
        return;
      }

      const byteCharacters = decodedText;
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      const audioBlob = new Blob([byteArray], { type: "audio/mpeg" });
      const audioUrl = URL.createObjectURL(audioBlob);
      
      this.audioElement.src = audioUrl;
      this.updateTrackInfo();
      
      // Обработка ошибок загрузки
      this.audioElement.addEventListener("error", () => {
        console.warn("Не удалось загрузить аудиофайл. Возможно, это заглушка.");
        this.isPlaying = false;
        this.updatePlayButton();
        // Устанавливаем длительность из данных трека
        const durationElement = this.container.querySelector(".player-duration");
        if (durationElement) {
          durationElement.textContent = this.formatDuration(track.duration);
        }
      }, { once: true });
      
      // Обновляем длительность когда метаданные загрузятся
      this.audioElement.addEventListener("loadedmetadata", () => {
        const durationElement = this.container.querySelector(".player-duration");
        if (durationElement && this.audioElement.duration) {
          durationElement.textContent = this.formatDuration(this.audioElement.duration);
        }
      }, { once: true });
      
      this.audioElement.play().catch(() => {
        // Тихая обработка - не показываем ошибки для заглушек
        this.isPlaying = false;
        this.updatePlayButton();
      });
      this.isPlaying = true;
      this.updatePlayButton();
    } catch (error) {
      // Тихая обработка ошибок декодирования
      this.audioElement.src = "";
      this.updateTrackInfo();
      const durationElement = this.container.querySelector(".player-duration");
      if (durationElement) {
        durationElement.textContent = this.formatDuration(track.duration);
      }
      this.isPlaying = false;
      this.updatePlayButton();
    }
  }

  togglePlayPause(): void {
    if (!this.currentTrack) return;

    if (this.isPlaying) {
      this.audioElement.pause();
      this.isPlaying = false;
      // Останавливаем симуляцию для заглушек
      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = undefined;
      }
    } else {
      // Проверяем, является ли это заглушкой
      const isPlaceholder = this.checkIfPlaceholder(this.currentTrack.encoded_audio);
      
      if (isPlaceholder) {
        // Симулируем воспроизведение для заглушки
        this.simulatePlayback();
      } else {
        this.audioElement.play();
      }
      this.isPlaying = true;
    }
    this.updatePlayButton();
  }

  private checkIfPlaceholder(encodedAudio: string): boolean {
    if (encodedAudio.startsWith("http://") || encodedAudio.startsWith("https://")) {
      return false;
    }
    try {
      const base64String = encodedAudio.includes(",")
        ? encodedAudio.split(",")[1]
        : encodedAudio;
      const decodedText = atob(base64String);
      return decodedText.length < 1000 && /^[A-Za-z0-9\s.,!?;:'"()-]+$/.test(decodedText);
    } catch {
      return false;
    }
  }

  private simulatePlayback(): void {
    if (!this.currentTrack) return;
    
    // Останавливаем предыдущую симуляцию, если есть
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }
    
    // Симулируем прогресс каждые 100мс
    this.progressInterval = window.setInterval(() => {
      if (!this.currentTrack) return;
      
      this.simulatedCurrentTime += 0.1;
      
      // Обновляем прогресс-бар и таймер
      const progressBar = this.container.querySelector(".player-progress-bar") as HTMLDivElement;
      const currentTimeElement = this.container.querySelector(".player-current-time");
      
      if (progressBar && this.currentTrack.duration) {
        const progress = (this.simulatedCurrentTime / this.currentTrack.duration) * 100;
        progressBar.style.width = `${Math.min(100, progress)}%`;
      }
      
      if (currentTimeElement) {
        currentTimeElement.textContent = this.formatTime(this.simulatedCurrentTime);
      }
      
      // Если достигли конца, останавливаем или переходим к следующему
      if (this.simulatedCurrentTime >= this.currentTrack.duration) {
        if (this.isRepeating) {
          this.simulatedCurrentTime = 0;
        } else {
          this.isPlaying = false;
          this.updatePlayButton();
          if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = undefined;
          }
          this.playNextTrack();
        }
      }
    }, 100);
  }

  private updateProgressForPlaceholder(): void {
    if (!this.currentTrack) return;
    
    const progressBar = this.container.querySelector(".player-progress-bar") as HTMLDivElement;
    const currentTimeElement = this.container.querySelector(".player-current-time");
    
    if (progressBar && this.currentTrack.duration) {
      const progress = (this.simulatedCurrentTime / this.currentTrack.duration) * 100;
      progressBar.style.width = `${Math.min(100, progress)}%`;
    }
    
    if (currentTimeElement) {
      currentTimeElement.textContent = this.formatTime(this.simulatedCurrentTime);
    }
  }

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  private formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  private updatePlayButton(): void {
    // Кнопка уже использует SVG, можно добавить логику для смены иконки если нужно
  }

  private updateTrackInfo(): void {
    if (!this.currentTrack) return;

    const titleElement = this.container.querySelector(".player-title");
    const artistElement = this.container.querySelector(".player-artist");

    if (titleElement) {
      titleElement.textContent = this.currentTrack.title;
    }
    if (artistElement) {
      artistElement.textContent = this.currentTrack.artist;
    }
    
    // Обновляем постер
    const posterContainer = this.container.querySelector(".player-poster");
    if (posterContainer) {
      posterContainer.innerHTML = "";
      if (this.currentTrack?.poster) {
        const img = DOMGenerator.createElement("img", "player-poster-img") as HTMLImageElement;
        img.src = this.currentTrack.poster;
        img.alt = `${this.currentTrack.title} - ${this.currentTrack.artist}`;
        img.onerror = () => {
          img.style.display = "none";
          const placeholder = DOMGenerator.createContainer("player-poster-placeholder");
          placeholder.textContent = "🎵";
          posterContainer.appendChild(placeholder);
        };
        posterContainer.appendChild(img);
      } else {
        const placeholder = DOMGenerator.createContainer("player-poster-placeholder");
        placeholder.textContent = "🎵";
        posterContainer.appendChild(placeholder);
      }
    }
    
    // Обновляем длительность
    if (this.audioElement.duration) {
      const durationElement = this.container.querySelector(".player-duration");
      if (durationElement) {
        durationElement.textContent = this.formatDuration(this.audioElement.duration);
      }
    }
  }

  private updateProgress(): void {
    const progressBar = this.container.querySelector(
      ".player-progress-bar"
    ) as HTMLDivElement;
    const currentTimeElement = this.container.querySelector(".player-current-time");
    const durationElement = this.container.querySelector(".player-duration");

    // Обновляем прогресс-бар (оранжевая полоса)
    if (progressBar && this.audioElement.duration) {
      const progress =
        (this.audioElement.currentTime / this.audioElement.duration) * 100;
      progressBar.style.width = `${progress}%`;
    }

    // Слева - текущее время (сколько проиграло)
    if (currentTimeElement) {
      currentTimeElement.textContent = this.formatTime(
        this.audioElement.currentTime
      );
    }
    
    // Справа - длительность трека (сколько всего)
    if (durationElement && this.audioElement.duration) {
      durationElement.textContent = this.formatDuration(
        this.audioElement.duration
      );
    }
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
    const playerContent = DOMGenerator.createContainer("player-content");

    // Блок слева 434x88: постер + информация
    const leftBlock = DOMGenerator.createContainer("player-left-block");
    
    // Постер 60x60
    const poster = DOMGenerator.createContainer("player-poster");
    let posterImg: HTMLImageElement | HTMLDivElement;
    if (this.currentTrack?.poster) {
      const img = DOMGenerator.createElement("img", "player-poster-img") as HTMLImageElement;
      img.src = this.currentTrack.poster;
      img.alt = `${this.currentTrack.title} - ${this.currentTrack.artist}`;
      img.onerror = () => {
        img.style.display = "none";
        const placeholder = DOMGenerator.createContainer("player-poster-placeholder");
        placeholder.textContent = "🎵";
        poster.appendChild(placeholder);
      };
      posterImg = img;
    } else {
      posterImg = DOMGenerator.createContainer("player-poster-placeholder");
      posterImg.textContent = "🎵";
    }
    poster.appendChild(posterImg);

    // Информация о треке
    const trackInfo = DOMGenerator.createContainer("player-track-info");
    
    // Название с сердечком на одной строке
    const titleRow = DOMGenerator.createContainer("player-title-row");
    const title = DOMGenerator.createElement("div", "player-title", "Выберите трек");
    
    const heartButton = DOMGenerator.createContainer("player-heart-button");
    const heartIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    heartIcon.classList.add("heart-icon");
    heartIcon.setAttribute("viewBox", "0 0 24 24");
    heartIcon.innerHTML = '<use href="img/sprite.svg#icon-heart"></use>';
    heartIcon.setAttribute("width", "24");
    heartIcon.setAttribute("height", "24");
    heartButton.appendChild(heartIcon);
    heartButton.style.cursor = "pointer";
    heartButton.addEventListener("click", () => {
      if (this.currentTrack && this.onFavoriteClick) {
        this.onFavoriteClick(this.currentTrack.id);
      }
    });
    if (this.currentTrack && this.favoriteIds.includes(this.currentTrack.id)) {
      heartButton.classList.add("active");
    }
    
    titleRow.appendChild(title);
    titleRow.appendChild(heartButton);
    
    // Описание ниже на 16px
    const artist = DOMGenerator.createElement("div", "player-artist", "");

    trackInfo.appendChild(titleRow);
    trackInfo.appendChild(artist);

    leftBlock.appendChild(poster);
    leftBlock.appendChild(trackInfo);

    // Плеер 681x60 на 84px правее
    const playerBlock = DOMGenerator.createContainer("player-block");
    const progressContainer = DOMGenerator.createContainer("player-progress-container");
    
    // Время слева
    const currentTime = DOMGenerator.createElement("div", "player-current-time", "0:00");
    
    // Полоса прогресса
    const progressBarWrapper = DOMGenerator.createContainer("player-progress-wrapper");
    const progressBar = DOMGenerator.createContainer("player-progress-bar");
    progressBarWrapper.appendChild(progressBar);
    
    // Обработчик клика по временной шкале для перемотки
    progressBarWrapper.addEventListener("click", (event) => {
      if (!this.currentTrack) return;
      
      const rect = progressBarWrapper.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const ratio = clickX / rect.width;
      
      const isPlaceholder = this.checkIfPlaceholder(this.currentTrack.encoded_audio);
      
      if (isPlaceholder) {
        // Для заглушек работаем с симулированным временем
        this.simulatedCurrentTime = ratio * this.currentTrack.duration;
        this.updateProgressForPlaceholder();
      } else if (this.audioElement.duration) {
        const newTime = ratio * this.audioElement.duration;
        this.audioElement.currentTime = Math.max(0, Math.min(this.audioElement.duration, newTime));
      }
    });
    
    // Время справа
    const duration = DOMGenerator.createElement("div", "player-duration", "0:00");

    progressContainer.appendChild(currentTime);
    progressContainer.appendChild(progressBarWrapper);
    progressContainer.appendChild(duration);
    
    // Ряд управляющих кнопок над полосой прогресса (5 кнопок)
    const controlsRow = DOMGenerator.createContainer("player-controls");

    // Кнопка "перемотка назад" (pleer-back-speed.svg)
    const backSpeedBtn = DOMGenerator.createElement("button", "player-control-button player-control-button--small") as HTMLButtonElement;
    const backSpeedIcon = DOMGenerator.createElement("img", "player-control-icon") as HTMLImageElement;
    backSpeedIcon.src = "img/pleer-back-speed.svg";
    backSpeedIcon.alt = "Перемотка назад";
    backSpeedBtn.appendChild(backSpeedIcon);
    backSpeedBtn.addEventListener("click", () => this.seekBackward());

    // Кнопка "предыдущий трек" (pleer-back.svg)
    const prevBtn = DOMGenerator.createElement("button", "player-control-button player-control-button--small") as HTMLButtonElement;
    const prevIcon = DOMGenerator.createElement("img", "player-control-icon") as HTMLImageElement;
    prevIcon.src = "img/pleer-back.svg";
    prevIcon.alt = "Предыдущий трек";
    prevBtn.appendChild(prevIcon);
    prevBtn.addEventListener("click", () => this.playPreviousTrack());

    // Центральная кнопка Play 40x40 (icon-player-button из спрайта)
    const mainPlayBtn = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    mainPlayBtn.classList.add("player-main-play-button");
    mainPlayBtn.setAttribute("viewBox", "0 0 40 40");
    mainPlayBtn.setAttribute("width", "40");
    mainPlayBtn.setAttribute("height", "40");
    (mainPlayBtn as unknown as HTMLElement).style.cursor = "pointer";
    mainPlayBtn.innerHTML = '<use href="img/sprite.svg#icon-player-button"></use>';
    mainPlayBtn.addEventListener("click", () => this.togglePlayPause());

    // Кнопка "следующий трек" (pleer-forvard.svg)
    const nextBtn = DOMGenerator.createElement("button", "player-control-button player-control-button--small") as HTMLButtonElement;
    const nextIcon = DOMGenerator.createElement("img", "player-control-icon") as HTMLImageElement;
    nextIcon.src = "img/pleer-forvard.svg";
    nextIcon.alt = "Следующий трек";
    nextBtn.appendChild(nextIcon);
    nextBtn.addEventListener("click", () => this.playNextTrack());

    // Кнопка "повтор" / "зациклить" (pleer-around.svg)
    const repeatBtn = DOMGenerator.createElement("button", "player-control-button player-control-button--small") as HTMLButtonElement;
    const repeatIcon = DOMGenerator.createElement("img", "player-control-icon") as HTMLImageElement;
    repeatIcon.src = "img/pleer-around.svg";
    repeatIcon.alt = "Повтор";
    repeatBtn.appendChild(repeatIcon);
    repeatBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.toggleRepeat();
    });

    // Порядок кнопок: предыдущий трек, перемотка назад, Play, следующий трек, повтор
    controlsRow.appendChild(prevBtn);
    controlsRow.appendChild(backSpeedBtn);
    controlsRow.appendChild(mainPlayBtn);
    controlsRow.appendChild(nextBtn);
    controlsRow.appendChild(repeatBtn);

    playerBlock.appendChild(controlsRow);
    playerBlock.appendChild(progressContainer);

    // Регулировка звука: иконка + слайдер (иконка напрямую из value.svg, без спрайта)
    const volumeControl = DOMGenerator.createContainer("player-volume-control");

    const volumeIcon = DOMGenerator.createElement("img", "player-volume-icon") as HTMLImageElement;
    volumeIcon.src = "img/value.svg";
    volumeIcon.alt = "Громкость";
    volumeControl.appendChild(volumeIcon);

    // Обёртка слайдера громкости
    const volumeBarWrapper = DOMGenerator.createContainer("player-volume-bar-wrapper");
    const volumeBarTrack = DOMGenerator.createContainer("player-volume-bar-track");
    const volumeBarFill = DOMGenerator.createContainer("player-volume-bar-fill");
    const volumeThumb = DOMGenerator.createContainer("player-volume-thumb");

    volumeBarTrack.appendChild(volumeBarFill);
    volumeBarTrack.appendChild(volumeThumb);
    volumeBarWrapper.appendChild(volumeBarTrack);
    volumeControl.appendChild(volumeBarWrapper);

    // Инициализируем положение в соответствии с текущим volume
    const initialVolume = this.audioElement.volume ?? 1;
    const applyVolumeUI = (v: number) => {
      const clamped = Math.min(1, Math.max(0, v));
      volumeBarFill.style.width = `${clamped * 100}%`;
      volumeThumb.style.left = `${clamped * 100}%`;
    };
    applyVolumeUI(initialVolume);

    const updateVolumeFromClientX = (clientX: number) => {
      const rect = volumeBarTrack.getBoundingClientRect();
      if (rect.width === 0) return;
      const ratio = (clientX - rect.left) / rect.width;
      const clamped = Math.min(1, Math.max(0, ratio));
      this.audioElement.volume = clamped;
      applyVolumeUI(clamped);
    };

    // Клик по треку громкости
    volumeBarTrack.addEventListener("click", (event) => {
      updateVolumeFromClientX(event.clientX);
    });

    // Перетаскивание ползунка
    let isDraggingVolume = false;
    volumeBarTrack.addEventListener("mousedown", (event) => {
      isDraggingVolume = true;
      updateVolumeFromClientX(event.clientX);
    });
    window.addEventListener("mousemove", (event) => {
      if (!isDraggingVolume) return;
      updateVolumeFromClientX(event.clientX);
    });
    window.addEventListener("mouseup", () => {
      isDraggingVolume = false;
    });

    playerContent.appendChild(leftBlock);
    playerContent.appendChild(playerBlock);
    playerContent.appendChild(volumeControl);

    this.container.appendChild(playerContent);
    this.attachEventHandlers();
  }

  private attachEventHandlers(): void {
    // Обновляем состояние кнопки повтора
    this.updateRepeatButton();
  }

  private renderMobile(): void {
    // Основной контейнер с паддингами
    const playerContent = DOMGenerator.createContainer("player-content");

    // Верхняя часть: постер + информация + кнопка
    const topSection = DOMGenerator.createContainer("player-top-section");
    
    // Постер 60x60
    const poster = DOMGenerator.createContainer("player-poster");
    let posterImg: HTMLImageElement | HTMLDivElement;
    if (this.currentTrack?.poster) {
      const img = DOMGenerator.createElement("img", "player-poster-img") as HTMLImageElement;
      img.src = this.currentTrack.poster;
      img.alt = `${this.currentTrack.title} - ${this.currentTrack.artist}`;
      img.onerror = () => {
        img.style.display = "none";
        const placeholder = DOMGenerator.createContainer("player-poster-placeholder");
        placeholder.textContent = "🎵";
        poster.appendChild(placeholder);
      };
      posterImg = img;
    } else {
      posterImg = DOMGenerator.createContainer("player-poster-placeholder");
      posterImg.textContent = "🎵";
    }
    poster.appendChild(posterImg);

    // Информация о треке
    const trackInfo = DOMGenerator.createContainer("player-track-info");
    
    // Название с сердечком на одной строке
    const titleRow = DOMGenerator.createContainer("player-title-row");
    const title = DOMGenerator.createElement("div", "player-title", "Выберите трек");
    
    const heartButton = DOMGenerator.createContainer("player-heart-button");
    const heartIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    heartIcon.classList.add("heart-icon");
    heartIcon.setAttribute("viewBox", "0 0 24 24");
    heartIcon.innerHTML = '<use href="img/sprite.svg#icon-heart"></use>';
    heartIcon.setAttribute("width", "24");
    heartIcon.setAttribute("height", "24");
    heartButton.appendChild(heartIcon);
    heartButton.style.cursor = "pointer";
    heartButton.addEventListener("click", () => {
      if (this.currentTrack && this.onFavoriteClick) {
        this.onFavoriteClick(this.currentTrack.id);
      }
    });
    if (this.currentTrack && this.favoriteIds.includes(this.currentTrack.id)) {
      heartButton.classList.add("active");
    }
    
    titleRow.appendChild(title);
    titleRow.appendChild(heartButton);
    
    // Описание ниже на 10px
    const artist = DOMGenerator.createElement("div", "player-artist", "");

    trackInfo.appendChild(titleRow);
    trackInfo.appendChild(artist);

    // Кнопка play 40x40 справа вверху
    const playButton = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    playButton.classList.add("player-play-button");
    playButton.innerHTML = '<use href="img/sprite.svg#icon-player-button"></use>';
    playButton.setAttribute("width", "40");
    playButton.setAttribute("height", "40");
    (playButton as unknown as HTMLElement).style.cursor = "pointer";
    playButton.addEventListener("click", () => this.togglePlayPause());

    topSection.appendChild(poster);
    topSection.appendChild(trackInfo);
    topSection.appendChild(playButton);

    // Проигрыватель ниже на 16px
    const progressSection = DOMGenerator.createContainer("player-progress-section");
    const progressContainer = DOMGenerator.createContainer("player-progress-container");
    
    // Время слева (24px ширина)
    const currentTime = DOMGenerator.createElement("div", "player-current-time", "0:00");
    
    // Полоса прогресса (264x4)
    const progressBarWrapper = DOMGenerator.createContainer("player-progress-wrapper");
    const progressBar = DOMGenerator.createContainer("player-progress-bar");
    progressBarWrapper.appendChild(progressBar);
    
    // Обработчик клика по временной шкале для перемотки (мобильная версия)
    progressBarWrapper.addEventListener("click", (event) => {
      if (!this.audioElement.duration) return;
      const rect = progressBarWrapper.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const ratio = clickX / rect.width;
      const newTime = ratio * this.audioElement.duration;
      this.audioElement.currentTime = Math.max(0, Math.min(this.audioElement.duration, newTime));
    });
    
    // Время справа (24px ширина)
    const duration = DOMGenerator.createElement("div", "player-duration", "0:00");

    progressContainer.appendChild(currentTime);
    progressContainer.appendChild(progressBarWrapper);
    progressContainer.appendChild(duration);
    
    progressSection.appendChild(progressContainer);
    playerContent.appendChild(topSection);
    playerContent.appendChild(progressSection);

    this.container.appendChild(playerContent);
  }

  setOnFavoriteClick(handler: (trackId: number) => void): void {
    this.onFavoriteClick = handler;
  }

  setFavoriteIds(ids: number[]): void {
    this.favoriteIds = ids;
    this.updateHeartButton();
  }

  setTracks(tracks: Track[]): void {
    this.tracks = tracks;
  }

  setOnTrackChange(handler: (track: Track) => void): void {
    this.onTrackChange = handler;
  }

  private playNextTrack(): void {
    if (!this.currentTrack || this.tracks.length === 0) return;
    
    const currentIndex = this.tracks.findIndex(t => t.id === this.currentTrack!.id);
    if (currentIndex === -1) return;
    
    const nextIndex = (currentIndex + 1) % this.tracks.length;
    const nextTrack = this.tracks[nextIndex];
    this.playTrack(nextTrack);
    if (this.onTrackChange) {
      this.onTrackChange(nextTrack);
    }
  }

  private playPreviousTrack(): void {
    if (!this.currentTrack || this.tracks.length === 0) return;
    
    const currentIndex = this.tracks.findIndex(t => t.id === this.currentTrack!.id);
    if (currentIndex === -1) return;
    
    const prevIndex = currentIndex === 0 ? this.tracks.length - 1 : currentIndex - 1;
    const prevTrack = this.tracks[prevIndex];
    this.playTrack(prevTrack);
    if (this.onTrackChange) {
      this.onTrackChange(prevTrack);
    }
  }

  private seekBackward(): void {
    if (!this.currentTrack) return;
    
    const isPlaceholder = this.checkIfPlaceholder(this.currentTrack.encoded_audio);
    
    if (isPlaceholder) {
      // Для заглушек работаем с симулированным временем
      this.simulatedCurrentTime = Math.max(0, this.simulatedCurrentTime - 10);
      this.updateProgressForPlaceholder();
      const progressBar = this.container.querySelector(".player-progress-bar") as HTMLDivElement;
      const currentTimeElement = this.container.querySelector(".player-current-time");
      
      if (progressBar && this.currentTrack.duration) {
        const progress = (this.simulatedCurrentTime / this.currentTrack.duration) * 100;
        progressBar.style.width = `${progress}%`;
      }
      
      if (currentTimeElement) {
        currentTimeElement.textContent = this.formatTime(this.simulatedCurrentTime);
      }
    } else if (this.audioElement.duration) {
      this.audioElement.currentTime = Math.max(0, this.audioElement.currentTime - 10);
    }
  }

  private seekForward(): void {
    if (!this.currentTrack) return;
    
    const isPlaceholder = this.checkIfPlaceholder(this.currentTrack.encoded_audio);
    
    if (isPlaceholder) {
      // Для заглушек работаем с симулированным временем
      this.simulatedCurrentTime = Math.min(
        this.currentTrack.duration,
        this.simulatedCurrentTime + 10
      );
      this.updateProgressForPlaceholder();
      const progressBar = this.container.querySelector(".player-progress-bar") as HTMLDivElement;
      const currentTimeElement = this.container.querySelector(".player-current-time");
      
      if (progressBar && this.currentTrack.duration) {
        const progress = (this.simulatedCurrentTime / this.currentTrack.duration) * 100;
        progressBar.style.width = `${progress}%`;
      }
      
      if (currentTimeElement) {
        currentTimeElement.textContent = this.formatTime(this.simulatedCurrentTime);
      }
    } else if (this.audioElement.duration) {
      this.audioElement.currentTime = Math.min(
        this.audioElement.duration,
        this.audioElement.currentTime + 10
      );
    }
  }

  private toggleRepeat(): void {
    this.isRepeating = !this.isRepeating;
    this.updateRepeatButton();
  }

  private updateRepeatButton(): void {
    // Ищем кнопку повтора по alt тексту иконки
    const repeatIcons = this.container.querySelectorAll(".player-control-icon[alt='Повтор']");
    if (repeatIcons.length > 0) {
      const repeatBtn = repeatIcons[0].closest(".player-control-button") as HTMLButtonElement;
      if (repeatBtn) {
        if (this.isRepeating) {
          repeatBtn.classList.add("active");
        } else {
          repeatBtn.classList.remove("active");
        }
      }
    }
  }

  private updateHeartButton(): void {
    const heartButton = this.container.querySelector(".player-heart-button");
    if (heartButton && this.currentTrack) {
      const isFavorite = this.favoriteIds.includes(this.currentTrack.id);
      if (isFavorite) {
        heartButton.classList.add("active");
      } else {
        heartButton.classList.remove("active");
      }
    }
  }

  getElement(): HTMLDivElement {
    return this.container;
  }
}
