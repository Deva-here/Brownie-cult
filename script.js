/**
 * Brownie Cult - Interactive Experience
 * Scroll-based image progression & Scroll Reveal Logic
 */

const canvas = document.getElementById("hero-canvas");
const context = canvas.getContext("2d");
const loadingIndicator = document.getElementById("loading-indicator");
const heroContent = document.querySelector(".hero-content");
const header = document.getElementById("main-header");
const scrollToTopBtn = document.getElementById("scroll-to-top");
const hamburger = document.querySelector(".hamburger");
const mobileOverlay = document.querySelector(".mobile-nav-overlay");
const closeNav = document.querySelector(".close-nav");
const mobileNavLinks = document.querySelectorAll(".mobile-nav-links a");

// Animation Configuration
const frameCount = 166;
const currentFrame = (index) => 
  `assets/Hero_frames/ezgif-frame-${index.toString().padStart(3, '0')}.webp`;

// State
const images = [];
const animationState = {
  frameIndex: 1,
  loadedCount: 0,
  scrollFraction: 0,
  targetFrame: 1,
  currentFrame: 1
};

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Preload all images
 */
const preloadImages = () => {
  const progressFill = document.getElementById("load-progress");
  return new Promise((resolve) => {
    for (let i = 1; i <= frameCount; i++) {
      const img = new Image();
      img.src = currentFrame(i);
      img.onload = () => {
        animationState.loadedCount++;
        if (progressFill) {
          progressFill.style.width = Math.round((animationState.loadedCount / frameCount) * 100) + "%";
        }
        if (animationState.loadedCount === frameCount) resolve();
      };
      images.push(img);
    }
  });
};

/**
 * Responsive Canvas Sizing
 */
const resizeCanvas = () => {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  context.scale(dpr, dpr);
  render(animationState.currentFrame);
};

/**
 * Render Frame
 */
const render = (index) => {
  const img = images[Math.round(index) - 1];
  if (!img) return;
  
  const rect = canvas.getBoundingClientRect();
  const canvasWidth = rect.width;
  const canvasHeight = rect.height;
  
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;
  
  let drawWidth, drawHeight, xOffset, yOffset;
  
  if (canvasRatio > imgRatio) {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    xOffset = 0;
    yOffset = (canvasHeight - drawHeight) / 2;
  } else {
    drawHeight = canvasHeight;
    drawWidth = canvasHeight * imgRatio;
    xOffset = (canvasWidth - drawWidth) / 2;
    yOffset = 0;
  }
  
  context.drawImage(img, xOffset, yOffset, drawWidth, drawHeight);
  
  // Hero Content Fade
  const fadeStart = 0.85;
  let opacity = 1;
  if (animationState.scrollFraction > fadeStart) {
    opacity = Math.max(0, 1 - ((animationState.scrollFraction - fadeStart) / (1 - fadeStart)));
  }
  if (heroContent) heroContent.style.opacity = opacity;
};

/**
 * Smooth Animation Loop
 */
const updateAnimation = () => {
  if (prefersReducedMotion) {
    animationState.currentFrame = animationState.targetFrame;
  } else {
    const diff = animationState.targetFrame - animationState.currentFrame;
    if (Math.abs(diff) > 0.1) {
      animationState.currentFrame += diff * 0.15;
    } else {
      animationState.currentFrame = animationState.targetFrame;
    }
  }
  render(animationState.currentFrame);
  requestAnimationFrame(updateAnimation);
};

/**
 * Handle Scroll
 */
const handleScroll = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  
  // 1. Hero Animation Logic (Apple-style scroll scrub)
  const heroContainer = document.querySelector('.scroll-container');
  const heroHeight = heroContainer.offsetHeight;
  const viewportHeight = window.innerHeight;
  
  // Animation works on all devices
  animationState.scrollFraction = Math.max(0, Math.min(1, scrollTop / (heroHeight - viewportHeight)));
  animationState.targetFrame = Math.max(1, Math.min(frameCount, Math.floor(animationState.scrollFraction * (frameCount - 1)) + 1));

  // 2. Choreography: Fade in content
  const fadeInThreshold = 0.1; // Lower threshold for faster visibility on mobile
  const fadeOutThreshold = 0.85;
  
  if (animationState.scrollFraction > fadeInThreshold && animationState.scrollFraction < fadeOutThreshold) {
    heroContent.classList.add('active');
    heroContent.style.opacity = "1";
  } else if (animationState.scrollFraction >= fadeOutThreshold) {
    // Smooth fade out at the end
    const fadeOutOpacity = Math.max(0, 1 - ((animationState.scrollFraction - fadeOutThreshold) / (1 - fadeOutThreshold)));
    heroContent.style.opacity = fadeOutOpacity;
  } else if (animationState.scrollFraction <= 0.01 && window.innerWidth < 768) {
    // On mobile at page load, show content immediately
    heroContent.classList.add('active');
    heroContent.style.opacity = "1";
  } else {
    heroContent.classList.remove('active');
    heroContent.style.opacity = "0";
  }

  // 3. Navbar Background Change
  if (scrollTop > (heroHeight - 100)) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }

  // 4. Scroll to Top Button Visibility
  if (scrollTop > 600) {
    scrollToTopBtn.classList.add('show');
  } else {
    scrollToTopBtn.classList.remove('show');
  }

  // 5. Scroll Reveal Logic for other sections (fallback if observer not supported)
  if (!('IntersectionObserver' in window)) {
    const reveals = document.querySelectorAll('.reveal');
    reveals.forEach(el => {
      const elementTop = el.getBoundingClientRect().top;
      const elementVisible = 150;
      if (elementTop < viewportHeight - elementVisible) {
        el.classList.add('active');
      }
    });
  }
};

/**
 * Initialize
 */
const init = async () => {
  try {
    // Detect mobile/low-memory early
    const isMobile = window.innerWidth < 768;
    const isLowMemory = navigator.deviceMemory && navigator.deviceMemory < 4;

    // Load images for all devices
    await preloadImages();
    
    if (loadingIndicator) {
      loadingIndicator.style.opacity = "0";
      setTimeout(() => {
        loadingIndicator.style.visibility = "hidden";
      }, 800);
    }
    
    // Setup canvas and animation for all devices
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });
    requestAnimationFrame(updateAnimation);
    
    window.addEventListener("scroll", handleScroll, { passive: true });

    // Hamburger Logic
    hamburger.addEventListener("click", () => {
        mobileOverlay.classList.add("open");
        document.body.style.overflow = "hidden";
    });

    const closeMenu = () => {
        mobileOverlay.classList.remove("open");
        document.body.style.overflow = "auto";
    };

    closeNav.addEventListener("click", closeMenu);
    mobileNavLinks.forEach(link => link.addEventListener("click", closeMenu));

    // Scroll to Top Logic
    scrollToTopBtn.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });

    // Intersection Observer for Active Nav and Reveal
    const observerOptions = {
        threshold: 0.2
    };

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Reveal section
                entry.target.classList.add("active");
                
                // Active Nav Highlight
                const id = entry.target.getAttribute("id");
                const navLinks = document.querySelectorAll(".nav-links a");
                navLinks.forEach(link => {
                    link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
                });
            }
        });
    }, observerOptions);

    document.querySelectorAll("section[id]").forEach(section => {
        sectionObserver.observe(section);
    });
    
    // Trigger initial scroll check
    handleScroll();
    
  } catch (error) {
    console.error("Init failed:", error);
  }
};

init();
