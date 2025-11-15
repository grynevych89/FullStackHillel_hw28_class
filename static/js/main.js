class Slider {
  constructor(container, config = {}) {
    this.container = container;
    this.config = {
      autoplay: config.autoplay ?? true,
      autoplayDelay: config.autoplayDelay || 3000,
      showDots: config.showDots ?? true,
      showNavButtons: config.showNavButtons ?? true,
      showPlayPause: config.showPlayPause ?? true,
      loop: config.loop ?? true,
      keyboard: config.keyboard ?? true,
      pauseOnHover: config.pauseOnHover ?? false,
    };

    this.currentIndex = 0;
    this.isPlaying = this.config.autoplay;
    this.intervalId = null;
    this.isHovered = false;

    this.wrapper = container.querySelector(".slider-wrapper");
    this.slidesContainer = container.querySelector(".slides");
    this.slides = this.slidesContainer.querySelectorAll(".slide");
    this.slidesCount = this.slides.length;

    this.init();
  }

  init() {
    this.createControls();
    this.attachEventListeners();
    if (this.config.autoplay) {
      this.startAutoplay();
    }
  }

  createControls() {
    if (this.config.showNavButtons) {
      this.prevBtn = this.createButton("nav-btn prev-btn", "‹");
      this.nextBtn = this.createButton("nav-btn next-btn", "›");
      this.wrapper.appendChild(this.prevBtn);
      this.wrapper.appendChild(this.nextBtn);
    }

    this.controlsContainer = document.createElement("div");
    this.controlsContainer.className = "controls";

    if (this.config.showDots) {
      this.dotsContainer = document.createElement("div");
      this.dotsContainer.className = "dots";
      this.createDots();
      this.controlsContainer.appendChild(this.dotsContainer);
    }

    if (this.config.showPlayPause) {
      this.playPauseBtn = this.createButton("play-pause-btn", "⏸ Пауза");
      this.controlsContainer.appendChild(this.playPauseBtn);
    }

    this.container.appendChild(this.controlsContainer);
  }

  createButton(className, text) {
    const button = document.createElement("button");
    button.className = className;
    button.textContent = text;
    return button;
  }

  createDots() {
    for (let i = 0; i < this.slidesCount; i++) {
      const dot = document.createElement("button");
      dot.className = "dot";
      if (i === 0) dot.classList.add("active");
      dot.dataset.index = i;
      this.dotsContainer.appendChild(dot);
    }
  }

  attachEventListeners() {
    if (this.prevBtn) {
      this.prevBtn.addEventListener("click", () => this.prev());
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener("click", () => this.next());
    }

    if (this.playPauseBtn) {
      this.playPauseBtn.addEventListener("click", () => this.toggleAutoplay());
    }

    if (this.dotsContainer) {
      this.dotsContainer.addEventListener("click", (e) => {
        if (e.target.classList.contains("dot")) {
          const index = parseInt(e.target.dataset.index);
          this.goTo(index);
        }
      });
    }

    if (this.config.keyboard) {
      document.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") this.prev();
        if (e.key === "ArrowRight") this.next();
      });
    }

    if (this.config.pauseOnHover) {
      this.container.addEventListener("mouseenter", () => {
        this.isHovered = true;
        if (this.isPlaying) {
          this.pauseAutoplay();
        }
      });

      this.container.addEventListener("mouseleave", () => {
        this.isHovered = false;
        if (this.isPlaying) {
          this.resumeAutoplay();
        }
      });
    }
  }

  goTo(index) {
    if (this.config.loop) {
      this.currentIndex = (index + this.slidesCount) % this.slidesCount;
    } else {
      this.currentIndex = Math.max(0, Math.min(index, this.slidesCount - 1));
    }
    this.updateSlidePosition();
    this.updateDots();
  }

  next() {
    this.goTo(this.currentIndex + 1);
  }

  prev() {
    this.goTo(this.currentIndex - 1);
  }

  updateSlidePosition() {
    const translateX = -this.currentIndex * 100;
    this.slidesContainer.style.transform = `translateX(${translateX}%)`;
  }

  updateDots() {
    if (!this.dotsContainer) return;
    const dots = this.dotsContainer.querySelectorAll(".dot");
    dots.forEach((dot, index) => {
      dot.classList.toggle("active", index === this.currentIndex);
    });
  }

  startAutoplay() {
    if (this.intervalId) return;
    this.isPlaying = true;
    this.intervalId = setInterval(() => this.next(), this.config.autoplayDelay);
    if (this.playPauseBtn) {
      this.playPauseBtn.textContent = "⏸ Пауза";
    }
  }

  stopAutoplay() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isPlaying = false;
    if (this.playPauseBtn) {
      this.playPauseBtn.textContent = "▶ Старт";
    }
  }

  pauseAutoplay() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  resumeAutoplay() {
    if (!this.intervalId && this.isPlaying) {
      this.intervalId = setInterval(
        () => this.next(),
        this.config.autoplayDelay
      );
    }
  }

  toggleAutoplay() {
    if (this.isPlaying) {
      this.stopAutoplay();
    } else {
      this.startAutoplay();
    }
  }
}

class TouchSlider extends Slider {
  constructor(container, config) {
    super(container, config);

    this.isDragging = false;
    this.startPos = 0;
    this.currentTranslate = 0;
    this.prevTranslate = 0;

    this.initTouchEvents();
  }

  initTouchEvents() {
    this.slidesContainer.addEventListener("touchstart", (e) =>
      this.touchStart(e)
    );
    this.slidesContainer.addEventListener("touchmove", (e) =>
      this.touchMove(e)
    );
    this.slidesContainer.addEventListener("touchend", () => this.touchEnd());

    this.slidesContainer.addEventListener("mousedown", (e) =>
      this.touchStart(e)
    );
    this.slidesContainer.addEventListener("mousemove", (e) =>
      this.touchMove(e)
    );
    this.slidesContainer.addEventListener("mouseup", () => this.touchEnd());
    this.slidesContainer.addEventListener("mouseleave", () => {
      if (this.isDragging) this.touchEnd();
    });

    this.slidesContainer.addEventListener("dragstart", (e) =>
      e.preventDefault()
    );
  }

  getPositionX(e) {
    return e.type.includes("mouse") ? e.pageX : e.touches[0].clientX;
  }

  touchStart(e) {
    this.isDragging = true;
    this.startPos = this.getPositionX(e);
    this.slidesContainer.style.transition = "none";
    this.slidesContainer.style.cursor = "grabbing";
  }

  touchMove(e) {
    if (!this.isDragging) return;
    const currentPosition = this.getPositionX(e);
    this.currentTranslate =
      this.prevTranslate + currentPosition - this.startPos;
    const percentage =
      (this.currentTranslate / this.slidesContainer.offsetWidth) * 100;
    const baseTranslate = -this.currentIndex * 100;
    this.slidesContainer.style.transform = `translateX(${
      baseTranslate + percentage
    }%)`;
  }

  touchEnd() {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.slidesContainer.style.transition =
      "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)";
    this.slidesContainer.style.cursor = "grab";

    const movedBy = this.currentTranslate - this.prevTranslate;
    const threshold = 50;

    if (movedBy < -threshold && this.currentIndex < this.slidesCount - 1) {
      this.next();
    } else if (movedBy > threshold && this.currentIndex > 0) {
      this.prev();
    } else {
      this.updateSlidePosition();
    }

    this.prevTranslate = 0;
    this.currentTranslate = 0;
  }
}

class AdvancedSlider extends TouchSlider {
  constructor(container, config) {
    super(container, config);
    this.addProgressBar();
  }

  addProgressBar() {
    if (!this.config.autoplay) return;

    this.progressBar = document.createElement("div");
    this.progressBar.className = "progress-bar";
    this.progressBar.innerHTML = '<div class="progress-fill"></div>';
    this.wrapper.appendChild(this.progressBar);
    this.progressFill = this.progressBar.querySelector(".progress-fill");
  }

  startAutoplay() {
    super.startAutoplay();
    if (this.progressFill) {
      this.progressFill.style.animation = `progress ${this.config.autoplayDelay}ms linear infinite`;
    }
  }

  stopAutoplay() {
    super.stopAutoplay();
    if (this.progressFill) {
      this.progressFill.style.animation = "none";
    }
  }

  pauseAutoplay() {
    super.pauseAutoplay();
    if (this.progressFill) {
      this.progressFill.style.animationPlayState = "paused";
    }
  }

  resumeAutoplay() {
    super.resumeAutoplay();
    if (this.progressFill) {
      this.progressFill.style.animationPlayState = "running";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const sliderContainer = document.getElementById("slider1");

  const slider = new AdvancedSlider(sliderContainer, {
    autoplay: true,
    autoplayDelay: 3000,
    showDots: true,
    showNavButtons: true,
    showPlayPause: true,
    loop: true,
    keyboard: true,
    pauseOnHover: true,
  });
});
