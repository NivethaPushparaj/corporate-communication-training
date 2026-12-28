(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];

  /* Theme */
  const savedTheme = localStorage.getItem("lexora-theme");
  const initialTheme = savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.dataset.theme = initialTheme;

  function updateThemeIcons(){
    const isDark = root.dataset.theme === "dark";
    $$("#themeToggle, #themeToggleMobile").forEach(btn => {
      btn.innerHTML = `<i class="fa-solid ${isDark ? "fa-moon" : "fa-sun"}"></i>`;
      btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    });
  }
  function toggleTheme(){
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("lexora-theme", root.dataset.theme);
    updateThemeIcons();
  }
  $$("#themeToggle, #themeToggleMobile").forEach(btn => btn.addEventListener("click", toggleTheme));
  updateThemeIcons();

  /* RTL */
  const savedDir = localStorage.getItem("lexora-dir") || "ltr";
  root.dir = savedDir;
  function syncRTL(){
    const isRTL = root.dir === "rtl";
    $$("#rtlToggle, #rtlToggleMobile").forEach(btn => btn.setAttribute("aria-pressed", String(isRTL)));
  }
  function toggleRTL(){
    root.dir = root.dir === "rtl" ? "ltr" : "rtl";
    localStorage.setItem("lexora-dir", root.dir);
    syncRTL();
  }
  $$("#rtlToggle, #rtlToggleMobile").forEach(btn => btn.addEventListener("click", toggleRTL));
  syncRTL();

  /* Desktop dropdowns */
  $$(".dropdown-trigger").forEach(trigger => {
    trigger.addEventListener("click", e => {
      e.stopPropagation();
      const parent = trigger.closest(".has-dropdown");
      $$(".has-dropdown").forEach(item => { if(item !== parent) item.classList.remove("open"); });
      parent.classList.toggle("open");
      trigger.setAttribute("aria-expanded", parent.classList.contains("open"));
    });
  });
  document.addEventListener("click", () => {
    $$(".has-dropdown").forEach(item => item.classList.remove("open"));
    $$(".dropdown-trigger").forEach(btn => btn.setAttribute("aria-expanded","false"));
  });

  /* Mobile navigation */
  const menuToggle = $("#menuToggle");
  const mobilePanel = $("#mobilePanel");
  if(menuToggle && mobilePanel){
    menuToggle.addEventListener("click", () => {
      const open = mobilePanel.classList.toggle("open");
      body.classList.toggle("menu-open", open);
      mobilePanel.setAttribute("aria-hidden", String(!open));
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.innerHTML = `<i class="fa-solid ${open ? "fa-xmark" : "fa-bars"}"></i>`;
    });
  }
  $$(".mobile-parent").forEach(btn => {
    btn.addEventListener("click", () => {
      const group = btn.closest(".mobile-nav-group");
      const open = group.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  $$(".mobile-panel a").forEach(a => a.addEventListener("click", () => {
    if(mobilePanel){
      mobilePanel.classList.remove("open");
      body.classList.remove("menu-open");
      mobilePanel.setAttribute("aria-hidden","true");
      if(menuToggle){
        menuToggle.setAttribute("aria-expanded","false");
        menuToggle.innerHTML = `<i class="fa-solid fa-bars"></i>`;
      }
    }
  }));

  /* Progress bar + back to top */
  const progress = $(".site-progress span");
  const backTop = $("#backToTop");
  const updateScrollUI = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    if(progress) progress.style.width = `${ratio * 100}%`;
    if(backTop) backTop.classList.toggle("show", window.scrollY > window.innerHeight * .55);
  };
  window.addEventListener("scroll", updateScrollUI, {passive:true});
  updateScrollUI();
  backTop?.addEventListener("click", () => window.scrollTo({top:0, behavior:"smooth"}));

  /* AOS */
  if(window.AOS){
    AOS.init({
      duration: 850,
      easing: "ease-out-cubic",
      once: true,
      offset: 70,
      disable: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
    });
  }

  /* HERO SLIDER â€” auto-rotating full-bleed slides with card navigation.
     Vanilla JS, independent of GSAP so it always runs. */
  (function initHeroSlider(){
    const section = $(".hero-slider");
    const track = $("#heroTrack");
    if(!section || !track) return;
    const slides = $$(".hero-slide", track);
    const cards = $$(".hero-card", section);
    const prevBtn = $("#heroPrev");
    const nextBtn = $("#heroNext");
    const currentLabel = $("#heroCurrentNum");
    const totalLabel = $("#heroTotalNum");
    const progressBar = $("#heroProgressBar");
    const total = slides.length;
    if(!total) return;

    const AUTOPLAY_MS = 5500;
    const heroReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = 0;
    let timer = null;

    if(totalLabel) totalLabel.textContent = String(total).padStart(2,"0");

    function render(){
      track.style.transform = `translateX(-${current * 100}%)`;
      slides.forEach((slide,i) => slide.classList.toggle("active", i === current));
      cards.forEach((card,i) => card.classList.toggle("active", i === current));
      if(currentLabel) currentLabel.textContent = String(current+1).padStart(2,"0");
    }

    function startProgress(){
      if(!progressBar || heroReduceMotion) return;
      progressBar.style.transition = "none";
      progressBar.style.width = "0%";
      requestAnimationFrame(() => {
        progressBar.style.transition = `width ${AUTOPLAY_MS}ms linear`;
        progressBar.style.width = "100%";
      });
    }

    function restartAutoplay(){
      clearInterval(timer);
      startProgress();
      if(heroReduceMotion) return;
      timer = setInterval(() => goTo(current+1), AUTOPLAY_MS);
    }

    function goTo(index){
      current = (index + total) % total;
      render();
      restartAutoplay();
    }

    prevBtn?.addEventListener("click", () => goTo(current-1));
    nextBtn?.addEventListener("click", () => goTo(current+1));
    cards.forEach(card => {
      card.addEventListener("click", () => {
        const idx = Number(card.dataset.goto);
        if(!Number.isNaN(idx)) goTo(idx);
      });
    });

    section.addEventListener("mouseenter", () => clearInterval(timer));
    section.addEventListener("mouseleave", () => restartAutoplay());
    section.setAttribute("tabindex","0");
    section.addEventListener("keydown", e => {
      if(e.key === "ArrowRight") goTo(current+1);
      if(e.key === "ArrowLeft") goTo(current-1);
    });

    render();
    restartAutoplay();
  })();

  /* GSAP - Enhanced Animations */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(window.gsap && window.ScrollTrigger && !reduceMotion){
    gsap.registerPlugin(ScrollTrigger);

    /* WHY SECTION - Parallax with floating notes animation */
    gsap.from(".why-media", {
      x: -50, opacity:0, duration:1,
      scrollTrigger:{trigger:".why", start:"top 75%", end:"top 35%", scrub:1}
    });
    gsap.from(".why-copy", {
      x: 50, opacity:0, duration:1,
      scrollTrigger:{trigger:".why", start:"top 75%", end:"top 35%", scrub:1}
    });
    $$(".floating-note").forEach((note, i) => {
      gsap.to(note, {
        y: -15 + (i * 8),
        duration: 2 + i * 0.3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
      });
    });
    $$(".feature-line").forEach((line, i) => {
      gsap.from(line, {
        x: -30, opacity:0, duration:.6,
        scrollTrigger:{trigger:".feature-list", start:"top 80%", end:"top 40%", scrub:1},
        delay: i * 0.1
      });
    });

    /* FRAMEWORK SECTION - Interactive constellation */
    gsap.from(".framework-visual", {
      scale:0.8, opacity:0, duration:1.2,
      scrollTrigger:{trigger:".framework", start:"top 70%", end:"top 30%", scrub:1}
    });
    $$(".framework-skill").forEach((skill, i) => {
      gsap.from(skill, {
        x: i % 2 === 0 ? -50 : 50, opacity:0, duration:.8,
        scrollTrigger:{trigger:".framework-constellation", start:"top 75%", end:"top 35%", scrub:1},
        delay: i * 0.15
      });
      skill.addEventListener("mouseenter", () => {
        gsap.to(skill, {scale:1.05, duration:.3, ease:"power2.out"});
      });
      skill.addEventListener("mouseleave", () => {
        gsap.to(skill, {scale:1, duration:.3, ease:"power2.out"});
      });
    });

    /* PROGRAMS SECTION - Dynamic panel reveal */
    $$(".program-panel").forEach((panel, i) => {
      gsap.from(panel, {
        y: 150 + i*40, opacity:0, rotate: i % 2 ? 3 : -3, scale:0.9,
        scrollTrigger:{trigger:".program-scene", start:"top 80%", end:"top 30%", scrub:1.2},
        delay: i * 0.1
      });
      panel.addEventListener("mouseenter", () => {
        gsap.to(panel, {scale:1.03, rotate:0, duration:.4, ease:"power2.out"});
        gsap.to(panel.querySelector("img"), {scale:1.1, duration:.5});
      });
      panel.addEventListener("mouseleave", () => {
        gsap.to(panel, {scale:1, rotate:i % 2 ? 2 : -2, duration:.4, ease:"power2.out"});
        gsap.to(panel.querySelector("img"), {scale:1, duration:.5});
      });
    });

    /* CASE STUDIES - Dynamic carousel animations */
    gsap.from(".case-story", {
      y: 80, opacity:0, duration:1,
      scrollTrigger:{trigger:".cases", start:"top 75%", end:"top 35%", scrub:1}
    });
    gsap.from(".case-number", {
      scale:0, opacity:0, duration:1, ease:"elastic.out(1,0.5)",
      scrollTrigger:{trigger:".cases", start:"top 70%", end:"top 40%", scrub:1}
    });

    /* SECTION 08 â€” 3-zone pinned layout: cards sit in fixed left/right
       columns from the start (no runtime position math), so nothing can
       overlap the center cutout or crowd together. Scroll only pins the
       section and reveals cards + image via opacity/transform. */
    (() => {
      const journey = document.querySelector(".journey-split");
      const stage = journey?.querySelector(".journey-stage");
      const image = journey?.querySelector(".journey-stage-image");
      const floats = journey ? $$(".journey-float", journey) : [];
      if(!journey || !stage || !image || !floats.length) return;

      const isDesktop = () => window.matchMedia("(min-width:1024px)").matches;

      if(isDesktop()){
        journey.classList.add("is-ready");

        /* The header is fixed, so the pinned choreography starts below it. */
        const headerOffset = () => {
          const header = document.querySelector(".site-header");
          return header ? header.getBoundingClientRect().height : 78;
        };

        gsap.set(image, { scale:.96 });
        floats.forEach((item, i) => {
          gsap.set(item, {
            opacity:0,
            y: i % 2 === 0 ? 26 : -26 /* left cards rise in, right cards settle down â€” reads as a pair, not a stack */
          });
        });

        const tl = gsap.timeline({
          defaults:{ease:"power2.inOut"},
          scrollTrigger:{
            trigger:stage,
            start:() => `top ${headerOffset()}px`,
            end:"+=2600",
            scrub:2.2,
            pin:true,
            pinSpacing:true,
            anticipatePin:1,
            invalidateOnRefresh:true,
            snap:{
              snapTo:"labelsDirectional",
              duration:{min:.18,max:.42},
              delay:0.03,
              ease:"power2.out",
              directional:true
            }
          }
        });

        /* IMAGE-ONLY OPENING â€” then each scroll snap reveals exactly one
           training card in place. The labels are the deliberate stopping
           points, so a normal single wheel gesture moves to the next card. */
        tl.addLabel("image");
        tl.to({}, {duration:.85});

        floats.forEach((item, i) => {
          tl.to(item, { opacity:1, y:0, duration:1, ease:"power2.out" });
          /* Snap after the card has fully arrived, so one wheel gesture
             lands on a completely readable card rather than its start. */
          tl.addLabel(`card${i + 1}`);
          tl.to({}, {duration:.38});
        });

        /* Final hold: all four cards remain visible before Section 09. */
        tl.addLabel("complete");
        tl.to({}, {duration:.75});

        /* Subtle scale/parallax on the cutout while the choreography runs. */
        gsap.to(image, {
          scale:1,
          y:"-1vh",
          ease:"none",
          scrollTrigger:{
            trigger:stage,
            start:() => `top ${headerOffset()}px`,
            end:"+=2600",
            scrub:2.2,
            invalidateOnRefresh:true
          }
        });

        gsap.to(image.querySelector("img"), {
          scale:1,
          filter:"grayscale(0%)",
          ease:"none",
          scrollTrigger:{
            trigger:stage,
            start:() => `top ${headerOffset()+80}px`,
            end:"+=2200",
            scrub:2.5,
            invalidateOnRefresh:true
          }
        });

        gsap.from(".journey-proof", {
          y:60,
          opacity:0,
          ease:"power2.out",
          scrollTrigger:{
            trigger:".journey-proof",
            start:"top 92%",
            end:"top 72%",
            scrub:1.4,
            invalidateOnRefresh:true
          }
        });
      } else {
        /* Mobile and tablet: normal document flow, no pin or scroll reveals. */
        gsap.set([...floats, image], { opacity:1, y:0, x:0, scale:1, clearProps:"transform" });
        floats.forEach(item => item.style.opacity = "1");
        image.style.opacity = "1";
      }

      floats.forEach(item => {
        item.addEventListener("mouseenter", () => {
          if(!isDesktop()) return;
          gsap.to(item, {
            scale:1.025,
            duration:.3,
            ease:"power2.out",
            overwrite:false
          });
        });
        item.addEventListener("mouseleave", () => {
          if(!isDesktop()) return;
          gsap.to(item, {
            scale:1,
            duration:.5,
            ease:"power2.out",
            overwrite:false
          });
        });
      });
    })();

    /* FINAL CTA SECTION - Epic reveal */
    gsap.from(".final-content", {
      y: 60, opacity:0, duration:1,
      scrollTrigger:{trigger:".final-cta", start:"top 70%", end:"top 30%", scrub:1}
    });
    gsap.from(".final-image", {
      scale:0.85, opacity:0, duration:1.2,
      scrollTrigger:{trigger:".final-cta", start:"top 75%", end:"top 35%", scrub:1}
    });
    gsap.from(".final-ghost", {
      xPercent:-15, opacity:0, duration:1.5,
      scrollTrigger:{trigger:".final-cta", start:"top bottom", end:"bottom top", scrub:1.5}
    });
    gsap.from(".final-orbit", {
      scale:0, rotation:180, duration:2, ease:"power3.out",
      scrollTrigger:{trigger:".final-cta", start:"top 70%", end:"top 30%", scrub:1}
    });

    /* PARALLAX EFFECTS - Enhanced */
    $$(".hero [data-parallax], .why [data-parallax], .framework [data-parallax], .programs [data-parallax], .delivery [data-parallax], .outcomes [data-parallax], .cases [data-parallax], .journey [data-parallax], .final-cta [data-parallax]").forEach(el => {
      const amount = Number(el.dataset.parallax || .2) * 150;
      gsap.to(el, {
        y: amount,
        ease:"none",
        scrollTrigger:{trigger:el.closest("section"), start:"top bottom", end:"bottom top", scrub:1.5}
      });
    });

    /* MAGNETIC BUTTON EFFECT */
    $$(".text-cta, .login-link").forEach(btn => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        gsap.to(btn, {x: x * 0.2, y: y * 0.2, duration:0.3, ease:"power2.out"});
      });
      btn.addEventListener("mouseleave", () => {
        gsap.to(btn, {x:0, y:0, duration:0.5, ease:"elastic.out(1,0.3)"});
      });
    });

    /* STAGGERED TEXT REVEAL */
    $$(".section-title, .display-title").forEach(title => {
      gsap.from(title, {
        y: 50, opacity:0, duration:0.8,
        scrollTrigger:{trigger:title, start:"top 85%", end:"top 60%", scrub:1}
      });
    });

  } else {
    $$(".reveal-up").forEach(el => {el.style.opacity="1";el.style.transform="none"});
  }

  /* Section 05 â€” Live outcomes dashboard */
  (() => {
    const section = $("#outcomes");
    if(!section) return;

    const numbers = $$("[data-count]", section);
    const fills = $$(".progress-fill, .ring-fill", section);
    const chartLine = $(".chart-line", section);
    const dashboard = $(".dashboard-stage", section);
    const kpis = $$(".kpi-card", section);

    const countMap = new Map();
    const formatValue = (value, raw) => {
      if(raw === 3) return "3";
      return value;
    };

    function animateNumber(el){
      const rawTarget = Number(el.dataset.count || 0);
      if(!Number.isFinite(rawTarget) || el.dataset.done === "true") return;
      el.dataset.done = "true";
      const suffix = rawTarget === 3 ? "" : "%";
      const duration = 1400;
      const start = performance.now();

      function tick(now){
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(rawTarget * eased);
        el.textContent = formatValue(value, rawTarget) + suffix;
        if(progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    function animateProgress(el){
      const target = Number(el.dataset.progress || 0);
      if(!target || el.dataset.filled === "true") return;
      el.dataset.filled = "true";
      const start = performance.now();
      const duration = 1600;

      function tick(now){
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;
        el.style.width = `${value}%`;
        if(progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    function animateRing(el){
      const target = Number(el.dataset.progress || 0);
      const radius = 48;
      const circumference = 2 * Math.PI * radius;
      el.style.strokeDasharray = String(circumference);
      el.style.strokeDashoffset = String(circumference);
      const start = performance.now();
      const duration = 1700;

      function tick(now){
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const offset = circumference * (1 - (target / 100) * eased);
        el.style.strokeDashoffset = `${offset}`;
        if(progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    function revealDashboard(){
      if(!section.classList.contains("is-visible")){
        section.classList.add("is-visible");
        fills.forEach(fill => {
          const target = Number(fill.dataset.progress || 0);
          if(target) {
            fill.style.setProperty("--final-progress", `${target}%`);
            fill.style.width = `${target}%`;
          }
        });
        if(chartLine){
          chartLine.style.strokeDashoffset = "0";
        }
        numbers.forEach(el => animateNumber(el));
      }
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if(entry.isIntersecting) revealDashboard();
      });
    }, { threshold: 0.25 });

    observer.observe(section);

    if(dashboard){
      dashboard.addEventListener("pointermove", (event) => {
        const rect = dashboard.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
        kpis.forEach((card, index) => {
          const depth = (index + 1) * 2.5;
          card.style.transform = `translate3d(${x * (index + 1) * 0.4}px, ${y * (index + 1) * 0.4 - depth}px, 0)`;
        });
      });

      dashboard.addEventListener("pointerleave", () => {
        kpis.forEach(card => {
          card.style.transform = "translate3d(0, 0, 0)";
        });
      });
    }

    fills.forEach(fill => {
      const target = Number(fill.dataset.progress || 0);
      if(target) {
        fill.style.width = "0%";
      }
    });

    const ringFill = $(".ring-fill", section);
    if(ringFill) animateRing(ringFill);
    if(chartLine) chartLine.style.strokeDashoffset = String(chartLine.getTotalLength() || 700);
    numbers.forEach(el => {
      const target = Number(el.dataset.count || 0);
      const suffix = target === 3 ? "" : "%";
      el.textContent = "0" + suffix;
    });
  })();

  /* Section 3 â€” communication framework interactions */
  const frameworkDetail = $("#frameworkDetail");
  const frameworkSkills = $$(".framework-skill");
  const frameworkSkillData = {
    "Business English": ["01 / FOCUS","Business English","Build clarity, confidence and precision for meetings, emails, calls and client-facing communication."],
    "Presentation Skills": ["02 / FOCUS","Presentation Skills","Structure ideas, command attention and present with confidence when the stakes are high."],
    "Workplace Communication": ["03 / FOCUS","Workplace Communication","Make everyday conversations, collaboration and feedback clearer and more productive."],
    "Leadership Communication": ["04 / FOCUS","Leadership Communication","Develop the presence and language needed to lead teams through change and decisions."]
  };
  frameworkSkills.forEach(skill => {
    const trigger = $(".framework-skill-trigger", skill);
    trigger?.addEventListener("click", () => {
      frameworkSkills.forEach(item => item.classList.remove("active"));
      skill.classList.add("active");
      const data = frameworkSkillData[skill.dataset.skill];
      if(!data || !frameworkDetail) return;
      const number = $(".detail-number", frameworkDetail);
      const title = $("#frameworkDetailTitle");
      const text = $("#frameworkDetailText");
      if(window.gsap){
        gsap.to([number,title,text], {
          opacity:0, y:10, duration:.16, stagger:.02,
          onComplete:()=>{
            number.textContent=data[0];
            title.textContent=data[1];
            text.textContent=data[2];
            gsap.to([number,title,text], {opacity:1,y:0,duration:.38,stagger:.03});
          }
        });
      } else {
        number.textContent=data[0]; title.textContent=data[1]; text.textContent=data[2];
      }
    });
  });
  frameworkSkills[0]?.classList.add("active");

  /* Section 05 â€” delivery modes: pinned scroll story.
     Desktop: the stage pins, scrolling turns the wheel Online -> On-site -> Hybrid and swaps the right-hand image + copy;
     after the third format the pin releases and the page continues to Section 06.
     Mobile / reduced motion: no pin, the wheel works on hover / tap. */
  (() => {
    const section = $("#delivery");
    if(!section) return;
    const pin = $(".delivery-pin", section);
    const pie = $(".delivery-pie", section);
    const slices = $$(".pie-slice", section);
    const panels = $$(".delivery-panel", section);
    const stepEl = $("#deliveryStep");
    const hint = $("#pieHint");
    if(!pin || !pie || slices.length < 3 || panels.length < 3) return;

    const N = slices.length;
    const desktop = window.matchMedia("(min-width: 981px) and (min-height: 600px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const STEP_VH = .75;                          // scroll distance (in viewport heights) spent on each format

    let on = false, raf = 0, current = -1, range = 1, stepLen = 1;

    /* Turn the whole wheel so the active slice faces the content side (right in LTR, left in RTL). */
    function wheelAngle(i){
      const face = document.documentElement.dir === "rtl" ? 270 : 90;
      const mid = 60;                              // centre of the first slice, measured clockwise from the top
      return face - mid - i * (360 / N);
    }
    function setStep(i, force){
      if(i === current && !force) return;
      const forward = i >= current;
      current = i;
      slices.forEach((sl, k) => {
        const act = k === i;
        sl.classList.toggle("active", act);
        sl.setAttribute("aria-selected", String(act));
        sl.tabIndex = act ? 0 : -1;
      });
      panels.forEach((pn, k) => {
        pn.classList.toggle("active", k === i);
        pn.classList.toggle("is-before", k < i);
        pn.setAttribute("aria-hidden", String(k !== i));
      });
      /* The wheel only turns while scroll drives it. In hover / tap mode it stays still, otherwise the slices
         would slide under the pointer and re-trigger hover. */
      pie.style.setProperty("--wheel-rot", (on ? wheelAngle(i) : 0) + "deg");
      if(stepEl) stepEl.textContent = "0" + (i + 1);
      updateHint();
    }
    function updateHint(){
      if(!hint) return;
      if(on) hint.textContent = current >= N - 1 ? "Keep scrolling to continue." : "Keep scrolling to change format.";
      else hint.textContent = "Select a slice to preview the format.";
    }

    function measure(){
      const vh = window.innerHeight;
      stepLen = vh * STEP_VH;
      range = stepLen * N;
      pin.style.height = (vh + range) + "px";
    }
    function update(){
      raf = 0;
      if(!on) return;
      const top = pin.getBoundingClientRect().top;
      const p = clamp(-top / range);
      const i = Math.min(N - 1, Math.floor(p * N + 1e-6));
      setStep(i);
      pie.style.setProperty("--ring", (p * 100).toFixed(2));
    }
    const request = () => { if(!raf) raf = requestAnimationFrame(update); };

    /* Click / Enter: in pinned mode scroll to the middle of that format's segment; otherwise switch directly. */
    function goTo(i){
      if(!on){ setStep(i); return; }
      const pinTop = pin.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({top: pinTop + (i + .5) * stepLen, behavior: reduce.matches ? "auto" : "smooth"});
    }
    slices.forEach((sl, i) => {
      sl.addEventListener("click", () => goTo(i));
      sl.addEventListener("mouseenter", () => { if(!on) setStep(i); });
      sl.addEventListener("focus", () => { if(!on) setStep(i); });
      sl.addEventListener("keydown", e => {
        const k = e.key;
        if(k !== "ArrowRight" && k !== "ArrowDown" && k !== "ArrowLeft" && k !== "ArrowUp") return;
        e.preventDefault();
        const dir = (k === "ArrowRight" || k === "ArrowDown") ? 1 : -1;
        const n = (i + dir + N) % N;
        slices[n].focus();
        if(on) goTo(n);
      });
    });

    function enable(){
      if(on) return;
      on = true;
      section.classList.add("pin-ready");
      setStep(Math.max(current, 0), true);
      measure(); update(); updateHint();
      window.ScrollTrigger && window.ScrollTrigger.refresh();
    }
    function disable(){
      if(!on) return;
      on = false;
      section.classList.remove("pin-ready");
      pin.style.height = "";
      pie.style.removeProperty("--ring");
      setStep(Math.max(current, 0), true);
      updateHint();
      window.ScrollTrigger && window.ScrollTrigger.refresh();
    }
    function sync(){ if(desktop.matches && !reduce.matches) enable(); else disable(); }
    function remeasure(){ if(on){ measure(); update(); } }

    window.addEventListener("scroll", request, {passive:true});
    window.addEventListener("resize", remeasure);
    window.addEventListener("load", remeasure);
    desktop.addEventListener?.("change", sync);
    reduce.addEventListener?.("change", sync);
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    new MutationObserver(() => { setStep(current < 0 ? 0 : current, true); }).observe(document.documentElement, {attributes:true, attributeFilter:["dir"]});

    setStep(0, true);
    sync();
  })();

  /* Case studies */
  const cases = [
    {industry:"TECHNOLOGY TEAM",title:"From scattered conversations to confident client communication.",text:"A targeted business English programme helped a growing team bring greater clarity to meetings, client updates and cross-functional collaboration.",result:"+32%",image:"../assets/images/image-24.jpg"},
    {industry:"LEADERSHIP TEAM",title:"Presentations that turn expertise into influence.",text:"Presentation coaching gave subject-matter experts a stronger structure, clearer storytelling and more confidence with senior stakeholders.",result:"+41%",image:"../assets/images/pexels-rdne-7647961.jpg"},
    {industry:"GLOBAL OPERATIONS",title:"A shared communication rhythm across teams.",text:"A blended programme aligned distributed employees around practical workplace language and consistent communication habits.",result:"+28%",image:"../assets/images/image-14.jpg"}
  ];
  let caseIndex = 0;
  const renderCase = (direction=1) => {
    const c = cases[caseIndex];
    const els = [$("#caseImage"),$("#caseIndustry"),$("#caseTitle"),$("#caseText"),$("#caseResult")];
    const update = () => {
      $("#caseImage").src=c.image; $("#caseIndustry").textContent=c.industry; $("#caseTitle").textContent=c.title; $("#caseText").textContent=c.text; $("#caseResult").textContent=c.result;
    };
    if(window.gsap){
      gsap.to(els,{opacity:0,x:direction*25,duration:.18,onComplete:()=>{
        update();
        gsap.fromTo(els,{opacity:0,x:-direction*25},{opacity:1,x:0,duration:.42,stagger:.035});
      }});
    } else update();
  };
  $("#caseNext")?.addEventListener("click",()=>{caseIndex=(caseIndex+1)%cases.length;renderCase(1)});
  $("#casePrev")?.addEventListener("click",()=>{caseIndex=(caseIndex-1+cases.length)%cases.length;renderCase(-1)});

  /* Section 04 â€” pinned programs: tiles rise in, gather, glide to the left; copy slides in from the right and scrolls */
  (() => {
    const section = $("#programs");
    if(!section) return;
    const pin = $(".programs-pin", section);
    const stage = $(".programs-stage", section);
    const media = $(".programs-media", section);
    const tiles = $$(".program-tile", section);
    const copy = $(".programs-copy", section);
    const list = $(".programs-list", section);
    const items = $$(".program-item", section);
    const bar = $(".programs-progress span", section);
    if(!pin || !stage || !copy || !list || !tiles.length) return;

    const desktop = window.matchMedia("(min-width: 981px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const FAN_ROT = [-9, -3, 3, 9];
    const FAN_Y = [-14, 10, -8, 14];

    let on = false, raf = 0, m = null;

    function measure(){
      const vh = window.innerHeight;
      tiles.forEach(t => { t.style.transform = "none"; t.classList.remove("is-active"); });
      copy.style.transform = "none";
      list.style.transform = "none";
      const sr = stage.getBoundingClientRect();
      const nat = tiles.map(t => {
        const r = t.getBoundingClientRect();
        return {cx: r.left + r.width / 2 - sr.left, cy: r.top + r.height / 2 - sr.top, w: r.width};
      });
      const spread = Math.min(nat[0].w * .62, (sr.width * .72) / 3);
      const fan = nat.map((n, i) => ({
        x: sr.width / 2 + (i - 1.5) * spread,
        y: sr.height / 2 + FAN_Y[i]
      }));
      const copyH = copy.clientHeight;
      const travel = Math.max(0, list.scrollHeight - copyH);
      const lead = vh * .45;                 // start rising before the stage is pinned
      const dA = vh * .9;                    // tiles rise in and gather
      const dB = vh * .7;                    // tiles glide left, copy slides in
      const dC = Math.max(travel * 1.35, vh * .6); // copy scrolls
      const hold = vh * .3;
      const pinLen = (dA - lead) + dB + dC + hold;
      pin.style.height = (vh + pinLen) + "px";
      m = {vh, sr, nat, fan, copyH, travel, lead, dA, dB, dC, itemTops: items.map(i => i.offsetTop), sw: sr.width};
    }

    function update(){
      raf = 0;
      if(!on || !m) return;
      const rect = section.getBoundingClientRect();
      const s = m.lead - rect.top;           // scroll distance travelled through the animation
      const rtl = document.documentElement.dir === "rtl";
      const tB = easeInOut(clamp((s - m.dA) / m.dB));

      tiles.forEach((t, i) => {
        const tA = easeOut(clamp((s - i * .1 * m.dA) / (.72 * m.dA)));
        const enter = (1 - tA) * m.vh * 1.15;
        const dx = (m.fan[i].x - m.nat[i].cx) * (1 - tB);
        const dy = (m.fan[i].y - m.nat[i].cy) * (1 - tB) + enter;
        const rot = FAN_ROT[i] * (1 - tB);
        const sc = 1 + .06 * (1 - tB);
        t.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      });

      const cIn = easeOut(clamp((s - (m.dA + m.dB * .28)) / (m.dB * .78)));
      copy.style.opacity = cIn.toFixed(3);
      copy.style.transform = `translate3d(${((rtl ? -1 : 1) * (1 - cIn) * m.sw * .55).toFixed(1)}px,0,0)`;
      copy.style.pointerEvents = cIn > .9 ? "auto" : "none";

      const sC = clamp((s - m.dA - m.dB) / m.dC);
      const y = -sC * m.travel;
      list.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      if(bar) bar.style.transform = `scaleY(${sC.toFixed(4)})`;

      const focus = -y + m.copyH * .45;
      let active = -1;
      if(cIn > .95) m.itemTops.forEach((top, i) => { if(top <= focus) active = i; });
      items.forEach((it, i) => it.classList.toggle("is-active", i === active));
      tiles.forEach((t, i) => t.classList.toggle("is-active", i === active));
      list.classList.toggle("has-active", active > -1);
      media && media.classList.toggle("has-active", active > -1);
    }

    const request = () => { if(!raf) raf = requestAnimationFrame(update); };

    function enable(){
      if(on) return;
      on = true;
      section.classList.add("pin-ready");
      measure(); update();
    }
    function disable(){
      if(!on) return;
      on = false;
      section.classList.remove("pin-ready");
      pin.style.height = "";
      tiles.forEach(t => { t.style.transform = ""; t.classList.remove("is-active"); });
      copy.style.transform = ""; copy.style.opacity = ""; copy.style.pointerEvents = "";
      list.style.transform = ""; list.classList.remove("has-active");
      media && media.classList.remove("has-active");
      items.forEach(i => i.classList.remove("is-active"));
      if(bar) bar.style.transform = "";
    }
    function sync(){
      if(desktop.matches && !reduce.matches) enable(); else disable();
    }
    function remeasure(){ if(on){ measure(); update(); } }

    window.addEventListener("scroll", request, {passive:true});
    window.addEventListener("resize", remeasure);
    window.addEventListener("load", remeasure);
    desktop.addEventListener?.("change", sync);
    reduce.addEventListener?.("change", sync);
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    new MutationObserver(remeasure).observe(document.documentElement, {attributes:true, attributeFilter:["dir"]});
    sync();
  })();

  /* Active section navigation */
  const sections = $$("main section[data-section]");
  const navLinks = $$(".desktop-nav > a.nav-link");
  const map = {about:"about-us.html",programs:"programs.html",delivery:"delivery-modes.html",cases:"case-studies.html",contact:"contact.html"};
  const activeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(!entry.isIntersecting) return;
      const id = entry.target.dataset.section;
      navLinks.forEach(link => link.classList.remove("active"));
      const link = navLinks.find(a => a.getAttribute("href") === map[id]);
      if(link) link.classList.add("active");
    });
  }, {rootMargin:"-35% 0px -55% 0px"});
  sections.forEach(s => activeObserver.observe(s));

  /* Keep images accessible if a supplied asset is missing */
  $$("img").forEach(img => img.addEventListener("error",()=>img.classList.add("image-missing")));
})();
/* =========================================================
   SECTION 06 â€” TESTIMONIALS CAROUSEL
   ========================================================= */

(function initSection6Testimonials() {
  "use strict";

  const section = document.querySelector("#s6-testimonials");
  if (!section) return;

  const testimonials = [
    {
      name: "Sarah Mitchell",
      role: "HR Director",
      company: "GlobalTech Solutions",
      image:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&q=85",
      quote:
        "Lexora made it easy for us to enrol employees by department, monitor every training batch and see progress from one dashboard.",
      result: "92%",
      resultLabel: "programme completion rate"
    },
    {
      name: "Daniel Carter",
      role: "People Operations Manager",
      company: "Northstar Consulting",
      image:
        "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=1200&q=85",
      quote:
        "Our teams became much more confident in client presentations and international communication within just a few months.",
      result: "35%",
      resultLabel: "presentation confidence uplift"
    },
    {
      name: "Amelia Wilson",
      role: "Head of Learning & Development",
      company: "Vertex Finance",
      image:
        "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=1200&q=85",
      quote:
        "Attendance tracking, module completion and downloadable certificates are now managed in one clear HR dashboard.",
      result: "150+",
      resultLabel: "employees trained"
    },
    {
      name: "Michael Brown",
      role: "Chief People Officer",
      company: "Halifax Partners",
      image:
        "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1200&q=85",
      quote:
        "The training was shaped around the way our people actually communicate, from internal meetings to client calls.",
      result: "3x",
      resultLabel: "faster programme reporting"
    },
    {
      name: "Olivia Anderson",
      role: "Talent Development Lead",
      company: "Prime Logistics",
      image:
        "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=85",
      quote:
        "We can now enrol employees by batch, view seat availability and keep every department aligned with the training calendar.",
      result: "40+",
      resultLabel: "departments supported"
    },
    {
      name: "James Wilson",
      role: "HR Business Partner",
      company: "Northbridge Group",
      image:
        "https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=1200&q=85",
      quote:
        "Lexora helped us turn communication training into a measurable business initiative rather than a one-off workshop.",
      result: "86%",
      resultLabel: "average attendance rate"
    }
  ];

  const image = document.querySelector("#s6TestimonialImage");
  const company = document.querySelector("#s6TestimonialCompany");
  const number = document.querySelector("#s6TestimonialNumber");
  const quote = document.querySelector("#s6TestimonialQuote");
  const name = document.querySelector("#s6TestimonialName");
  const role = document.querySelector("#s6TestimonialRole");
  const result = document.querySelector("#s6TestimonialResult");
  const resultLabel = document.querySelector("#s6TestimonialResultLabel");
  const tabs = [...section.querySelectorAll(".s6-testimonial-tab")];

  let activeIndex = 0;
  let isAnimating = false;

  function updateTabState(index) {
    tabs.forEach((tab, tabIndex) => {
      const isActive = tabIndex === index;

      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
      tab.setAttribute("tabindex", isActive ? "0" : "-1");
    });
  }

  function updateContent(index, immediate) {
    const item = testimonials[index];

    const applyContent = () => {
      image.src = item.image;
      image.alt = `${item.name}, ${item.role}`;
      company.textContent = item.company;
      number.textContent = `0${index + 1} / 06`;
      quote.textContent = item.quote;
      name.textContent = item.name;
      role.textContent = `${item.role} Â· ${item.company}`;
      result.textContent = item.result;
      resultLabel.textContent = item.resultLabel;
    };

    if (immediate || !image) {
      applyContent();
      return;
    }

    isAnimating = true;

    image.style.opacity = "0";
    quote.style.opacity = "0";
    name.style.opacity = "0";
    role.style.opacity = "0";
    result.style.opacity = "0";
    resultLabel.style.opacity = "0";

    window.setTimeout(() => {
      applyContent();

      image.style.opacity = "1";
      quote.style.opacity = "1";
      name.style.opacity = "1";
      role.style.opacity = "1";
      result.style.opacity = "1";
      resultLabel.style.opacity = "1";

      window.setTimeout(() => {
        isAnimating = false;
      }, 350);
    }, 230);
  }

  function activate(index, immediate = false) {
    if (index === activeIndex && !immediate) return;
    if (isAnimating && !immediate) return;

    activeIndex = index;
    updateTabState(index);
    updateContent(index, immediate);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      activate(index);
    });

    tab.addEventListener("keydown", event => {
      let nextIndex = null;

      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIndex = (index + 1) % tabs.length;
      }

      if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        tabs[nextIndex].focus();
        activate(nextIndex);
      }

      if (event.key === "Home") {
        event.preventDefault();
        tabs[0].focus();
        activate(0);
      }

      if (event.key === "End") {
        event.preventDefault();
        tabs[tabs.length - 1].focus();
        activate(tabs.length - 1);
      }
    });
  });

  /* Initial state */
  updateTabState(0);
  updateContent(0, true);
})();

/* =========================================================
   LEXORA HOME 2 â€” SECTION 07 + 08
   Independent interaction system
   ========================================================= */

(function initLexoraHome2Sections78(){

  "use strict";

  const section7 = document.querySelector("#lx-s7-tiers");
  const section8 = document.querySelector("#lx-s8-final");

  if(!section7 && !section8) return;


  /* =======================================================
     SECTION 07
     Staggered entrance fallback
     ======================================================= */

  if(section7){

    const cards = Array.from(
      section7.querySelectorAll(".lx-s7-card")
    );

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;


    if(!reduceMotion){

      /*
       * If AOS is available, its data-aos attributes handle
       * the requested fade + rise animation.
       *
       * If AOS is not loaded, IntersectionObserver provides
       * the same scoped entrance without affecting other pages.
       */

      if(window.AOS){

        try{
          window.AOS.refresh();
        }catch(error){
          /* AOS is optional for this section. */
        }

      }else{

        cards.forEach((card, index) => {

          card.style.opacity = "0";
          card.style.transform = "translateY(45px)";

          card.style.transition =
            "opacity .8s cubic-bezier(.22,.8,.22,1) " +
            (index * .1) +
            "s, transform .8s cubic-bezier(.22,.8,.22,1) " +
            (index * .1) +
            "s";

        });


        const observer = new IntersectionObserver(
          (entries, obs) => {

            entries.forEach(entry => {

              if(!entry.isIntersecting) return;

              entry.target.style.opacity = "1";
              entry.target.style.transform =
                entry.target.classList.contains(
                  "lx-s7-card-featured"
                )
                  ? "translateY(-20px)"
                  : "translateY(0)";

              obs.unobserve(entry.target);

            });

          },
          {
            threshold:.16,
            rootMargin:"0px 0px -40px 0px"
          }
        );


        cards.forEach(card => observer.observe(card));

      }

    }else{

      cards.forEach(card => {
        card.style.opacity = "1";
        card.style.transform =
          card.classList.contains("lx-s7-card-featured")
            ? "translateY(-20px)"
            : "translateY(0)";
      });

    }


    /* Featured card hover correction when JS animation
       is being used on desktop. */

    cards.forEach(card => {

      card.addEventListener("mouseenter", () => {

        if(reduceMotion) return;

        if(card.classList.contains("lx-s7-card-featured")){
          card.style.transform = "translateY(-30px)";
        }else{
          card.style.transform = "translateY(-12px)";
        }

      });


      card.addEventListener("mouseleave", () => {

        if(reduceMotion) return;

        if(card.classList.contains("lx-s7-card-featured")){
          card.style.transform = "translateY(-20px)";
        }else{
          card.style.transform = "translateY(0)";
        }

      });

    });

  }


  /* =======================================================
     SECTION 08
     Inline demo form
     ======================================================= */

  if(section8){

    const form = document.querySelector("#lxS8DemoForm");

    if(!form) return;


    const nameInput = document.querySelector("#lxS8Name");
    const emailInput = document.querySelector("#lxS8Email");
    const companyInput = document.querySelector("#lxS8Company");

    const nameError = document.querySelector("#lxS8NameError");
    const emailError = document.querySelector("#lxS8EmailError");
    const companyError = document.querySelector("#lxS8CompanyError");

    const submit = document.querySelector("#lxS8Submit");
    const status = document.querySelector("#lxS8FormStatus");


    function clearErrors(){

      nameError.textContent = "";
      emailError.textContent = "";
      companyError.textContent = "";

      [nameInput,emailInput,companyInput].forEach(input => {
        input.removeAttribute("aria-invalid");
      });

    }


    function validate(){

      clearErrors();

      let valid = true;


      if(!nameInput.value.trim()){

        nameError.textContent =
          "Please enter your full name.";

        nameInput.setAttribute(
          "aria-invalid",
          "true"
        );

        valid = false;

      }


      const emailValue = emailInput.value.trim();

      const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


      if(!emailValue){

        emailError.textContent =
          "Please enter your work email.";

        emailInput.setAttribute(
          "aria-invalid",
          "true"
        );

        valid = false;

      }else if(!emailPattern.test(emailValue)){

        emailError.textContent =
          "Please enter a valid work email.";

        emailInput.setAttribute(
          "aria-invalid",
          "true"
        );

        valid = false;

      }


      if(!companyInput.value.trim()){

        companyError.textContent =
          "Please enter your company name.";

        companyInput.setAttribute(
          "aria-invalid",
          "true"
        );

        valid = false;

      }


      return valid;

    }


    [nameInput,emailInput,companyInput].forEach(input => {

      input.addEventListener("input", () => {

        input.removeAttribute("aria-invalid");

        const errorElement =
          document.querySelector(
            "#" + input.id + "Error"
          );

        if(errorElement){
          errorElement.textContent = "";
        }

        if(status){
          status.textContent = "";
        }

      });

    });


    form.addEventListener("submit", event => {

      event.preventDefault();

      if(!validate()){

        const firstInvalid =
          form.querySelector(
            '[aria-invalid="true"]'
          );

        firstInvalid?.focus();

        return;

      }


      submit.classList.add("is-success");

      status.textContent =
        "Thanks. Your demo request has been received.";

      form.querySelectorAll("input").forEach(input => {
        input.disabled = true;
      });

      submit.disabled = true;


      window.setTimeout(() => {

        form.reset();

        form.querySelectorAll("input").forEach(input => {
          input.disabled = false;
        });

        submit.disabled = false;
        submit.classList.remove("is-success");

        status.textContent = "";

      }, 3600);

    });

  }

})();


/* =========================================================
   LEXORA ABOUT US â€” HERO ANIMATION
   Fully scoped to #lxAboutBanner
   ========================================================= */

(function initLexoraAboutBanner() {

    "use strict";

    const banner =
        document.querySelector("#lxAboutBanner");

    if (!banner) {
        return;
    }


    const image =
        banner.querySelector(
            ".lx-about-banner-image"
        );


    const reduceMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;


    /* -----------------------------------------------------
       REVEAL
       ----------------------------------------------------- */

    function revealBanner() {

        banner.classList.add("is-visible");

    }


    if ("IntersectionObserver" in window) {

        const observer =
            new IntersectionObserver(
                function(entries, obs) {

                    entries.forEach(function(entry) {

                        if (!entry.isIntersecting) {
                            return;
                        }

                        revealBanner();

                        obs.unobserve(entry.target);

                    });

                },
                {
                    threshold: 0.15
                }
            );

        observer.observe(banner);

    } else {

        revealBanner();

    }


    /* -----------------------------------------------------
       DESKTOP IMAGE PARALLAX
       ----------------------------------------------------- */

    if (
        !reduceMotion &&
        window.matchMedia(
            "(min-width: 1024px)"
        ).matches
    ) {

        let ticking = false;


        window.addEventListener(
            "scroll",
            function() {

                if (ticking) {
                    return;
                }

                ticking = true;


                window.requestAnimationFrame(
                    function() {

                        const rect =
                            banner.getBoundingClientRect();


                        const viewport =
                            window.innerHeight;


                        if (
                            rect.bottom > 0 &&
                            rect.top < viewport &&
                            image
                        ) {

                            const progress =
                                (
                                    viewport - rect.top
                                ) /
                                (
                                    viewport +
                                    rect.height
                                );


                            const move =
                                (progress - 0.5) * 14;


                            image.style.transform =
                                "scale(1.08) translateY(" +
                                move +
                                "px)";

                        }


                        ticking = false;

                    }
                );

            },
            {
                passive: true
            }
        );

    }


    /* -----------------------------------------------------
       DESKTOP MOUSE MICRO PARALLAX
       ----------------------------------------------------- */

    if (
        !reduceMotion &&
        window.matchMedia(
            "(min-width: 1200px)"
        ).matches
    ) {

        banner.addEventListener(
            "mousemove",
            function(event) {

                if (!image) {
                    return;
                }


                const rect =
                    banner.getBoundingClientRect();


                const x =
                    (
                        event.clientX -
                        rect.left
                    ) /
                    rect.width;


                const y =
                    (
                        event.clientY -
                        rect.top
                    ) /
                    rect.height;


                const moveX =
                    (x - 0.5) * 7;


                const moveY =
                    (y - 0.5) * 5;


                image.style.transform =
                    "scale(1.09) translate(" +
                    moveX +
                    "px, " +
                    moveY +
                    "px)";

            }
        );


        banner.addEventListener(
            "mouseleave",
            function() {

                if (!image) {
                    return;
                }


                image.style.transform =
                    "scale(1.08) translate(0,0)";

            }
        );

    }


    /* -----------------------------------------------------
       REDUCED MOTION
       ----------------------------------------------------- */

    if (reduceMotion) {

        banner.classList.add("is-visible");

        if (image) {

            image.style.opacity = "1";

            image.style.transform =
                "none";
        }

    }

})();


/* =========================================================
   LEXORA ABOUT US â€” SECTION 2
   SCROLL CONTROLLED IMAGE SPLIT
========================================================= */

(function initLexoraAboutSplit() {

    "use strict";

    const section = document.querySelector("#about-story");

    if (!section) return;

    const sticky = section.querySelector(
        ".lx-about-split-sticky"
    );

    const content = section.querySelector(
        ".lx-about-split-content"
    );

    const images = [
        section.querySelector(".lx-split-image-01"),
        section.querySelector(".lx-split-image-02"),
        section.querySelector(".lx-split-image-03"),
        section.querySelector(".lx-split-image-04")
    ].filter(Boolean);

    const progressLine = section.querySelector(
        ".lx-about-split-progress-line"
    );

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;


    /* =====================================================
       INITIAL STATE
    ===================================================== */

    section.classList.add("is-active");


    if (reduceMotion) {

        section.classList.add("has-images");
        section.classList.add("split-complete");

        images.forEach(function(image) {

            image.classList.add("is-visible");

            image.style.opacity = "1";

        });

        if (progressLine) {
            progressLine.style.setProperty(
                "--lx-progress",
                "100%"
            );
        }

        return;
    }


    /* =====================================================
       CLAMP
    ===================================================== */

    function clamp(value, min, max) {

        return Math.min(
            Math.max(value, min),
            max
        );

    }


    /* =====================================================
       EASING
    ===================================================== */

    function easeOutCubic(value) {

        return 1 - Math.pow(1 - value, 3);

    }


    /* =====================================================
       INTERPOLATION
    ===================================================== */

    function lerp(start, end, amount) {

        return start + (end - start) * amount;

    }


    /* =====================================================
       MAIN SCROLL ENGINE
    ===================================================== */

    let ticking = false;


    function updateSplitAnimation() {

        const rect = section.getBoundingClientRect();

        const scrollDistance =
            section.offsetHeight -
            window.innerHeight;

        if (scrollDistance <= 0) return;


        let progress =
            -rect.top /
            scrollDistance;


        progress = clamp(
            progress,
            0,
            1
        );

        /* Keep the mobile image row fixed below the copy while this section scrolls. */
        if (window.innerWidth <= 767) {
            section.classList.add("has-images");
            images.forEach(function(image) {
                image.style.opacity = "1";
                image.style.transform = "translate(-50%, -50%) scale(1)";
                image.classList.add("is-visible");
            });
            return;
        }

        /*
         * CONTENT
         *
         * The content remains almost stable.
         * It slightly scales down as images expand.
         */

        const contentProgress = clamp(
            progress / 0.85,
            0,
            1
        );


        const contentScale = lerp(
            1,
            0.94,
            easeOutCubic(contentProgress)
        );


        const contentY = lerp(
            0,
            -8,
            easeOutCubic(contentProgress)
        );


        content.style.transform =
            "translate(-50%, -50%) " +
            "translateY(" +
            contentY +
            "px) " +
            "scale(" +
            contentScale +
            ")";


        /*
         * IMAGE REVEAL
         *
         * 0 â†’ 0.25
         * images slowly emerge
         *
         * 0.25 â†’ 1
         * images travel outward
         */

        const revealProgress = clamp(
            progress / 0.35,
            0,
            1
        );


        const splitProgress = clamp(
            (progress - 0.18) / 0.82,
            0,
            1
        );


        const revealEase =
            easeOutCubic(revealProgress);

        const splitEase =
            easeOutCubic(splitProgress);


        section.classList.toggle(
            "has-images",
            progress > 0.03
        );


        /*
         * FINAL CORNER GEOMETRY
         * Keep the existing sticky/scroll timing intact.
         * Only the final inset and rotation are adjusted.
         */

        const viewportWidth = sticky.clientWidth || window.innerWidth;
        const viewportHeight = sticky.clientHeight || window.innerHeight;

        /*
         * FINAL CORNER GEOMETRY
         * Keep the existing sticky/scroll timing intact.
         * The four images share one exact size and stay fully
         * inside the visible 100vh area, including the fixed navbar.
         */

        const cornerPadding =
            viewportWidth <= 767
                ? 14
                : viewportWidth <= 1023
                    ? 24
                    : 42;

        const header = document.querySelector(".site-header");
        const headerHeight = header
            ? header.getBoundingClientRect().height
            : 0;

        const topInset =
            headerHeight + cornerPadding;

        const bottomInset = cornerPadding;

        function finalCornerX(image, side) {

            const width = image.offsetWidth;

            if (side === "left") {
                return -(viewportWidth * 0.5) +
                    cornerPadding +
                    (width * 0.5);
            }

            return (viewportWidth * 0.5) -
                cornerPadding -
                (width * 0.5);
        }

        function finalCornerY(image, verticalPercent) {

            const height = image.offsetHeight;

            const baseCenter =
                viewportHeight * verticalPercent;

            const targetCenter =
                verticalPercent < 0.5
                    ? topInset + (height * 0.5)
                    : viewportHeight - bottomInset - (height * 0.5);

            return targetCenter - baseCenter;
        }


        /*
         * IMAGE 01
         * LEFT / TOP
         */

        if (images[0]) {

            const x =
                lerp(
                    0,
                    finalCornerX(images[0], "left"),
                    splitEase
                );

            const y =
                lerp(
                    -10,
                    finalCornerY(images[0], 0.35),
                    splitEase
                );

            const rotation = 0;

            const scale =
                lerp(
                    0.48,
                    1,
                    revealEase
                );

            images[0].style.transform =
                "translate(-50%, -50%) " +
                "translate(" +
                x +
                "px," +
                y +
                "px) " +
                "rotate(" +
                rotation +
                "deg) " +
                "scale(" +
                scale +
                ")";

            images[0].style.opacity =
                revealEase;

            images[0].classList.toggle(
                "is-visible",
                revealEase > 0.02
            );
        }


        /*
         * IMAGE 02
         * LEFT / BOTTOM
         */

        if (images[1]) {

            const x =
                lerp(
                    0,
                    finalCornerX(images[1], "left"),
                    splitEase
                );

            const y =
                lerp(
                    15,
                    finalCornerY(images[1], 0.66),
                    splitEase
                );

            const rotation = 0;

            const scale =
                lerp(
                    0.45,
                    1,
                    revealEase
                );

            images[1].style.transform =
                "translate(-50%, -50%) " +
                "translate(" +
                x +
                "px," +
                y +
                "px) " +
                "rotate(" +
                rotation +
                "deg) " +
                "scale(" +
                scale +
                ")";

            images[1].style.opacity =
                revealEase;

            images[1].classList.toggle(
                "is-visible",
                revealEase > 0.02
            );
        }


        /*
         * IMAGE 03
         * RIGHT / TOP
         */

        if (images[2]) {

            const x =
                lerp(
                    0,
                    finalCornerX(images[2], "right"),
                    splitEase
                );

            const y =
                lerp(
                    -5,
                    finalCornerY(images[2], 0.34),
                    splitEase
                );

            const rotation = 0;

            const scale =
                lerp(
                    0.47,
                    1,
                    revealEase
                );

            images[2].style.transform =
                "translate(-50%, -50%) " +
                "translate(" +
                x +
                "px," +
                y +
                "px) " +
                "rotate(" +
                rotation +
                "deg) " +
                "scale(" +
                scale +
                ")";

            images[2].style.opacity =
                revealEase;

            images[2].classList.toggle(
                "is-visible",
                revealEase > 0.02
            );
        }


        /*
         * IMAGE 04
         * RIGHT / BOTTOM
         */

        if (images[3]) {

            const x =
                lerp(
                    0,
                    finalCornerX(images[3], "right"),
                    splitEase
                );

            const y =
                lerp(
                    20,
                    finalCornerY(images[3], 0.67),
                    splitEase
                );

            const rotation = 0;

            const scale =
                lerp(
                    0.46,
                    1,
                    revealEase
                );

            images[3].style.transform =
                "translate(-50%, -50%) " +
                "translate(" +
                x +
                "px," +
                y +
                "px) " +
                "rotate(" +
                rotation +
                "deg) " +
                "scale(" +
                scale +
                ")";

            images[3].style.opacity =
                revealEase;

            images[3].classList.toggle(
                "is-visible",
                revealEase > 0.02
            );
        }


        /*
         * COMPLETE STATE
         */

        section.classList.toggle(
            "split-complete",
            progress > 0.88
        );


        /*
         * PROGRESS LINE
         */

        if (progressLine) {

            progressLine.style.setProperty(
                "--lx-progress",
                (progress * 100) + "%"
            );

        }


        ticking = false;

    }


    /* =====================================================
       SCROLL EVENT
    ===================================================== */

    function requestUpdate() {

        if (ticking) return;

        ticking = true;

        window.requestAnimationFrame(
            updateSplitAnimation
        );

    }


    window.addEventListener(
        "scroll",
        requestUpdate,
        {
            passive: true
        }
    );


    window.addEventListener(
        "resize",
        requestUpdate
    );


    /* =====================================================
       INITIAL UPDATE
    ===================================================== */

    updateSplitAnimation();


})();

/* =========================================================
   LEXORA ABOUT US â€” SECTION 04
   PINNED SCROLL
   NO GSAP DEPENDENCY
========================================================= */

(function () {

    "use strict";


    function initLexoraSection4() {

        const section =
            document.getElementById("about-approach");

        if (!section) return;


        const copy =
            section.querySelector(".lx-s4-copy");

        const number =
            section.querySelector(".lx-s4-number");

        const kicker =
            section.querySelector(".lx-s4-kicker");

        const title =
            section.querySelector(".lx-s4-title");

        const description =
            section.querySelector(".lx-s4-description");

        const keywords =
            section.querySelector(".lx-s4-keywords");

        const backgroundWord =
            section.querySelector(".lx-s4-bg-word");

        const progressFill =
            section.querySelector(".lx-s4-progress-fill");

        const progressItems =
            section.querySelectorAll(
                ".lx-s4-progress-list span"
            );

        const dataElements =
            section.querySelectorAll(
                ".lx-s4-data > div"
            );


        if (
            !copy ||
            !number ||
            !kicker ||
            !title ||
            !description ||
            !keywords ||
            !backgroundWord ||
            !dataElements.length
        ) {
            return;
        }


        /* -------------------------------------------------
           READ STAGE DATA
        ------------------------------------------------- */

        const stages =
            Array.from(dataElements).map(
                (item) => {

                    return {

                        number:
                            item.dataset.number,

                        kicker:
                            item.dataset.kicker,

                        word:
                            item.dataset.word,

                        title:
                            item.dataset.title,

                        description:
                            item.dataset.description,

                        keywords:
                            (
                                item.dataset.keywords || ""
                            ).split("|")

                    };

                }
            );


        let currentStage = 0;

        let ticking = false;

        let isChanging = false;


        /* -------------------------------------------------
           RENDER STAGE
        ------------------------------------------------- */

        function renderStage(index) {

            const stage =
                stages[index];

            if (!stage) return;


            currentStage = index;


            /*
             * Small exit animation.
             */

            isChanging = true;

            copy.classList.add("is-changing");


            window.setTimeout(
                function () {

                    number.textContent =
                        stage.number;

                    kicker.textContent =
                        stage.kicker;

                    title.textContent =
                        stage.title;

                    description.textContent =
                        stage.description;

                    backgroundWord.textContent =
                        stage.word;


                    keywords.innerHTML =
                        stage.keywords
                            .map(
                                function (item) {

                                    return `
                                        <span>
                                            ${item}
                                        </span>
                                    `;

                                }
                            )
                            .join(
                                '<i></i>'
                            );


                    progressItems.forEach(
                        function (item, itemIndex) {

                            item.classList.toggle(
                                "active",
                                itemIndex === index
                            );

                        }
                    );


                    /*
                     * Bring content back.
                     */

                    copy.classList.remove(
                        "is-changing"
                    );

                    isChanging = false;

                },
                180
            );
        }


        /* -------------------------------------------------
           GET SECTION PROGRESS
        ------------------------------------------------- */

        function updateSection() {

            ticking = false;


            const rect =
                section.getBoundingClientRect();

            const viewport =
                window.innerHeight;


            /*
             * Section starts at 0.
             */

            const total =
                section.offsetHeight - viewport;


            if (total <= 0) return;


            let progress =
                (-rect.top) / total;


            progress =
                Math.max(
                    0,
                    Math.min(
                        1,
                        progress
                    )
                );


            /*
             * Stage selection.
             *
             * 0 - 25% = Discover
             * 25 - 50% = Design
             * 50 - 75% = Deliver
             * 75 - 100% = Transform
             */

            let stageIndex =
                Math.floor(
                    progress * stages.length
                );


            stageIndex =
                Math.max(
                    0,
                    Math.min(
                        stages.length - 1,
                        stageIndex
                    )
                );


            if (
                stageIndex !== currentStage &&
                !isChanging
            ) {

                renderStage(
                    stageIndex
                );

            }


            /*
             * Progress line.
             */

            if (progressFill) {

                progressFill.style.height =
                    Math.max(
                        25,
                        progress * 100
                    ) + "%";

            }


            /*
             * Background word movement.
             */

            const wordX =
                (progress - .5) * -90;


            backgroundWord.style.transform =
                `
                    translate(
                        calc(-50% + ${wordX}px),
                        -50%
                    )
                `;


            /*
             * Orbit visual movement.
             */

            const art =
                section.querySelector(
                    ".lx-s4-art"
                );


            if (art) {

                const rotation =
                    progress * 18;

                const scale =
                    1 +
                    progress * .06;


                if (
                    window.innerWidth > 700
                ) {

                    art.style.transform =
                        `
                            translateY(-50%)
                            rotate(${rotation}deg)
                            scale(${scale})
                        `;

                } else {

                    art.style.transform =
                        `
                            translate(-50%, -50%)
                            rotate(${rotation}deg)
                            scale(${scale})
                        `;

                }

            }

        }


        /* -------------------------------------------------
           SCROLL
        ------------------------------------------------- */

        function onScroll() {

            if (ticking) return;

            ticking = true;

            window.requestAnimationFrame(
                updateSection
            );

        }


        window.addEventListener(
            "scroll",
            onScroll,
            {
                passive: true
            }
        );


        window.addEventListener(
            "resize",
            onScroll
        );


        /*
         * VERY IMPORTANT:
         *
         * Render stage 1 immediately.
         *
         * This prevents the "blank until scrolling"
         * problem from the previous version.
         */

        currentStage = -1;

        renderStage(0);


        /*
         * Update after browser has calculated
         * the sticky section.
         */

        window.requestAnimationFrame(
            function () {

                updateSection();

            }
        );

    }


    /*
     * Support both normal script loading
     * and defer loading.
     */

    if (
        document.readyState === "loading"
    ) {

        document.addEventListener(
            "DOMContentLoaded",
            initLexoraSection4
        );

    } else {

        initLexoraSection4();

    }

})();/* =========================================================
   LEXORA ABOUT US â€” SECTION 05
   THREE PERSPECTIVES
========================================================= */

(function initLexoraPerspectives() {

    "use strict";

    const section =
        document.querySelector("#lxAboutPerspectives");

    if (!section) return;


    const panels =
        Array.from(
            section.querySelectorAll(
                ".lx-perspective-panel"
            )
        );

    if (!panels.length) return;


    const reduceMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;


    let activeIndex = 0;
    let ticking = false;


    /* -----------------------------------------------------
       ACTIVE PANEL
    ----------------------------------------------------- */

    function setActive(index) {

        index =
            Math.max(
                0,
                Math.min(
                    index,
                    panels.length - 1
                )
            );

        if (activeIndex === index) return;

        activeIndex = index;

        panels.forEach(function(panel, i) {

            panel.classList.toggle(
                "is-active",
                i === index
            );

        });

    }


    /* -----------------------------------------------------
       PANEL HOVER
    ----------------------------------------------------- */

    if (window.matchMedia("(min-width: 768px)").matches) {

        panels.forEach(function(panel, index) {

            panel.addEventListener(
                "mouseenter",
                function() {

                    setActive(index);

                }
            );

        });

    }


    /* -----------------------------------------------------
       SCROLL ACTIVATION
    ----------------------------------------------------- */

    function updateScroll() {

        ticking = false;

        if (
            reduceMotion ||
            window.innerWidth < 768
        ) {
            return;
        }


        const rect =
            section.getBoundingClientRect();

        const viewport =
            window.innerHeight;


        /*
         * Start the panel progression when
         * the main image stage enters view.
         */

        const stage =
            section.querySelector(
                ".lx-perspectives-stage"
            );

        if (!stage) return;


        const stageRect =
            stage.getBoundingClientRect();


        const start =
            viewport * 0.78;

        const end =
            viewport * 0.12;


        let progress =
            (start - stageRect.top) /
            (start - end);


        progress =
            Math.max(
                0,
                Math.min(
                    progress,
                    1
                )
            );


        let index;


        if (progress < 0.33) {

            index = 0;

        } else if (progress < 0.66) {

            index = 1;

        } else {

            index = 2;

        }


        setActive(index);

    }


    function requestUpdate() {

        if (ticking) return;

        ticking = true;

        window.requestAnimationFrame(
            updateScroll
        );

    }


    window.addEventListener(
        "scroll",
        requestUpdate,
        { passive: true }
    );


    window.addEventListener(
        "resize",
        requestUpdate
    );


    /* -----------------------------------------------------
       INITIAL STATE
    ----------------------------------------------------- */

    panels.forEach(function(panel, index) {

        panel.classList.toggle(
            "is-active",
            index === 0
        );

    });


    if (!reduceMotion) {

        requestUpdate();

    }

})();

/* =========================================================
   LOGIN & SIGNUP â€” auth page behavior
   Password visibility toggle + signup password-match hint
========================================================= */
(() => {
  "use strict";
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];

  /* Show/hide password */
  $$(".auth-eye").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wrap = btn.closest(".auth-input-wrap");
      const input = wrap ? wrap.querySelector("input") : null;
      if (!input) return;
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.innerHTML = showing
        ? '<i class="fa-solid fa-eye"></i>'
        : '<i class="fa-solid fa-eye-slash"></i>';
      btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    });
  });

  /* Signup: live password match hint */
  const signupForm = document.querySelector("#signupForm");
  if (signupForm) {
    const pass = signupForm.querySelector("#signupPassword");
    const confirm = signupForm.querySelector("#confirmPassword");
    const hint = signupForm.querySelector("#confirmHint");
    function checkMatch() {
      if (!pass || !confirm || !hint) return;
      if (!confirm.value) {
        confirm.setCustomValidity("");
        hint.textContent = "";
        return;
      }
      const match = confirm.value === pass.value;
      confirm.setCustomValidity(confirm.value && !match ? "Passwords must match." : "");
      hint.textContent = match ? "Passwords match" : "";
      hint.style.color = match ? "#3a8a4a" : "#c0473f";
    }
    if (pass) pass.addEventListener("input", checkMatch);
    if (confirm) confirm.addEventListener("input", checkMatch);
  }

  /* Auth forms are front-end only for now */
  $$(".auth-form").forEach((form) => {
    form.addEventListener("submit", (e) => e.preventDefault());
  });
})();


/* ===================================================
   Merged from cursor.js
   =================================================== */

(() => {
  "use strict";

  const finePointer = window.matchMedia("(pointer:fine) and (min-width:801px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!finePointer.matches || reducedMotion.matches) return;
  if (document.getElementById("lxCursor")) return;

  const cursor = document.createElement("div");
  cursor.id = "lxCursor";
  cursor.className = "lx-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = `
    <span class="lx-cursor-frame"></span>
    <span class="lx-cursor-mark"></span>
    <span class="lx-cursor-label"></span>
  `;
  document.body.appendChild(cursor);
  document.documentElement.classList.add("lx-custom-cursor");

  const label = cursor.querySelector(".lx-cursor-label");

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;

  const render = () => {
    currentX += (targetX - currentX) * 0.2;
    currentY += (targetY - currentY) * 0.2;
    cursor.style.transform = `translate3d(${currentX}px,${currentY}px,0)`;
    requestAnimationFrame(render);
  };

  const setLabel = (text, mode = "") => {
    label.textContent = text;
    cursor.classList.toggle("is-hover", Boolean(text));
    cursor.classList.toggle("is-image", mode === "image");
  };

  const getInteractive = el => {
    if (!el || !(el instanceof Element)) return null;
    return el.closest("a, button, [role='button'], input, select, textarea, [data-cursor]");
  };

  document.addEventListener("pointermove", event => {
    targetX = event.clientX;
    targetY = event.clientY;

    if (!cursor.classList.contains("is-ready")) {
      currentX = targetX;
      currentY = targetY;
      cursor.classList.add("is-ready");
    }

    const custom = event.target.closest?.("[data-cursor]");
    const interactive = getInteractive(event.target);

    if (custom) {
      setLabel(custom.dataset.cursor || "EXPLORE");
      return;
    }

    if (event.target.closest?.("img, picture, video")) {
      setLabel("VIEW", "image");
      return;
    }

    if (interactive) {
      if (interactive.matches("input, select, textarea")) setLabel("TYPE");
      else if (interactive.matches("button")) setLabel("ENTER");
      else setLabel("OPEN");
      return;
    }

    setLabel("");
  }, { passive:true });

  document.addEventListener("pointerdown", () => cursor.classList.add("is-clicking"));
  document.addEventListener("pointerup", () => cursor.classList.remove("is-clicking"));
  document.addEventListener("pointercancel", () => cursor.classList.remove("is-clicking"));

  document.addEventListener("pointerover", () => cursor.classList.add("is-ready"));
  window.addEventListener("blur", () => {
    cursor.classList.remove("is-ready", "is-hover", "is-image", "is-clicking");
  });

  render();
})();


/* ===================================================
   Merged from case-studies.js
   =================================================== */

/* Lexora â€” Case Studies Section 01 */

(() => {
  "use strict";

  const hero = document.querySelector(".case-hero");

  if (!hero) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const showHero = () => {
    hero.classList.add("is-visible");
  };

  if (
    reduceMotion ||
    !("IntersectionObserver" in window)
  ) {
    showHero();
    return;
  }

  const observer = new IntersectionObserver(
    (entries, instance) => {
      const visible = entries.some(
        entry => entry.isIntersecting
      );

      if (!visible) return;

      showHero();
      instance.disconnect();
    },
    {
      threshold: 0.15
    }
  );

  observer.observe(hero);
})();

/* Lexora — Case Studies Section 02
   Scroll-driven metric overlay: image first, then each metric
   rises over the lower edge of the image one at a time.
*/
(() => {
  "use strict";

  const section = document.querySelector(".case-study-s2");
  if (!section) return;

  const heading = section.querySelector(".case-study-s2__heading");
  const visual = section.querySelector(".case-study-s2__visual");
  const metrics = [...section.querySelectorAll(".case-study-s2__metric")];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ticking = false;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  /* Heading + image keep their existing reveal behaviour. */
  if (reducedMotion) {
    [heading, visual, ...metrics].filter(Boolean).forEach(el => {
      el.classList.add("is-visible");
    });
    return;
  }

  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      if (entry.target === heading || entry.target === visual) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.18,
    rootMargin: "0px 0px -8% 0px"
  });

  [heading, visual].filter(Boolean).forEach(el => revealObserver.observe(el));

  function updateMetrics() {
    ticking = false;

    if (!visual || !metrics.length) return;

    const imageRect = visual.getBoundingClientRect();
    const viewportH = window.innerHeight || document.documentElement.clientHeight;

    /*
      Progress begins while the image is still dominant.
      As the image moves upward, the three cards enter in sequence.
      This makes the cards physically rise over the image instead
      of all appearing together underneath it.
    */
    const start = viewportH * 0.86;
    const end = viewportH * 0.20;
    const progress = clamp(
      (start - imageRect.bottom) / (start - end),
      0,
      1
    );

    const thresholds = [0.18, 0.43, 0.68];

    metrics.forEach((metric, index) => {
      const active = progress >= thresholds[index];
      metric.classList.toggle("is-visible", active);
    });
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateMetrics);
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });

  updateMetrics();
})();


/* =========================================================
   Lexora â€” Case Studies Section 04 reveal (Section 03 has its
   own pinned logic below now)
========================================================= */
/* Case Studies: accessible before/after clarity slider and one-time section reveal. */
(() => {
  "use strict";
  const section = document.querySelector("#case-edit");
  if (!section) return;

  const comparison = section.querySelector(".case-edit__comparison");
  const range = section.querySelector(".case-edit__range");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const updateComparison = () => {
    const value = Number(range.value);
    comparison.style.setProperty("--edit-position", value + "%");
    range.setAttribute("aria-valuetext", value + " percent of the original message shown");
  };
  range.addEventListener("input", updateComparison);
  updateComparison();

  if (reduceMotion || !("IntersectionObserver" in window)) {
    section.classList.add("is-visible");
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      section.classList.add("is-visible");
      obs.unobserve(section);
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });
  observer.observe(section);
})();
(() => {
  "use strict";

  const items = document.querySelectorAll(".js-s4-reveal");
  if (!items.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.25, rootMargin: "0px 0px -10% 0px" }
  );

  items.forEach(el => observer.observe(el));
})();

/* =========================================================
   Lexora — Case Studies Section 03
   CSS-native sticky stack. No scroll-jacking.
   Only removes the old transform loop so the cards can physically
   overlap using position:sticky + z-index.
========================================================= */
(() => {
  "use strict";
  const section = document.querySelector(".case-study-s3");
  if (!section) return;

  const cards = section.querySelectorAll(".case-study-s3__story");
  cards.forEach(card => card.style.removeProperty("transform"));

  const head = section.querySelector(".case-study-s3__head");
  if (head && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    observer.observe(head);
  } else if (head) {
    head.classList.add("in");
  }
})();


/* Lexora â€” Case Studies Section 05 (Focus Scroll) */
(() => {
  "use strict";

  const blocks = document.querySelectorAll(".js-s5-focus");
  if (!blocks.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    blocks.forEach(el => el.classList.add("is-focused"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-focused");
        } else {
          entry.target.classList.remove("is-focused");
        }
      });
    },
    { 
      rootMargin: "-30% 0px -30% 0px",
      threshold: 0
    }
  );

  blocks.forEach(el => observer.observe(el));
})();


/* ===================================================
   Merged from contact.js
   =================================================== */

/* =========================================================
   Lexora â€” Contact Page JavaScript
   S1: Hero reveal
   S2â€“S4: Scroll-triggered reveals
   S5: Typewriter CTA
========================================================= */
"use strict";

/* ---- Utility: IntersectionObserver reveal ---- */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const els = document.querySelectorAll(".js-ct-reveal");
  if (!els.length) return;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    els.forEach(el => el.classList.add("is-visible"));
    return;
  }

  const obs = new IntersectionObserver(
    (entries, o) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        o.unobserve(entry.target);
      });
    },
    { threshold: 0.2, rootMargin: "0px 0px -8% 0px" }
  );
  els.forEach(el => obs.observe(el));
})();

/* ---- S4: one-time response-thread reveal ---- */
(() => {
  const thread = document.querySelector(".ct-next__thread");
  if (!thread) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    thread.classList.add("is-visible");
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      thread.classList.add("is-visible");
      obs.unobserve(thread);
    });
  }, { threshold: 0.25, rootMargin: "0px 0px -6% 0px" });
  observer.observe(thread);
})();
/* ---- S1: Hero reveal on load ---- */
(() => {
  const hero = document.querySelector(".ct-hero");
  if (!hero) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) { hero.classList.add("is-visible"); return; }
  requestAnimationFrame(() => {
    requestAnimationFrame(() => hero.classList.add("is-visible"));
  });
})();

/* ---- S4: FAQ smooth max-height ---- */
(() => {
  document.querySelectorAll(".ct-faq__item").forEach(details => {
    const answer = details.querySelector(".ct-faq__a");
    details.addEventListener("toggle", () => {
      if (details.open) {
        answer.style.maxHeight = answer.scrollHeight + "px";
      } else {
        answer.style.maxHeight = "0";
      }
    });
  });
})();

/* ---- S5: Typewriter CTA ---- */
(() => {
  const titleEl = document.getElementById("ct-cta-title");
  if (!titleEl) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const text = "The right conversation starts here.";

  if (reduceMotion) {
    titleEl.textContent = text;
    return;
  }

  // Create cursor
  const cursor = document.createElement("span");
  cursor.className = "ct-cursor";
  cursor.setAttribute("aria-hidden", "true");

  let typed = "";
  let i = 0;
  let started = false;

  const type = () => {
    if (i < text.length) {
      typed += text[i];
      titleEl.textContent = typed;
      titleEl.appendChild(cursor);
      i++;
      setTimeout(type, 42 + Math.random() * 30);
    } else {
      // Blink cursor stays for a moment then fades
      setTimeout(() => {
        cursor.style.opacity = "0";
        cursor.style.transition = "opacity .5s ease";
      }, 2000);
    }
  };

  // Only start typewriter when CTA section enters view
  const section = document.querySelector(".ct-cta");
  if (!section || !("IntersectionObserver" in window)) {
    titleEl.textContent = text;
    return;
  }

  const obs = new IntersectionObserver(
    (entries, o) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting || started) return;
        started = true;
        type();
        o.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );
  obs.observe(section);
})();


/* ===================================================
   Merged from delivery-modes.js
   =================================================== */


/* Lexora â€” Delivery Modes banner animation */
(() => {
  "use strict";
  const banner = document.querySelector(".delivery-format-banner");
  if (!banner) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = [...banner.querySelectorAll(".delivery-title-line > span")];
  const eyebrow = banner.querySelector(".delivery-format-eyebrow");
  const subhead = banner.querySelector(".delivery-format-subhead");
  const tags = [...banner.querySelectorAll(".delivery-format-tag")];
  const rule = banner.querySelector(".delivery-format-rule");

  if (reduce) {
    [eyebrow, subhead, rule, ...lines, ...tags].forEach(el => {
      if (!el) return;
      el.style.opacity = "1";
      el.style.transform = "none";
    });
    return;
  }

  const start = () => {
    if (window.gsap) {
      const tl = gsap.timeline({defaults:{ease:"power4.out"}});
      tl.fromTo(eyebrow,
        {opacity:0,y:18},
        {opacity:1,y:0,duration:.55}
      )
      .to(lines,
        {y:0,opacity:1,duration:.72,stagger:.10},
        "-=.20"
      )
      .to(subhead,
        {opacity:1,y:0,duration:.55},
        "-=.30"
      )
      .to(rule,
        {opacity:1,scaleX:1,duration:.55},
        "-=.28"
      )
      .to(tags,
        {opacity:1,y:0,duration:.42,stagger:.07},
        "-=.25"
      );
    } else {
      // Safe fallback if GSAP is unavailable.
      eyebrow.style.transition = "opacity .55s ease, transform .55s ease";
      eyebrow.style.opacity = "1";
      eyebrow.style.transform = "translateY(0)";
      lines.forEach((line,i) => {
        line.style.transition = `opacity .72s cubic-bezier(.22,.8,.22,1) ${i*.1}s, transform .72s cubic-bezier(.22,.8,.22,1) ${i*.1}s`;
        line.style.opacity = "1";
        line.style.transform = "translateY(0)";
      });
      setTimeout(() => {
        subhead.style.transition = "opacity .55s ease, transform .55s ease";
        subhead.style.opacity = "1";
        subhead.style.transform = "translateY(0)";
      }, 380);
      setTimeout(() => {
        rule.style.transition = "opacity .55s ease, transform .55s ease";
        rule.style.opacity = "1";
        rule.style.transform = "scaleX(1)";
      }, 520);
      tags.forEach((tag,i) => {
        setTimeout(() => {
          tag.style.transition = "opacity .42s ease, transform .42s cubic-bezier(.22,.8,.22,1)";
          tag.style.opacity = "1";
          tag.style.transform = "translateY(0)";
        }, 650 + i*70);
      });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {once:true});
  } else {
    requestAnimationFrame(start);
  }
})();
/* =========================================================
   LEXORA â€” DELIVERY MODES SECTION 2
========================================================= */

(() => {

  const section = document.querySelector(
    ".lexora-dm2"
  );

  if (!section) return;

  /* Keep section 2 visible in its resting layout instead of applying duplicate scroll reveals. */
  section.querySelectorAll(".lexora-dm2__heading, .lexora-dm2__center, .lexora-dm2__item").forEach(element => {
    element.style.opacity = "1";
    element.style.transform = "none";
  });
  section.querySelectorAll(".dm2-path").forEach(path => {
    path.style.strokeDasharray = "none";
    path.style.strokeDashoffset = "0";
  });
  section.querySelector(".lexora-dm2__center-image").style.clipPath = "none";
  return;


  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;


  const heading = section.querySelector(
    ".lexora-dm2__heading"
  );

  const eyebrow = section.querySelector(
    ".lexora-dm2__eyebrow"
  );

  const title = section.querySelector(
    ".lexora-dm2__heading h2"
  );

  const description = section.querySelector(
    ".lexora-dm2__heading p"
  );

  const center = section.querySelector(
    ".lexora-dm2__center"
  );

  const centerImage = section.querySelector(
    ".lexora-dm2__center-image"
  );

  const items = section.querySelectorAll(
    ".lexora-dm2__item"
  );

  const paths = section.querySelectorAll(
    ".dm2-path"
  );


  /* =======================================================
     MOBILE
  ======================================================= */

  if (window.innerWidth <= 700) {

    if (
      typeof gsap === "undefined" ||
      reduceMotion
    ) {

      items.forEach(item => {
        item.style.opacity = "1";
      });

      return;
    }


    gsap.fromTo(
      center,
      {
        opacity: 0,
        y: 30,
        scale: .92
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: .8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: section,
          start: "top 75%",
          once: true
        }
      }
    );


    gsap.fromTo(
      items,
      {
        opacity: 0,
        y: 30
      },
      {
        opacity: 1,
        y: 0,
        duration: .65,
        stagger: .1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: section,
          start: "top 65%",
          once: true
        }
      }
    );

    return;
  }


  /* =======================================================
     GSAP FALLBACK
  ======================================================= */

  if (
    typeof gsap === "undefined"
  ) {

    items.forEach(item => {
      item.style.opacity = "1";
    });

    return;
  }


  /* =======================================================
     REGISTER SCROLLTRIGGER
  ======================================================= */

  if (
    typeof ScrollTrigger !== "undefined"
  ) {

    try {

      gsap.registerPlugin(
        ScrollTrigger
      );

    } catch (error) {

      console.warn(
        "Lexora Section 2 ScrollTrigger error:",
        error
      );

    }

  }


  /* =======================================================
     SVG PATH LENGTH
  ======================================================= */

  paths.forEach(path => {

    const length =
      path.getTotalLength();

    path.style.strokeDasharray =
      `${length} ${length}`;

    path.style.strokeDashoffset =
      length;

  });


  /* =======================================================
     INITIAL STATES
  ======================================================= */

  gsap.set(
    eyebrow,
    {
      opacity: 0,
      y: 20
    }
  );


  gsap.set(
    title,
    {
      opacity: 0,
      y: 38
    }
  );


  gsap.set(
    description,
    {
      opacity: 0,
      y: 20
    }
  );


  gsap.set(
    center,
    {
      opacity: 0,
      scale: .72
    }
  );


  gsap.set(
    centerImage,
    {
      clipPath:
        "circle(0% at 50% 50%)"
    }
  );


  gsap.set(
    items,
    {
      opacity: 0,
      scale: .88
    }
  );


  /* =======================================================
     MASTER TIMELINE
  ======================================================= */

  const tl = gsap.timeline({
    paused: true
  });


  /* eyebrow */

  tl.to(
    eyebrow,
    {
      opacity: 1,
      y: 0,
      duration: .55,
      ease: "power3.out"
    }
  );


  /* heading */

  tl.to(
    title,
    {
      opacity: 1,
      y: 0,
      duration: .75,
      ease: "power4.out"
    },
    "-=.28"
  );


  /* description */

  tl.to(
    description,
    {
      opacity: 1,
      y: 0,
      duration: .55,
      ease: "power3.out"
    },
    "-=.4"
  );


  /* CENTER */

  tl.to(
    center,
    {
      opacity: 1,
      scale: 1,
      duration: .8,
      ease: "back.out(1.2)"
    },
    "-=.15"
  );


  /* CENTER IMAGE */

  tl.to(
    centerImage,
    {
      clipPath:
        "circle(100% at 50% 50%)",
      duration: .8,
      ease: "power3.inOut"
    },
    "-=.55"
  );


  /* SVG CONNECTORS */

  tl.to(
    paths,
    {
      strokeDashoffset: 0,
      duration: 1.1,
      stagger: .12,
      ease: "power2.inOut"
    },
    "-=.5"
  );


  /* SURROUNDING ITEMS */

  tl.to(
    items,
    {
      opacity: 1,
      scale: 1,
      duration: .65,
      stagger: .12,
      ease: "power3.out"
    },
    "-=.65"
  );


  /* =======================================================
     START WHEN SECTION ENTERS VIEW
  ======================================================= */

  if (
    typeof ScrollTrigger !== "undefined"
  ) {

    ScrollTrigger.create({

      trigger: section,

      start: "top 72%",

      once: true,

      onEnter: () => {

        if (!reduceMotion) {

          tl.play();

        } else {

          tl.progress(1);

        }

      }

    });

  } else {

    tl.play();

  }


  /* =======================================================
     IMAGE HOVER
  ======================================================= */

  items.forEach(item => {

    const image =
      item.querySelector(
        ".lexora-dm2__media img"
      );

    if (!image) return;


    item.addEventListener(
      "mouseenter",
      () => {

        gsap.to(
          image,
          {
            scale: 1.1,
            duration: .55,
            ease: "power3.out"
          }
        );

      }
    );


    item.addEventListener(
      "mouseleave",
      () => {

        gsap.to(
          image,
          {
            scale: 1,
            duration: .55,
            ease: "power3.out"
          }
        );

      }
    );

  });


})();

/* =========================================================
   LEXORA DELIVERY MODES â€” SECTION 3
   RELIABLE PINNED SCROLL ENGINE

   Uses CSS sticky for the actual pin and a lightweight
   scroll-progress engine for the cinematic transformation.
   GSAP/ScrollTrigger can still be present elsewhere in the
   project; Section 3 does not depend on a CDN being available.
========================================================= */

(() => {
  "use strict";

  const section = document.querySelector("#delivery-modes-section-3");
  if (!section) return;

  const pin = section.querySelector(".lexora-dm3__pin");
  const intro = section.querySelector(".lexora-dm3__intro");
  const hero = section.querySelector(".lexora-dm3__hero");
  const heroImg = section.querySelector(".lexora-dm3__hero-image img");
  const heroShade = section.querySelector(".lexora-dm3__hero-shade");
  const content = section.querySelector(".lexora-dm3__content");
  const contentParts = section.querySelectorAll(
    ".lexora-dm3__content-label, .lexora-dm3__content h3, .lexora-dm3__content p, .lexora-dm3__content-meta"
  );
  const orbitItems = [...section.querySelectorAll(".lexora-dm3__orbit")];
  const scrollIndicator = section.querySelector(".lexora-dm3__scroll");
  const scrollLine = section.querySelector(".lexora-dm3__scroll i");

  if (!pin || !hero || !content) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));

  const smooth = (value) =>
    value * value * (3 - 2 * value);

  const lerp = (a, b, t) =>
    a + (b - a) * t;

  const set = (element, property, value) => {
    if (element) element.style[property] = value;
  };

  const outward = [
    [-95, -60],
    [-70, 0],
    [-95, 60],
    [95, -60],
    [70, 0],
    [95, 60]
  ];

  let ticking = false;
  let lastProgress = -1;

  function getProgress() {
    const rect = section.getBoundingClientRect();
    const scrollDistance = Math.max(
      1,
      section.offsetHeight - window.innerHeight
    );
    return clamp((-rect.top) / scrollDistance);
  }

  function render(progress) {
    if (reduceMotion) {
      progress = 1;
    }

    if (Math.abs(progress - lastProgress) < 0.001 && !reduceMotion) {
      return;
    }

    lastProgress = progress;

    /* -----------------------------------------------------
       INTRO: visible first, then exits upward.
    ----------------------------------------------------- */
    const introProgress = smooth(clamp((progress - 0.03) / 0.20));

    set(intro, "opacity", String(1 - introProgress));
    set(
      intro,
      "transform",
      `translate3d(-50%, ${-38 * introProgress}px, 0)`
    );

    /* -----------------------------------------------------
       SURROUNDING IMAGES:
       spread -> flip -> fade -> disappear.
    ----------------------------------------------------- */
    const orbitProgress = smooth(clamp((progress - 0.06) / 0.48));

    orbitItems.forEach((item, index) => {
      const delay = index * 0.045;
      const local = smooth(clamp((orbitProgress - delay) / 0.78));
      const [directionX, directionY] = outward[index] || [0, 0];
      const rotation = (index % 2 === 0 ? -1 : 1) * (105 + index * 6) * local;
      const rotationX = (index % 2 === 0 ? 1 : -1) * 16 * local;
      const scale = lerp(1, 0.38, local);
      const opacity = 1 - local;
      const blur = 5 * local;

      set(
        item,
        "transform",
        `translate3d(${directionX * local}px, ${directionY * local}px, 0) rotate(${rotation / 4}deg) rotateX(${rotationX}deg) rotateY(${rotation}deg) scale(${scale})`
      );
      set(item, "opacity", String(opacity));
      set(item, "filter", `blur(${blur}px)`);
    });

    /* -----------------------------------------------------
       HERO:
       starts as the large center image and progressively
       takes over the complete viewport.
    ----------------------------------------------------- */
    const heroProgress = smooth(clamp((progress - 0.38) / 0.52));
    const isMobile = window.matchMedia("(max-width:700px)").matches;

    let startWidth = isMobile ? 60 : 46;
    let startHeight = isMobile ? 37 : 38;
    let startTop = isMobile ? 65 : 64;

    const width = lerp(startWidth, 100, heroProgress);
    const height = lerp(startHeight, 100, heroProgress);
    const top = lerp(startTop, 50, heroProgress);
    const radius = lerp(10, 0, heroProgress);

    set(hero, "width", `${width}vw`);
    set(hero, "height", `${height}vh`);
    set(hero, "top", `${top}%`);
    set(hero, "left", "50%");
    set(hero, "borderRadius", `${radius}px`);
    set(hero, "transform", "translate3d(-50%, -50%, 0)");

    const imageScale = lerp(1, 1.045, heroProgress);
    set(heroImg, "transform", `scale(${imageScale})`);

    /* -----------------------------------------------------
       FINAL IMAGE OVERLAY + CONTENT.
    ----------------------------------------------------- */
    const finalProgress = smooth(clamp((progress - 0.70) / 0.30));

    set(heroShade, "opacity", String(finalProgress * 0.84));
    set(content, "opacity", String(finalProgress));
    set(
      content,
      "transform",
      `translate3d(0, ${lerp(42, 0, finalProgress)}px, 0)`
    );

    contentParts.forEach((part, index) => {
      const partStart = 0.18 + index * 0.10;
      const partProgress = smooth(
        clamp((finalProgress - partStart) / 0.45)
      );

      set(part, "opacity", String(partProgress));
      set(
        part,
        "transform",
        `translate3d(0, ${lerp(22, 0, partProgress)}px, 0)`
      );
    });

    /* -----------------------------------------------------
       SCROLL INDICATOR.
    ----------------------------------------------------- */
    set(
      scrollIndicator,
      "opacity",
      String(1 - clamp(progress / 0.16))
    );

    set(
      scrollLine,
      "transform",
      `scaleY(${0.55 + Math.sin(progress * Math.PI * 8) * 0.15})`
    );
  }

  function requestRender() {
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      ticking = false;
      render(getProgress());
    });
  }

  /* -------------------------------------------------------
     Initial state.
  ------------------------------------------------------- */
  render(0);

  /* -------------------------------------------------------
     Scroll-driven animation.
  ------------------------------------------------------- */
  window.addEventListener("scroll", requestRender, {
    passive: true
  });

  window.addEventListener("resize", requestRender, {
    passive: true
  });

  window.addEventListener("orientationchange", requestRender, {
    passive: true
  });

  /* -------------------------------------------------------
     Refresh after images finish loading.
  ------------------------------------------------------- */
  const images = section.querySelectorAll("img");
  let pending = images.length;

  const imageReady = () => {
    pending -= 1;
    if (pending <= 0) requestRender();
  };

  images.forEach((image) => {
    if (image.complete) {
      imageReady();
    } else {
      image.addEventListener("load", imageReady, { once: true });
      image.addEventListener("error", imageReady, { once: true });
    }
  });

  /* -------------------------------------------------------
     Keep the initial state correct if the page opens with
     a hash or browser restores an old scroll position.
  ------------------------------------------------------- */
  window.addEventListener("pageshow", requestRender);
  window.addEventListener("load", requestRender);

})();


/* Delivery Modes section 4: layered, autoplaying image carousel. */
(() => {
  "use strict";

  const visual = document.querySelector("#delivery-modes-section-4 .lexora-dm4__visual");
  const ring = document.getElementById("dm4Ring");
  const prev = document.getElementById("dm4Prev");
  const next = document.getElementById("dm4Next");
  if (!visual || !ring || !prev || !next) return;

  const items = [...ring.querySelectorAll(".lexora-dm4__item")];
  if (!items.length) return;
  let activeIndex = 0;
  let timer = null;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function render() {
    const count = items.length;
    items.forEach((item, index) => {
      let offset = (index - activeIndex + count) % count;
      if (offset > count / 2) offset -= count;
      item.classList.remove("is-active", "is-behind-left", "is-behind-right", "is-peek-left", "is-peek-right", "is-back");
      item.setAttribute("aria-pressed", String(offset === 0));
      if (offset === 0) item.classList.add("is-active");
      else if (offset === -1) item.classList.add("is-behind-left");
      else if (offset === 1) item.classList.add("is-behind-right");
      else if (offset === -2) item.classList.add("is-peek-left");
      else if (offset === 2) item.classList.add("is-peek-right");
      else item.classList.add("is-back");
    });
  }

  function go(step) {
    activeIndex = (activeIndex + step + items.length) % items.length;
    render();
  }

  items.forEach((item, index) => {
    const image = item.querySelector("img");
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-label", `Show image ${index + 1}: ${image?.alt || "Delivery mode"}`);
    item.setAttribute("aria-pressed", "false");
    item.addEventListener("click", () => { activeIndex = index; render(); });
    item.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activeIndex = index;
        render();
      }
    });
  });

  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  render();

  function startAutoplay() {
    if (reduceMotion || timer) return;
    timer = window.setInterval(() => go(1), 3200);
  }
  function stopAutoplay() {
    window.clearInterval(timer);
    timer = null;
  }
  visual.addEventListener("mouseenter", stopAutoplay);
  visual.addEventListener("mouseleave", startAutoplay);
  visual.addEventListener("focusin", stopAutoplay);
  visual.addEventListener("focusout", event => {
    if (!visual.contains(event.relatedTarget)) startAutoplay();
  });
  startAutoplay();
})();
/* =========================================================
   LEXORA â€” DELIVERY MODES SECTION 2
========================================================= */

(() => {

  const section = document.querySelector(
    ".lexora-dm2"
  );

  if (!section) return;

  /* Keep section 2 visible in its resting layout instead of applying duplicate scroll reveals. */
  section.querySelectorAll(".lexora-dm2__heading, .lexora-dm2__center, .lexora-dm2__item").forEach(element => {
    element.style.opacity = "1";
    element.style.transform = "none";
  });
  section.querySelectorAll(".dm2-path").forEach(path => {
    path.style.strokeDasharray = "none";
    path.style.strokeDashoffset = "0";
  });
  section.querySelector(".lexora-dm2__center-image").style.clipPath = "none";
  return;


  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;


  const heading = section.querySelector(
    ".lexora-dm2__heading"
  );

  const eyebrow = section.querySelector(
    ".lexora-dm2__eyebrow"
  );

  const title = section.querySelector(
    ".lexora-dm2__heading h2"
  );

  const description = section.querySelector(
    ".lexora-dm2__heading p"
  );

  const center = section.querySelector(
    ".lexora-dm2__center"
  );

  const centerImage = section.querySelector(
    ".lexora-dm2__center-image"
  );

  const items = section.querySelectorAll(
    ".lexora-dm2__item"
  );

  const paths = section.querySelectorAll(
    ".dm2-path"
  );


  /* =======================================================
     MOBILE
  ======================================================= */

  if (window.innerWidth <= 700) {

    if (
      typeof gsap === "undefined" ||
      reduceMotion
    ) {

      items.forEach(item => {
        item.style.opacity = "1";
      });

      return;
    }


    gsap.fromTo(
      center,
      {
        opacity: 0,
        y: 30,
        scale: .92
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: .8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: section,
          start: "top 75%",
          once: true
        }
      }
    );


    gsap.fromTo(
      items,
      {
        opacity: 0,
        y: 30
      },
      {
        opacity: 1,
        y: 0,
        duration: .65,
        stagger: .1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: section,
          start: "top 65%",
          once: true
        }
      }
    );

    return;
  }


  /* =======================================================
     GSAP FALLBACK
  ======================================================= */

  if (
    typeof gsap === "undefined"
  ) {

    items.forEach(item => {
      item.style.opacity = "1";
    });

    return;
  }


  /* =======================================================
     REGISTER SCROLLTRIGGER
  ======================================================= */

  if (
    typeof ScrollTrigger !== "undefined"
  ) {

    try {

      gsap.registerPlugin(
        ScrollTrigger
      );

    } catch (error) {

      console.warn(
        "Lexora Section 2 ScrollTrigger error:",
        error
      );

    }

  }


  /* =======================================================
     SVG PATH LENGTH
  ======================================================= */

  paths.forEach(path => {

    const length =
      path.getTotalLength();

    path.style.strokeDasharray =
      `${length} ${length}`;

    path.style.strokeDashoffset =
      length;

  });


  /* =======================================================
     INITIAL STATES
  ======================================================= */

  gsap.set(
    eyebrow,
    {
      opacity: 0,
      y: 20
    }
  );


  gsap.set(
    title,
    {
      opacity: 0,
      y: 38
    }
  );


  gsap.set(
    description,
    {
      opacity: 0,
      y: 20
    }
  );


  gsap.set(
    center,
    {
      opacity: 0,
      scale: .72
    }
  );


  gsap.set(
    centerImage,
    {
      clipPath:
        "circle(0% at 50% 50%)"
    }
  );


  gsap.set(
    items,
    {
      opacity: 0,
      scale: .88
    }
  );


  /* =======================================================
     MASTER TIMELINE
  ======================================================= */

  const tl = gsap.timeline({
    paused: true
  });


  /* eyebrow */

  tl.to(
    eyebrow,
    {
      opacity: 1,
      y: 0,
      duration: .55,
      ease: "power3.out"
    }
  );


  /* heading */

  tl.to(
    title,
    {
      opacity: 1,
      y: 0,
      duration: .75,
      ease: "power4.out"
    },
    "-=.28"
  );


  /* description */

  tl.to(
    description,
    {
      opacity: 1,
      y: 0,
      duration: .55,
      ease: "power3.out"
    },
    "-=.4"
  );


  /* CENTER */

  tl.to(
    center,
    {
      opacity: 1,
      scale: 1,
      duration: .8,
      ease: "back.out(1.2)"
    },
    "-=.15"
  );


  /* CENTER IMAGE */

  tl.to(
    centerImage,
    {
      clipPath:
        "circle(100% at 50% 50%)",
      duration: .8,
      ease: "power3.inOut"
    },
    "-=.55"
  );


  /* SVG CONNECTORS */

  tl.to(
    paths,
    {
      strokeDashoffset: 0,
      duration: 1.1,
      stagger: .12,
      ease: "power2.inOut"
    },
    "-=.5"
  );


  /* SURROUNDING ITEMS */

  tl.to(
    items,
    {
      opacity: 1,
      scale: 1,
      duration: .65,
      stagger: .12,
      ease: "power3.out"
    },
    "-=.65"
  );


  /* =======================================================
     START WHEN SECTION ENTERS VIEW
  ======================================================= */

  if (
    typeof ScrollTrigger !== "undefined"
  ) {

    ScrollTrigger.create({

      trigger: section,

      start: "top 72%",

      once: true,

      onEnter: () => {

        if (!reduceMotion) {

          tl.play();

        } else {

          tl.progress(1);

        }

      }

    });

  } else {

    tl.play();

  }


  /* =======================================================
     IMAGE HOVER
  ======================================================= */

  items.forEach(item => {

    const image =
      item.querySelector(
        ".lexora-dm2__media img"
      );

    if (!image) return;


    item.addEventListener(
      "mouseenter",
      () => {

        gsap.to(
          image,
          {
            scale: 1.1,
            duration: .55,
            ease: "power3.out"
          }
        );

      }
    );


    item.addEventListener(
      "mouseleave",
      () => {

        gsap.to(
          image,
          {
            scale: 1,
            duration: .55,
            ease: "power3.out"
          }
        );

      }
    );

  });


})();

/* =========================================================
   LEXORA DELIVERY MODES â€” SECTION 3
   RELIABLE PINNED SCROLL ENGINE

   Uses CSS sticky for the actual pin and a lightweight
   scroll-progress engine for the cinematic transformation.
   GSAP/ScrollTrigger can still be present elsewhere in the
   project; Section 3 does not depend on a CDN being available.
========================================================= */

(() => {
  "use strict";

  const section = document.querySelector("#delivery-modes-section-3");
  if (!section) return;

  const pin = section.querySelector(".lexora-dm3__pin");
  const intro = section.querySelector(".lexora-dm3__intro");
  const hero = section.querySelector(".lexora-dm3__hero");
  const heroImg = section.querySelector(".lexora-dm3__hero-image img");
  const heroShade = section.querySelector(".lexora-dm3__hero-shade");
  const content = section.querySelector(".lexora-dm3__content");
  const contentParts = section.querySelectorAll(
    ".lexora-dm3__content-label, .lexora-dm3__content h3, .lexora-dm3__content p, .lexora-dm3__content-meta"
  );
  const orbitItems = [...section.querySelectorAll(".lexora-dm3__orbit")];
  const scrollIndicator = section.querySelector(".lexora-dm3__scroll");
  const scrollLine = section.querySelector(".lexora-dm3__scroll i");

  if (!pin || !hero || !content) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));

  const smooth = (value) =>
    value * value * (3 - 2 * value);

  const lerp = (a, b, t) =>
    a + (b - a) * t;

  const set = (element, property, value) => {
    if (element) element.style[property] = value;
  };

  const outward = [
    [-95, -60],
    [-70, 0],
    [-95, 60],
    [95, -60],
    [70, 0],
    [95, 60]
  ];

  let ticking = false;
  let lastProgress = -1;

  function getProgress() {
    const rect = section.getBoundingClientRect();
    const scrollDistance = Math.max(
      1,
      section.offsetHeight - window.innerHeight
    );
    return clamp((-rect.top) / scrollDistance);
  }

  function render(progress) {
    if (reduceMotion) {
      progress = 1;
    }

    if (Math.abs(progress - lastProgress) < 0.001 && !reduceMotion) {
      return;
    }

    lastProgress = progress;

    /* -----------------------------------------------------
       INTRO: visible first, then exits upward.
    ----------------------------------------------------- */
    const introProgress = smooth(clamp((progress - 0.03) / 0.20));

    set(intro, "opacity", String(1 - introProgress));
    set(
      intro,
      "transform",
      `translate3d(-50%, ${-38 * introProgress}px, 0)`
    );

    /* -----------------------------------------------------
       SURROUNDING IMAGES:
       spread -> flip -> fade -> disappear.
    ----------------------------------------------------- */
    const orbitProgress = smooth(clamp((progress - 0.06) / 0.48));

    orbitItems.forEach((item, index) => {
      const delay = index * 0.045;
      const local = smooth(clamp((orbitProgress - delay) / 0.78));
      const [directionX, directionY] = outward[index] || [0, 0];
      const rotation = (index % 2 === 0 ? -1 : 1) * (105 + index * 6) * local;
      const rotationX = (index % 2 === 0 ? 1 : -1) * 16 * local;
      const scale = lerp(1, 0.38, local);
      const opacity = 1 - local;
      const blur = 5 * local;

      set(
        item,
        "transform",
        `translate3d(${directionX * local}px, ${directionY * local}px, 0) rotate(${rotation / 4}deg) rotateX(${rotationX}deg) rotateY(${rotation}deg) scale(${scale})`
      );
      set(item, "opacity", String(opacity));
      set(item, "filter", `blur(${blur}px)`);
    });

    /* -----------------------------------------------------
       HERO:
       starts as the large center image and progressively
       takes over the complete viewport.
    ----------------------------------------------------- */
    const heroProgress = smooth(clamp((progress - 0.38) / 0.52));
    const isMobile = window.matchMedia("(max-width:700px)").matches;

    let startWidth = isMobile ? 60 : 46;
    let startHeight = isMobile ? 37 : 38;
    let startTop = isMobile ? 65 : 64;

    const width = lerp(startWidth, 100, heroProgress);
    const height = lerp(startHeight, 100, heroProgress);
    const top = lerp(startTop, 50, heroProgress);
    const radius = lerp(10, 0, heroProgress);

    set(hero, "width", `${width}vw`);
    set(hero, "height", `${height}vh`);
    set(hero, "top", `${top}%`);
    set(hero, "left", "50%");
    set(hero, "borderRadius", `${radius}px`);
    set(hero, "transform", "translate3d(-50%, -50%, 0)");

    const imageScale = lerp(1, 1.045, heroProgress);
    set(heroImg, "transform", `scale(${imageScale})`);

    /* -----------------------------------------------------
       FINAL IMAGE OVERLAY + CONTENT.
    ----------------------------------------------------- */
    const finalProgress = smooth(clamp((progress - 0.70) / 0.30));

    set(heroShade, "opacity", String(finalProgress * 0.84));
    set(content, "opacity", String(finalProgress));
    set(
      content,
      "transform",
      `translate3d(0, ${lerp(42, 0, finalProgress)}px, 0)`
    );

    contentParts.forEach((part, index) => {
      const partStart = 0.18 + index * 0.10;
      const partProgress = smooth(
        clamp((finalProgress - partStart) / 0.45)
      );

      set(part, "opacity", String(partProgress));
      set(
        part,
        "transform",
        `translate3d(0, ${lerp(22, 0, partProgress)}px, 0)`
      );
    });

    /* -----------------------------------------------------
       SCROLL INDICATOR.
    ----------------------------------------------------- */
    set(
      scrollIndicator,
      "opacity",
      String(1 - clamp(progress / 0.16))
    );

    set(
      scrollLine,
      "transform",
      `scaleY(${0.55 + Math.sin(progress * Math.PI * 8) * 0.15})`
    );
  }

  function requestRender() {
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      ticking = false;
      render(getProgress());
    });
  }

  /* -------------------------------------------------------
     Initial state.
  ------------------------------------------------------- */
  render(0);

  /* -------------------------------------------------------
     Scroll-driven animation.
  ------------------------------------------------------- */
  window.addEventListener("scroll", requestRender, {
    passive: true
  });

  window.addEventListener("resize", requestRender, {
    passive: true
  });

  window.addEventListener("orientationchange", requestRender, {
    passive: true
  });

  /* -------------------------------------------------------
     Refresh after images finish loading.
  ------------------------------------------------------- */
  const images = section.querySelectorAll("img");
  let pending = images.length;

  const imageReady = () => {
    pending -= 1;
    if (pending <= 0) requestRender();
  };

  images.forEach((image) => {
    if (image.complete) {
      imageReady();
    } else {
      image.addEventListener("load", imageReady, { once: true });
      image.addEventListener("error", imageReady, { once: true });
    }
  });

  /* -------------------------------------------------------
     Keep the initial state correct if the page opens with
     a hash or browser restores an old scroll position.
  ------------------------------------------------------- */
  window.addEventListener("pageshow", requestRender);
  window.addEventListener("load", requestRender);

})();


/* =========================================================
   LEXORA DELIVERY MODES â€” SECTION 5
   DELIVERY FORMAT COMPARISON
   Tab-based dynamic panel with level bars and animations
========================================================= */

(() => {
  "use strict";

  const section = document.querySelector("#delivery-modes-section-5");
  if (!section) return;

  const tabs = section.querySelectorAll(".lexora-dm5__tab");
  const panels = section.querySelectorAll(".lexora-dm5__panel");
  const indicator = section.querySelector(".lexora-dm5__tab-indicator");
  const tabContainer = section.querySelector(".lexora-dm5__tabs");

  if (!tabs.length || !panels.length || !indicator || !tabContainer) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ================================================
  // UPDATE INDICATOR POSITION
  // ================================================

  function updateIndicator(activeTab) {
    const containerRect = tabContainer.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();

    const left = tabRect.left - containerRect.left;
    const width = tabRect.width;

    indicator.style.width = `${width}px`;
    indicator.style.transform = `translateX(${left}px)`;
  }

  // ================================================
  // ACTIVATE TAB AND PANEL
  // ================================================

  function activateTab(tab) {
    const tabName = tab.dataset.tab;
    const targetPanel = section.querySelector(`[data-panel="${tabName}"]`);

    if (!targetPanel) return;

    // Update tab states
    tabs.forEach(t => {
      t.classList.remove("lexora-dm5__tab--active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("lexora-dm5__tab--active");
    tab.setAttribute("aria-selected", "true");

    // Update indicator position
    updateIndicator(tab);

    // Update panel states with animation
    panels.forEach(panel => {
      if (panel === targetPanel) {
        panel.classList.add("lexora-dm5__panel--active");

        // Animate level bars with staggered delay
        if (!reduceMotion) {
          const levelBars = panel.querySelectorAll(".lexora-dm5__level-bar");
          levelBars.forEach((bar, index) => {
            const segments = bar.querySelectorAll(".lexora-dm5__level-segment");
            const level = parseInt(bar.dataset.level, 10);

            segments.forEach((segment, segIndex) => {
              if (segIndex < level) {
                segment.style.animationDelay = `${(index * 0.08) + (segIndex * 0.04)}s`;
                segment.style.animationName = "dm5-level-fill";
                segment.style.animationDuration = "0.4s";
                segment.style.animationFillMode = "forwards";
              } else {
                segment.style.animation = "none";
                segment.style.background = "var(--dm5-level-bg)";
              }
            });
          });
        }
      } else {
        panel.classList.remove("lexora-dm5__panel--active");

        // Reset level bars
        const levelBars = panel.querySelectorAll(".lexora-dm5__level-bar");
        levelBars.forEach(bar => {
          const segments = bar.querySelectorAll(".lexora-dm5__level-segment");
          segments.forEach(segment => {
            segment.style.animation = "none";
            segment.style.background = "var(--dm5-level-bg)";
          });
        });
      }
    });
  }

  // ================================================
  // TAB CLICK HANDLERS
  // ================================================

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("lexora-dm5__tab--active")) return;
      activateTab(tab);
    });
  });

  // ================================================
  // INITIAL STATE
  // ================================================

  function initialize() {
    const activeTab = section.querySelector(".lexora-dm5__tab--active");
    if (activeTab) {
      // Set initial indicator position after a small delay to ensure layout is complete
      setTimeout(() => {
        updateIndicator(activeTab);
      }, 100);

      // Set initial level bar states
      const activePanel = section.querySelector(".lexora-dm5__panel--active");
      if (activePanel) {
        const levelBars = activePanel.querySelectorAll(".lexora-dm5__level-bar");
        levelBars.forEach(bar => {
          const segments = bar.querySelectorAll(".lexora-dm5__level-segment");
          const level = parseInt(bar.dataset.level, 10);

          segments.forEach((segment, segIndex) => {
            if (segIndex < level) {
              segment.style.background = "var(--dm5-level-fill)";
            } else {
              segment.style.background = "var(--dm5-level-bg)";
            }
          });
        });
      }
    }
  }

  // ================================================
  // SCROLL-INTO-VIEW ANIMATION
  // ================================================

  function setupScrollAnimation() {
    if (reduceMotion) {
      // Show everything immediately if reduced motion
      tabs.forEach(tab => tab.style.opacity = "1");
      panels.forEach(panel => {
        panel.style.opacity = "1";
        panel.style.visibility = "visible";
        panel.style.transform = "none";
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            // Animate tabs and panel on scroll
            if (typeof gsap !== "undefined") {
              gsap.fromTo(
                tabs,
                { opacity: 0, y: 20 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.5,
                  stagger: 0.08,
                  ease: "power3.out"
                }
              );

              gsap.fromTo(
                indicator,
                { opacity: 0, scale: 0.8 },
                {
                  opacity: 1,
                  scale: 1,
                  duration: 0.4,
                  delay: 0.3,
                  ease: "power3.out"
                }
              );

              const activePanel = section.querySelector(".lexora-dm5__panel--active");
              if (activePanel) {
                gsap.fromTo(
                  activePanel,
                  { opacity: 0, x: 30 },
                  {
                    opacity: 1,
                    x: 0,
                    duration: 0.5,
                    delay: 0.2,
                    ease: "power3.out"
                  }
                );
              }
            } else {
              // Fallback without GSAP
              tabs.forEach((tab, index) => {
                tab.style.transition = `opacity 0.5s ease, transform 0.5s ease ${index * 0.08}s`;
                tab.style.opacity = "1";
                tab.style.transform = "translateY(0)";
              });

              indicator.style.transition = "opacity 0.4s ease 0.3s, transform 0.4s ease 0.3s";
              indicator.style.opacity = "1";
              indicator.style.transform = "scale(1)";

              const activePanel = section.querySelector(".lexora-dm5__panel--active");
              if (activePanel) {
                activePanel.style.transition = "opacity 0.5s ease 0.2s, transform 0.5s ease 0.2s";
                activePanel.style.opacity = "1";
                activePanel.style.transform = "translateX(0)";
              }
            }

            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    observer.observe(section);

    // Set initial hidden state for animation
    tabs.forEach(tab => {
      tab.style.opacity = "0";
      tab.style.transform = "translateY(20px)";
    });

    indicator.style.opacity = "0";
    indicator.style.transform = "scale(0.8)";

    const activePanel = section.querySelector(".lexora-dm5__panel--active");
    if (activePanel) {
      activePanel.style.opacity = "0";
      activePanel.style.transform = "translateX(30px)";
    }
  }

  // ================================================
  // HANDLE WINDOW RESIZE
  // ================================================

  window.addEventListener("resize", () => {
    const activeTab = section.querySelector(".lexora-dm5__tab--active");
    if (activeTab) {
      // Use requestAnimationFrame to ensure smooth updates
      requestAnimationFrame(() => {
        updateIndicator(activeTab);
      });
    }
  });

  // ================================================
  // INITIALIZE
  // ================================================

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initialize();
      setupScrollAnimation();
    }, { once: true });
  } else {
    initialize();
    setupScrollAnimation();
  }

})();

// =========================================================
// LEXORA â€” DELIVERY MODES
// SECTION 6 â€” ONE VISUAL, THREE FORMATS
// Auto-advancing morph: crossfades the visual + caption between
// Online / On-site / Hybrid, filling a progress line as it goes.
// Tapping a stop jumps straight to that format and restarts the timer.
// Pauses on hover/focus and while the section is off-screen.
// =========================================================
(() => {
  const section = document.querySelector(".lexora-dm6");
  if (!section) return;

  const imgs = Array.from(section.querySelectorAll(".lexora-dm6__img"));
  const panels = Array.from(section.querySelectorAll(".lexora-dm6__panel"));
  const stops = Array.from(section.querySelectorAll(".lexora-dm6__stop"));
  const fill = section.querySelector("#dm6Fill");
  if (imgs.length < 3 || panels.length < 3 || stops.length < 3) return;

  const N = stops.length;
  const DURATION = 5000; // ms spent on each format before auto-advancing
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let current = 0;
  let raf = 0;
  let segStart = 0;
  let running = false;
  let inView = false;

  function setActive(i) {
    current = i;
    imgs.forEach((im, k) => im.classList.toggle("lexora-dm6__img--active", k === i));
    panels.forEach((pn, k) => pn.classList.toggle("lexora-dm6__panel--active", k === i));
    stops.forEach((st, k) => {
      const act = k === i;
      st.classList.toggle("lexora-dm6__stop--active", act);
      st.setAttribute("aria-selected", String(act));
    });
  }

  function tick(ts) {
    if (!running) return;
    if (!segStart) segStart = ts;
    const p = Math.min(1, (ts - segStart) / DURATION);
    if (fill) fill.style.width = (((current + p) / N) * 100).toFixed(2) + "%";
    if (p >= 1) {
      segStart = ts;
      setActive((current + 1) % N);
    }
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (running || reduceMotion || !inView) return;
    running = true;
    segStart = 0;
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function restart() {
    stop();
    if (fill) fill.style.width = ((current / N) * 100).toFixed(2) + "%";
    start();
  }

  stops.forEach((st, i) => {
    st.addEventListener("click", () => {
      setActive(i);
      restart();
    });
  });

  section.addEventListener("mouseenter", stop);
  section.addEventListener("mouseleave", start);
  section.addEventListener("focusin", stop);
  section.addEventListener("focusout", start);

  // Only auto-advance while the section is actually on screen.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      inView = entry.isIntersecting;
      if (inView) start();
      else stop();
    });
  }, { threshold: .4 });
  io.observe(section);

  setActive(0);
  if (reduceMotion && fill) fill.style.width = "0%";
})();


/* Inline accessible validation feedback for login and signup forms. */
(() => {
  "use strict";
  document.querySelectorAll(".auth-form").forEach((form) => {
    const controls = [...form.querySelectorAll("input")];
    const feedbackFor = (input) => {
      const field = input.closest(".auth-field") || input.closest(".auth-terms");
      if (!field) return null;
      let feedback = field.querySelector(".auth-validation-message");
      if (!feedback) {
        feedback = document.createElement("span");
        feedback.className = "auth-validation-message";
        feedback.id = `validation-${input.id || input.name}`;
        if (field.classList.contains("auth-terms")) field.insertAdjacentElement("afterend", feedback);
        else field.appendChild(feedback);
        const describedBy = (input.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
        if (!describedBy.includes(feedback.id)) input.setAttribute("aria-describedby", [...describedBy, feedback.id].join(" "));
      }
      return feedback;
    };
    const update = (input, force = false) => {
      const invalid = !input.checkValidity();
      input.setAttribute("aria-invalid", invalid ? "true" : "false");
      const field = input.closest(".auth-field") || input.closest(".auth-terms");
      if (field) field.classList.toggle("has-validation-error", invalid && (force || input.dataset.touched === "true"));
      const feedback = feedbackFor(input);
      if (feedback) feedback.textContent = invalid && (force || input.dataset.touched === "true") ? input.validationMessage : "";
    };
    controls.forEach((input) => {
      input.addEventListener("invalid", () => { input.dataset.touched = "true"; update(input, true); });
      input.addEventListener("blur", () => { input.dataset.touched = "true"; update(input); });
      input.addEventListener("input", () => update(input));
      input.addEventListener("change", () => update(input));
    });
  });
})();
