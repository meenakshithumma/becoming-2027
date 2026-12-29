(() => {
  "use strict";

  const STORAGE_KEY = "becoming_2027_v3";
  const LEGACY_V2_KEY = "becoming_2027_v2";
  const LEGACY_V1_KEY = "becoming_2027_v1";
  const INSTALL_DISMISS_KEY = "becoming_install_dismissed_v1";

  /* Direct-from-the-universe "You are..." affirmations */
  const UNIVERSE_SIGNS = [
    "You are allowing abundance and money naturally, and your timing is working in your favor.",
    "You are trusting yourself deeply — you do not need everyone's approval to live a life that feels true.",
    "You are your own safe place, and you have full permission to rest without guilt.",
    "You are stepping into a quiet, unmistakable glow that comes from keeping promises to yourself.",
    "You are right on time. Divine timing is arranging what feels delayed with greater grace than you imagined.",
    "You are allowed to honor your boundaries warmly, firmly, and without over-explaining.",
    "You are magnetic to aligned wealth, kind opportunities, and unhurried peace.",
    "You are releasing the urge to rush; your steady devotion is quietly building everything.",
    "You are worthy of soft mornings, nourishing meals, and joy that asks nothing in return.",
    "You are learning to hear your body early, trusting its whispers before they become shouts.",
    "You are outgrowing rooms that require you to shrink, and stepping into spaces that celebrate you.",
    "You are deeply guided — everything meant for you is already moving toward you."
  ];

  const HABITS = [
    "Wake up intentionally",
    "Exercise / movement",
    "Meditation / gratitude",
    "Focused work / learning",
    "Reading / current affairs",
    "Skincare / self-care",
    "Journaling",
    "Creative activity",
    "Sleep on time"
  ];

  const WEEKLY_PROMPTS = [
    { key: "wentWell", label: "1. What went well this week?" },
    { key: "proud", label: "2. What made me proud of myself?" },
    { key: "challenged", label: "3. What challenged me or felt heavy?" },
    { key: "learned", label: "4. What did I learn about myself this week?" },
    { key: "joy", label: "5. Moments that brought me genuine joy or peace" },
    { key: "boundaries", label: "6. Did I honor my boundaries and energy?" },
    { key: "release", label: "7. What am I ready to release from this week?" },
    { key: "kindness", label: "8. A gentle note of kindness to myself" }
  ];

  const ALIGNMENT_DIMS = [
    { key: "confidence", label: "Confidence & self-respect" },
    { key: "emotional", label: "Emotional balance" },
    { key: "physical", label: "Physical wellbeing" },
    { key: "spiritual", label: "Spirituality & inner peace" },
    { key: "productivity", label: "Productivity & focus" },
    { key: "relationships", label: "Relationships" },
    { key: "selfcare", label: "Self-care" }
  ];

  const MONTHLY_SECTIONS = [
    { key: "memories", label: "My month in memories" },
    { key: "growth", label: "Personal growth" },
    { key: "health", label: "Health & wellbeing" },
    { key: "mindset", label: "Mindset & spirituality" },
    { key: "relationships", label: "Relationships & connections" },
    { key: "achievements", label: "My personal achievements" },
    { key: "honest", label: "My honest reflection" },
    { key: "vision", label: "My next-month vision" }
  ];

  const DEFAULT_AFFIRMATIONS = [
    "I am becoming a woman who trusts her own timing and moves without panic.",
    "I am a calm, capable steward of my money, my energy, and my peace.",
    "I am soft in my presence and crystal clear in my boundaries.",
    "I am allowed to rest deeply, enjoy beauty, and still accomplish meaningful work.",
    "I am proud of the small, consistent promises I keep to myself every week.",
    "I am open to unexpected abundance arriving with ease and warmth."
  ];

  const DEFAULT_SEASONS = [
    { id: "Q1", title: "Q1 2027", theme: "Foundation & Clarity", priorities: "Gentle routines, grounded mornings, clean financial rhythm.", progress: 25 },
    { id: "Q2", title: "Q2 2027", theme: "Momentum & Craft", priorities: "Deep focused work, creative output, nourishing movement.", progress: 0 },
    { id: "Q3", title: "Q3 2027", theme: "Expansion & Trust", priorities: "Bold aligned choices, meaningful connections, travel & joy.", progress: 0 },
    { id: "Q4", title: "Q4 2027", theme: "Harvest & Rest", priorities: "Celebrate wins, consolidate abundance, slow intentional closing.", progress: 0 }
  ];

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const CURRENCY = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

  const today = new Date();
  const todayISO = toISO(today);

  function toISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getMondayRange(refDate) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const day = d.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const mon = new Date(d);
    mon.setDate(d.getDate() + diffToMon);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    return { start: toISO(mon), end: toISO(sun) };
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} ${SHORT_MONTHS[(m || 1) - 1]} ${y}`;
  }

  function formatINR(num) {
    return `₹${CURRENCY.format(Number(num) || 0)}`;
  }

  function makeId() {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function defaultWeeklyDraft() {
    const week = getMondayRange(today);
    return {
      weekStart: week.start,
      weekEnd: week.end,
      habits: {},   // { "habitIdx_dayIdx": true }
      prompts: {},  // { key: "" }
      sliders: { confidence: 3, emotional: 3, physical: 3, spiritual: 3, productivity: 3, relationships: 3, selfcare: 3 },
      intentions: { p1: "", p2: "", p3: "", habit: "", experience: "", letGo: "" }
    };
  }

  function defaultState() {
    const osReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return {
      reducedMotion: Boolean(osReduced),
      signIdx: 0,
      favoriteSigns: [],
      intention: "",
      winsFreeform: "",
      winEntries: [],
      reviewCadence: "weekly",
      weeklyDraft: defaultWeeklyDraft(),
      weeklySnapshots: [],
      monthlyResets: {}, // { "YYYY-MM": { memories, growth, ... } }
      healthHearts: {},
      healthNotes: {},
      moneyEntries: [],
      seasons: DEFAULT_SEASONS.map((s) => ({ ...s })),
      affirmations: DEFAULT_AFFIRMATIONS.map((text) => ({ id: makeId(), text })),
      alterEgo: { name: "", essence: "", standards: "", aesthetic: "", mantra: "" }
    };
  }

  function mergeDefaults(parsed) {
    const d = defaultState();
    return {
      ...d,
      ...parsed,
      weeklyDraft: {
        ...d.weeklyDraft,
        ...(parsed.weeklyDraft || {}),
        habits: parsed.weeklyDraft?.habits || {},
        prompts: parsed.weeklyDraft?.prompts || {},
        sliders: { ...d.weeklyDraft.sliders, ...(parsed.weeklyDraft?.sliders || {}) },
        intentions: { ...d.weeklyDraft.intentions, ...(parsed.weeklyDraft?.intentions || {}) }
      },
      favoriteSigns: Array.isArray(parsed.favoriteSigns) ? parsed.favoriteSigns : [],
      winEntries: Array.isArray(parsed.winEntries) ? parsed.winEntries : [],
      weeklySnapshots: Array.isArray(parsed.weeklySnapshots) ? parsed.weeklySnapshots : [],
      monthlyResets: parsed.monthlyResets && typeof parsed.monthlyResets === "object" ? parsed.monthlyResets : {},
      healthHearts: parsed.healthHearts && typeof parsed.healthHearts === "object" ? parsed.healthHearts : {},
      healthNotes: parsed.healthNotes && typeof parsed.healthNotes === "object" ? parsed.healthNotes : {},
      moneyEntries: Array.isArray(parsed.moneyEntries) ? parsed.moneyEntries : [],
      seasons: Array.isArray(parsed.seasons) && parsed.seasons.length === 4 ? parsed.seasons : d.seasons,
      affirmations: Array.isArray(parsed.affirmations) ? parsed.affirmations : d.affirmations,
      alterEgo: { ...d.alterEgo, ...(parsed.alterEgo || {}) }
    };
  }

  function migrateState() {
    const rawV3 = localStorage.getItem(STORAGE_KEY);
    if (rawV3) {
      try { return mergeDefaults(JSON.parse(rawV3)); } catch { return defaultState(); }
    }

    const base = defaultState();
    const rawV2 = localStorage.getItem(LEGACY_V2_KEY);
    if (rawV2) {
      try {
        const old = JSON.parse(rawV2);
        base.signIdx = old.signIdx || 0;
        base.favoriteSigns = Array.isArray(old.favoriteSigns) ? old.favoriteSigns : [];
        base.intention = old.intention || "";
        base.winsFreeform = old.winsFreeform || "";
        base.winEntries = Array.isArray(old.winEntries) ? old.winEntries : [];
        base.healthHearts = old.healthHearts || {};
        base.healthNotes = old.healthNotes || {};
        base.moneyEntries = Array.isArray(old.moneyEntries) ? old.moneyEntries : [];
        if (old.reviewDraft?.weekly?.notes) base.weeklyDraft.prompts.wentWell = old.reviewDraft.weekly.notes;
        if (old.reviewDraft?.monthly?.notes) {
          const mk = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
          base.monthlyResets[mk] = { memories: old.reviewDraft.monthly.notes };
        }
        return base;
      } catch { /* fall through */ }
    }

    const rawV1 = localStorage.getItem(LEGACY_V1_KEY);
    if (rawV1) {
      try {
        const old = JSON.parse(rawV1);
        if (typeof old.wins === "string") base.winsFreeform = old.wins;
        if (typeof old.reviews === "string") base.weeklyDraft.prompts.wentWell = old.reviews;
        if (typeof old.money === "string" && old.money.trim()) {
          const match = old.money.match(/(\d+(?:\.\d+)?)/);
          if (match) {
            base.moneyEntries.push({
              id: makeId(),
              date: todayISO,
              amount: Number(match[1]),
              note: old.money.replace(match[0], "").trim() || "Migrated entry",
              category: "Essentials"
            });
          }
        }
        if (Array.isArray(old.hearts)) {
          const ym = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
          old.hearts.forEach((d) => {
            const num = Number(d);
            if (num >= 1 && num <= 31) base.healthHearts[`${ym}-${String(num).padStart(2, "0")}`] = true;
          });
        }
      } catch { /* ignore */ }
    }
    return base;
  }

  let state = migrateState();
  let calYear = today.getFullYear();
  let calMonth = today.getMonth();
  let selectedDayISO = null;
  let resetYear = 2027;
  let resetMonth = 0; // January 2027
  let activeMoneyCat = "Food";
  let showAllMoneyMonths = false;
  let activeVaultPane = "seasons";
  let deferredInstallPrompt = null;
  let waitingWorker = null;
  let saveTimer = null;
  let toastTimer = null;
  let starflow = null;

  const $ = (id) => document.getElementById(id);

  function saveState(quiet = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const ind = $("globalSaveIndicator");
      if (ind) {
        ind.textContent = "Saving…";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          ind.textContent = navigator.onLine ? "Saved offline" : "Saved locally";
        }, 380);
      }
      if (!quiet) updateOverviewStats();
    } catch {
      showToast("Storage full — export a backup");
    }
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2300);
  }

  /* ---------- Navigation & Hero Ritual ---------- */
  function setActiveTab(tab, scrollIntoApp = false) {
    const valid = ["home", "wins", "reviews", "health", "money", "vault"];
    if (!valid.includes(tab)) tab = "home";

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const isAct = btn.dataset.tab === tab;
      btn.classList.toggle("active", isAct);
      if (isAct) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    document.querySelectorAll("main > section.tab-panel").forEach((sec) => {
      sec.classList.toggle("hidden", sec.id !== `tab-${tab}`);
    });

    if (history.replaceState) history.replaceState(null, "", `#${tab}`);

    if (scrollIntoApp) {
      $("appShell").scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      const shellTop = $("appShell").offsetTop;
      if (window.scrollY > shellTop + 10) {
        window.scrollTo({ top: shellTop, behavior: "smooth" });
      }
    }
  }

  function openVaultPane(pane = "seasons") {
    activeVaultPane = pane;
    document.querySelectorAll(".vault-pill").forEach((p) => p.classList.toggle("active", p.dataset.vault === pane));
    document.querySelectorAll(".vault-pane").forEach((el) => el.classList.toggle("hidden", el.id !== `vault-${pane}`));
    setActiveTab("vault", false);
  }

  function setupNavigation() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveTab(btn.dataset.tab, window.scrollY < $("signHero").offsetHeight * 0.4);
      });
    });

    document.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", () => setActiveTab(el.dataset.jump, false));
    });

    document.querySelectorAll("[data-open-vault]").forEach((el) => {
      el.addEventListener("click", () => openVaultPane(el.dataset.openVault));
    });

    $("vaultQuickBtn").addEventListener("click", () => openVaultPane(activeVaultPane));
    document.querySelectorAll(".vault-pill").forEach((p) => {
      p.addEventListener("click", () => openVaultPane(p.dataset.vault));
    });

    $("enterAppBtn").addEventListener("click", () => {
      $("appShell").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    $("backToSignBtn").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const hash = location.hash.replace("#", "").toLowerCase();
    if (["wins", "reviews", "health", "money", "vault"].includes(hash)) {
      setActiveTab(hash, false);
      requestAnimationFrame(() => $("appShell").scrollIntoView({ behavior: "auto", block: "start" }));
    } else if (window.matchMedia("(display-mode: standalone)").matches) {
      setActiveTab("home", false);
    }

    window.addEventListener("scroll", () => {
      if (state.reducedMotion) return;
      const hero = $("signHero");
      const y = window.scrollY;
      const h = hero.offsetHeight || 700;
      if (y <= h * 1.1) {
        const p = Math.min(1, y / (h * 0.72));
        hero.style.opacity = String(Math.max(0, 1 - p * 1.08));
        hero.style.transform = `translateY(${-y * 0.22}px) scale(${Math.max(0.93, 1 - p * 0.07)})`;
      }
    }, { passive: true });
  }

  /* ---------- Opening Sign & Home Hub ---------- */
  function renderSign(animate = false) {
    const idx = ((state.signIdx % UNIVERSE_SIGNS.length) + UNIVERSE_SIGNS.length) % UNIVERSE_SIGNS.length;
    state.signIdx = idx;
    const text = UNIVERSE_SIGNS[idx];
    const isFav = state.favoriteSigns.includes(idx);

    const apply = () => {
      $("dailySign").textContent = text;
      $("homeSignText").textContent = text;
      $("signCounter").textContent = `${idx + 1} / ${UNIVERSE_SIGNS.length}`;
      $("favSignHeart").textContent = isFav ? "♥" : "♡";
      $("favSignBtn").classList.toggle("saved", isFav);
      $("favSignBtn").setAttribute("aria-pressed", String(isFav));
    };

    if (animate && !state.reducedMotion) {
      $("dailySign").classList.add("fade");
      $("homeSignText").classList.add("fade");
      setTimeout(() => {
        apply();
        $("dailySign").classList.remove("fade");
        $("homeSignText").classList.remove("fade");
      }, 170);
    } else {
      apply();
    }
    renderFavoriteSigns();
  }

  function nextSign() {
    state.signIdx = (state.signIdx + 1) % UNIVERSE_SIGNS.length;
    renderSign(true);
    saveState(true);
  }

  function renderFavoriteSigns() {
    const card = $("favoritesCard");
    const list = $("favSignsList");
    const favs = state.favoriteSigns.filter((i) => UNIVERSE_SIGNS[i]);
    card.classList.toggle("hidden", favs.length === 0);
    $("favCountLabel").textContent = `${favs.length} saved`;
    list.innerHTML = favs
      .map(
        (i) => `
        <li class="fav-item">
          <span>“${escapeHTML(UNIVERSE_SIGNS[i])}”</span>
          <button type="button" class="entry-delete" data-unfav="${i}" aria-label="Remove sign">✕</button>
        </li>`
      )
      .join("");
    list.querySelectorAll("[data-unfav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.unfav);
        state.favoriteSigns = state.favoriteSigns.filter((x) => x !== i);
        renderSign(false);
        saveState(true);
      });
    });
  }

  function renderHomeSeasonsStrip() {
    $("homeSeasonsStrip").innerHTML = state.seasons
      .map(
        (s) => `
        <button type="button" class="season-chip" data-season-jump="${escapeHTML(s.id)}">
          <strong>${escapeHTML(s.id)}</strong>
          <span>${escapeHTML(s.theme || "2027")}</span>
          <div class="mini-track"><div class="mini-fill" style="width:${Math.max(0, Math.min(100, Number(s.progress) || 0))}%"></div></div>
        </button>`
      )
      .join("");
    $("homeSeasonsStrip").querySelectorAll("[data-season-jump]").forEach((btn) => {
      btn.addEventListener("click", () => openVaultPane("seasons"));
    });
  }

  function currentMonthPrefix() {
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  }

  function updateOverviewStats() {
    const prefix = currentMonthPrefix();
    const hearts = Object.keys(state.healthHearts).filter((k) => state.healthHearts[k] && k.startsWith(prefix)).length;
    const spend = state.moneyEntries
      .filter((e) => (e.date || "").startsWith(prefix))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    $("statWinsCount").textContent = String(state.winEntries.length);
    $("statHeartCount").textContent = `${hearts} ♥`;
    $("statHeartMonth").textContent = SHORT_MONTHS[today.getMonth()];
    $("statMoneyTotal").textContent = formatINR(spend);
    renderHomeSeasonsStrip();
  }

  /* ---------- 2. Wins (Parchment Pocket Book) ---------- */
  function renderWins() {
    $("winsTotalLabel").textContent = `${state.winEntries.length} ${state.winEntries.length === 1 ? "entry" : "entries"}`;
    const list = $("winsList");
    if (state.winEntries.length === 0) {
      list.innerHTML = `<li class="book-empty">Your pocket book is waiting for its first gentle victory.</li>`;
      return;
    }
    list.innerHTML = state.winEntries
      .map(
        (w) => `
        <li class="book-entry">
          <div class="entry-body">
            <p class="book-entry-text">${escapeHTML(w.text)}</p>
            <div class="book-entry-meta">
              <span class="book-stamp">${escapeHTML(w.tag || "Win")}</span>
              <span>${escapeHTML(formatDisplayDate(w.date))}</span>
            </div>
          </div>
          <button type="button" class="entry-delete" data-del-win="${escapeHTML(w.id)}" aria-label="Delete win">✕</button>
        </li>`
      )
      .join("");
    list.querySelectorAll("[data-del-win]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.winEntries = state.winEntries.filter((w) => w.id !== btn.dataset.delWin);
        renderWins();
        saveState();
      });
    });
  }

  /* ---------- 3. Reviews (Weekly Soft Sky & Monthly Twilight) ---------- */
  function setReviewCadence(cadence) {
    state.reviewCadence = cadence === "monthly" ? "monthly" : "weekly";
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      const act = btn.dataset.cadence === state.reviewCadence;
      btn.classList.toggle("active", act);
      btn.setAttribute("aria-selected", String(act));
    });
    $("weeklyPane").classList.toggle("hidden", state.reviewCadence !== "weekly");
    $("monthlyPane").classList.toggle("hidden", state.reviewCadence !== "monthly");
    saveState(true);
  }

  function renderWeeklyCheckIn() {
    const w = state.weeklyDraft;
    $("weekStartInput").value = w.weekStart || "";
    $("weekEndInput").value = w.weekEnd || "";

    // 9 habits Mon-Sun grid
    $("habitTrackerBody").innerHTML = HABITS.map((habit, hIdx) => {
      const cells = Array.from({ length: 7 }, (_, dIdx) => {
        const key = `${hIdx}_${dIdx}`;
        const done = Boolean(w.habits[key]);
        return `<td><button type="button" class="habit-dot${done ? " done" : ""}" data-habit="${key}" aria-label="${escapeHTML(habit)} day ${dIdx + 1}" aria-pressed="${done}">${done ? "✓" : ""}</button></td>`;
      }).join("");
      return `<tr><td class="habit-name">${escapeHTML(habit)}</td>${cells}</tr>`;
    }).join("");

    $("habitTrackerBody").querySelectorAll("[data-habit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.habit;
        if (w.habits[k]) delete w.habits[k];
        else w.habits[k] = true;
        const done = Boolean(w.habits[k]);
        btn.classList.toggle("done", done);
        btn.textContent = done ? "✓" : "";
        btn.setAttribute("aria-pressed", String(done));
        saveState(true);
      });
    });

    // 8 reflection prompts
    $("weeklyPromptsContainer").innerHTML = WEEKLY_PROMPTS.map(
      (p) => `
      <div>
        <label for="wp_${p.key}" class="sky-label">${escapeHTML(p.label)}</label>
        <textarea id="wp_${p.key}" rows="2" placeholder="Write softly...">${escapeHTML(w.prompts[p.key] || "")}</textarea>
      </div>`
    ).join("");
    WEEKLY_PROMPTS.forEach((p) => {
      $(`wp_${p.key}`).addEventListener("input", (e) => {
        w.prompts[p.key] = e.target.value;
        saveState(true);
      });
    });

    // 7 alignment sliders (1-5)
    $("weeklySlidersContainer").innerHTML = ALIGNMENT_DIMS.map((d) => {
      const val = Number(w.sliders[d.key]) || 3;
      return `
        <div class="slider-row">
          <div class="slider-meta">
            <label for="sl_${d.key}">${escapeHTML(d.label)}</label>
            <span class="slider-val" id="slv_${d.key}">${val} / 5</span>
          </div>
          <input id="sl_${d.key}" class="sky-range" type="range" min="1" max="5" step="1" value="${val}" />
        </div>`;
    }).join("");
    ALIGNMENT_DIMS.forEach((d) => {
      $(`sl_${d.key}`).addEventListener("input", (e) => {
        const v = Number(e.target.value);
        w.sliders[d.key] = v;
        $(`slv_${d.key}`).textContent = `${v} / 5`;
        saveState(true);
      });
    });

    // Next week intentions
    const ni = w.intentions;
    $("nwPriority1").value = ni.p1 || "";
    $("nwPriority2").value = ni.p2 || "";
    $("nwPriority3").value = ni.p3 || "";
    $("nwHabit").value = ni.habit || "";
    $("nwExperience").value = ni.experience || "";
    $("nwLetGo").value = ni.letGo || "";

    renderWeeklyArchive();
  }

  function renderWeeklyArchive() {
    $("weeklySnapCount").textContent = `${state.weeklySnapshots.length} saved`;
    const list = $("weeklyArchiveList");
    if (state.weeklySnapshots.length === 0) {
      list.innerHTML = `<li class="empty-state">Save a weekly snapshot anytime to look back with pride.</li>`;
      return;
    }
    list.innerHTML = state.weeklySnapshots
      .map(
        (s) => `
        <li class="entry-item">
          <div class="entry-body">
            <div class="entry-meta" style="margin-bottom:4px">
              <span class="entry-tag">${escapeHTML(formatDisplayDate(s.weekStart))} – ${escapeHTML(formatDisplayDate(s.weekEnd))}</span>
              <span>${s.habitsChecked} check-ins</span>
              <span>Avg ${s.avgAlignment}/5</span>
            </div>
            <p class="entry-title">${escapeHTML(s.highlight || "Weekly check-in saved")}</p>
          </div>
          <button type="button" class="entry-delete" data-del-ws="${escapeHTML(s.id)}" aria-label="Delete snapshot">✕</button>
        </li>`
      )
      .join("");
    list.querySelectorAll("[data-del-ws]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.weeklySnapshots = state.weeklySnapshots.filter((x) => x.id !== btn.dataset.delWs);
        renderWeeklyArchive();
        saveState(true);
      });
    });
  }

  function monthlyKey() {
    return `${resetYear}-${String(resetMonth + 1).padStart(2, "0")}`;
  }

  function renderMonthlyReset() {
    const mk = monthlyKey();
    $("resetMonthTitle").textContent = `${MONTHS[resetMonth]} ${resetYear}`;
    const data = state.monthlyResets[mk] || {};
    $("monthlySectionsContainer").innerHTML = MONTHLY_SECTIONS.map(
      (s) => `
      <div class="twilight-card">
        <label for="mr_${s.key}" class="twilight-label">${escapeHTML(s.label)}</label>
        <textarea id="mr_${s.key}" rows="3" placeholder="Reflect softly...">${escapeHTML(data[s.key] || "")}</textarea>
      </div>`
    ).join("");
    MONTHLY_SECTIONS.forEach((s) => {
      $(`mr_${s.key}`).addEventListener("input", (e) => {
        if (!state.monthlyResets[mk]) state.monthlyResets[mk] = {};
        state.monthlyResets[mk][s.key] = e.target.value;
        saveState(true);
      });
    });
  }

  /* ---------- 4. Health — Pink Catalog (Scoped) ---------- */
  function renderCalendar() {
    $("calMonthLabel").textContent = `${MONTHS[calMonth]} ${calYear}`;
    const grid = $("calendarDays");
    grid.innerHTML = "";

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
    let count = 0;

    for (let i = 0; i < firstDay; i++) {
      const sp = document.createElement("div");
      sp.className = "day-spacer";
      grid.appendChild(sp);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${prefix}-${String(d).padStart(2, "0")}`;
      const isBlocked = Boolean(state.healthHearts[iso]);
      const noteObj = state.healthNotes[iso];
      const hasNote = Boolean(noteObj && (noteObj.note || noteObj.mood));
      if (isBlocked) count++;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      if (isBlocked) btn.classList.add("blocked");
      if (iso === todayISO) btn.classList.add("today");
      if (iso === selectedDayISO) btn.classList.add("selected");
      if (hasNote) btn.classList.add("has-note");
      btn.setAttribute("aria-label", `${d} ${MONTHS[calMonth]} ${calYear}${isBlocked ? ", heart blocker" : ""}`);
      btn.setAttribute("aria-pressed", String(isBlocked));
      btn.innerHTML = isBlocked ? `<span class="day-heart">♥</span><span>${d}</span>` : `<span>${d}</span>`;

      btn.addEventListener("click", () => {
        selectedDayISO = iso;
        if (state.healthHearts[iso]) delete state.healthHearts[iso];
        else state.healthHearts[iso] = true;
        renderCalendar();
        saveState();
        $("pinkNotePanel").classList.remove("hidden");
        $("pinkDayNote").focus({ preventScroll: true });
      });
      grid.appendChild(btn);
    }

    $("pinkMonthCount").textContent = `${count} ♥`;
    if (selectedDayISO) {
      $("pinkNotePanel").classList.remove("hidden");
      renderPinkNotePanel();
    }
  }

  function renderPinkNotePanel() {
    if (!selectedDayISO) return;
    $("selectedDateTitle").textContent = formatDisplayDate(selectedDayISO);
    const isBlocked = Boolean(state.healthHearts[selectedDayISO]);
    const tBtn = $("selectedDateToggleBtn");
    tBtn.textContent = isBlocked ? "♥ Blocked" : "Mark ♥";
    tBtn.classList.toggle("active", isBlocked);

    const entry = state.healthNotes[selectedDayISO] || { mood: "", note: "" };
    $("pinkDayNote").value = entry.note || "";
    document.querySelectorAll(".pink-chip").forEach((c) => c.classList.toggle("active", c.dataset.mood === entry.mood));
  }

  /* ---------- 5. Money — Velvet Forest Green ---------- */
  function renderMoney() {
    const prefix = currentMonthPrefix();
    $("moneyMonthLabel").textContent = `${SHORT_MONTHS[today.getMonth()]} ${today.getFullYear()}`;
    $("moneyFilterToggle").textContent = showAllMoneyMonths ? "This month only" : "All months";

    const monthItems = state.moneyEntries.filter((e) => (e.date || "").startsWith(prefix));
    const total = monthItems.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    $("moneyTotalDisplay").textContent = formatINR(total);

    const byCat = {};
    monthItems.forEach((e) => {
      const cat = e.category || "Essentials";
      byCat[cat] = (byCat[cat] || 0) + (Number(e.amount) || 0);
    });
    const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 4);
    $("moneyBreakdown").innerHTML = sorted.length
      ? sorted
          .map(([cat, val]) => {
            const pct = total > 0 ? Math.max(6, Math.round((val / total) * 100)) : 0;
            return `<div class="bar-row"><span class="bar-label">${escapeHTML(cat)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div><span class="bar-value">${escapeHTML(formatINR(val))}</span></div>`;
          })
          .join("")
      : `<span class="muted-note">No spends logged for ${SHORT_MONTHS[today.getMonth()]} yet.</span>`;

    const visible = (showAllMoneyMonths ? state.moneyEntries : monthItems)
      .slice()
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    const list = $("moneyList");
    if (!visible.length) {
      list.innerHTML = `<li class="empty-state">Log expenses with your reason above to keep mindful clarity.</li>`;
      return;
    }
    list.innerHTML = visible
      .map(
        (e) => `
        <li class="entry-item">
          <div class="entry-body">
            <p class="entry-title">${escapeHTML(e.note)}</p>
            <div class="entry-meta">
              <span class="entry-tag">${escapeHTML(e.category || "Essentials")}</span>
              <span>${escapeHTML(formatDisplayDate(e.date))}</span>
            </div>
          </div>
          <span class="entry-amount">${escapeHTML(formatINR(e.amount))}</span>
          <button type="button" class="entry-delete" data-del-money="${escapeHTML(e.id)}" aria-label="Delete expense">✕</button>
        </li>`
      )
      .join("");
    list.querySelectorAll("[data-del-money]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.moneyEntries = state.moneyEntries.filter((x) => x.id !== btn.dataset.delMoney);
        renderMoney();
        saveState();
      });
    });
  }

  /* ---------- 6. Vault & Seasons ---------- */
  function renderSeasonsEditor() {
    $("seasonsEditorList").innerHTML = state.seasons
      .map(
        (s, i) => `
        <article class="card">
          <div class="season-editor-head">
            <span class="season-badge">${escapeHTML(s.title)}</span>
            <span class="season-pct" id="spct_${i}">${Number(s.progress) || 0}%</span>
          </div>
          <div class="stack-gap">
            <div>
              <label for="stheme_${i}" class="field-label">Season Theme</label>
              <input id="stheme_${i}" type="text" value="${escapeHTML(s.theme || "")}" placeholder="Theme of this quarter..." />
            </div>
            <div>
              <label for="sprio_${i}" class="field-label">Key Priorities</label>
              <textarea id="sprio_${i}" rows="2" placeholder="What matters most in ${escapeHTML(s.id)}?">${escapeHTML(s.priorities || "")}</textarea>
            </div>
            <div>
              <label for="sprog_${i}" class="field-label">Progress</label>
              <input id="sprog_${i}" class="sky-range" type="range" min="0" max="100" step="5" value="${Number(s.progress) || 0}" />
            </div>
          </div>
        </article>`
      )
      .join("");

    state.seasons.forEach((s, i) => {
      $(`stheme_${i}`).addEventListener("input", (e) => {
        s.theme = e.target.value;
        saveState();
      });
      $(`sprio_${i}`).addEventListener("input", (e) => {
        s.priorities = e.target.value;
        saveState(true);
      });
      $(`sprog_${i}`).addEventListener("input", (e) => {
        s.progress = Number(e.target.value);
        $(`spct_${i}`).textContent = `${s.progress}%`;
        saveState();
      });
    });
  }

  async function renderVisionGallery() {
    const grid = $("visionGallery");
    if (!window.BecomingDB) {
      grid.innerHTML = "";
      return;
    }
    try {
      const items = await window.BecomingDB.getAllImages();
      if (!items.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Upload photos above to pin them to your private offline Vision Board.</div>`;
        return;
      }
      grid.innerHTML = items
        .map(
          (item) => `
          <div class="vision-tile">
            <img src="${item.dataUrl}" alt="${escapeHTML(item.caption || "Vision board photo")}" loading="lazy" />
            <button type="button" class="vision-del" data-del-img="${escapeHTML(item.id)}" aria-label="Remove image">✕</button>
            ${item.caption ? `<div class="vision-cap">${escapeHTML(item.caption)}</div>` : ""}
          </div>`
        )
        .join("");
      grid.querySelectorAll("[data-del-img]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.BecomingDB.deleteImage(btn.dataset.delImg);
          renderVisionGallery();
          showToast("Image removed");
        });
      });
    } catch {
      grid.innerHTML = "";
    }
  }

  function renderAffirmations() {
    const list = $("affirmList");
    list.innerHTML = state.affirmations
      .map(
        (a) => `
        <li class="affirm-item">
          <span>“${escapeHTML(a.text)}”</span>
          <button type="button" class="entry-delete" data-del-aff="${escapeHTML(a.id)}" aria-label="Delete affirmation">✕</button>
        </li>`
      )
      .join("");
    list.querySelectorAll("[data-del-aff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.affirmations = state.affirmations.filter((x) => x.id !== btn.dataset.delAff);
        renderAffirmations();
        saveState(true);
      });
    });
  }

  function renderAlterEgo() {
    const ae = state.alterEgo;
    $("aeName").value = ae.name || "";
    $("aeEssence").value = ae.essence || "";
    $("aeStandards").value = ae.standards || "";
    $("aeAesthetic").value = ae.aesthetic || "";
    $("aeMantra").value = ae.mantra || "";
  }

  /* ---------- Backup Export / Import (Includes IndexedDB Vision Images) ---------- */
  async function exportBackup() {
    let visionImages = [];
    try {
      if (window.BecomingDB) visionImages = await window.BecomingDB.getAllImages();
    } catch { /* optional */ }
    const payload = { version: 3, exportedAt: new Date().toISOString(), state, visionImages };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `becoming-2027-backup-${todayISO}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup (.json) ready for Drive");
  }

  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const nextState = parsed && parsed.state ? parsed.state : parsed;
        if (!nextState || typeof nextState !== "object") throw new Error("Invalid backup");
        state = mergeDefaults(nextState);
        if (Array.isArray(parsed.visionImages) && window.BecomingDB) {
          for (const img of parsed.visionImages) {
            if (img && img.id && img.dataUrl) await window.BecomingDB.putImage(img);
          }
        }
        saveState();
        applyReducedMotion();
        hydrateUI();
        $("backupModal").close();
        showToast("Backup restored ✦");
      } catch {
        showToast("Could not read backup file");
      }
    };
    reader.readAsText(file);
  }

  function applyReducedMotion() {
    if (starflow) starflow.setReducedMotion(state.reducedMotion);
    $("reducedMotionToggle").checked = Boolean(state.reducedMotion);
    if (state.reducedMotion) {
      $("signHero").style.opacity = "1";
      $("signHero").style.transform = "none";
    }
  }

  /* ---------- PWA Install, SW & Connectivity ---------- */
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }

  function updateInstallUI() {
    const canOffer = !isStandalone() && (Boolean(deferredInstallPrompt) || isIOS());
    const dismissed = localStorage.getItem(INSTALL_DISMISS_KEY) === "1";
    $("installHeaderBtn").classList.toggle("hidden", !canOffer);
    $("installBanner").classList.toggle("hidden", !canOffer || dismissed);
  }

  async function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (outcome === "accepted") showToast("Becoming installed ✦");
      updateInstallUI();
    } else {
      $("installGuideModal").showModal();
    }
  }

  function updateOnlineBadge() {
    $("connectionBadge").classList.toggle("offline", !navigator.onLine);
    $("connectionText").textContent = navigator.onLine ? "Ready" : "Offline";
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          $("updateToast").classList.remove("hidden");
        }
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              waitingWorker = nw;
              $("updateToast").classList.remove("hidden");
            }
          });
        });
      })
      .catch(() => {});

    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!reloading) { reloading = true; window.location.reload(); }
    });
  }

  /* ---------- Event Binding ---------- */
  function bindEvents() {
    $("heroShuffleBtn").addEventListener("click", nextSign);
    $("nextSignBtn").addEventListener("click", nextSign);
    $("favSignBtn").addEventListener("click", () => {
      const idx = state.signIdx;
      if (state.favoriteSigns.includes(idx)) {
        state.favoriteSigns = state.favoriteSigns.filter((x) => x !== idx);
        showToast("Removed from kept signs");
      } else {
        state.favoriteSigns = [idx, ...state.favoriteSigns];
        showToast("Saved to kept signs ♥");
      }
      renderSign(false);
      saveState(true);
    });

    $("intentionInput").addEventListener("input", (e) => { state.intention = e.target.value; saveState(true); });
    $("winsBox").addEventListener("input", (e) => { state.winsFreeform = e.target.value; saveState(true); });

    $("winForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = $("winEntryInput").value.trim();
      if (!text) return;
      state.winEntries.unshift({
        id: makeId(),
        date: $("winDateInput").value || todayISO,
        tag: $("winTagSelect").value,
        text
      });
      $("winEntryInput").value = "";
      renderWins();
      saveState();
      showToast("Win stamped into pocket book");
    });

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => setReviewCadence(btn.dataset.cadence));
    });

    $("weekStartInput").addEventListener("change", (e) => { state.weeklyDraft.weekStart = e.target.value; saveState(true); });
    $("weekEndInput").addEventListener("change", (e) => { state.weeklyDraft.weekEnd = e.target.value; saveState(true); });
    [["nwPriority1", "p1"], ["nwPriority2", "p2"], ["nwPriority3", "p3"], ["nwHabit", "habit"], ["nwExperience", "experience"], ["nwLetGo", "letGo"]].forEach(([id, key]) => {
      $(id).addEventListener("input", (e) => { state.weeklyDraft.intentions[key] = e.target.value; saveState(true); });
    });

    $("saveWeeklySnapshotBtn").addEventListener("click", () => {
      const w = state.weeklyDraft;
      const checked = Object.keys(w.habits).filter((k) => w.habits[k]).length;
      const vals = Object.values(w.sliders).map(Number);
      const avg = (vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length)).toFixed(1);
      const highlight = (w.prompts.wentWell || w.prompts.proud || w.intentions.p1 || "Weekly check-in saved").trim();
      state.weeklySnapshots.unshift({ id: makeId(), weekStart: w.weekStart, weekEnd: w.weekEnd, habitsChecked: checked, avgAlignment: avg, highlight });
      renderWeeklyArchive();
      saveState(true);
      showToast("Weekly snapshot saved");
    });

    $("resetMonthPrev").addEventListener("click", () => {
      resetMonth--;
      if (resetMonth < 0) { resetMonth = 11; resetYear--; }
      renderMonthlyReset();
    });
    $("resetMonthNext").addEventListener("click", () => {
      resetMonth++;
      if (resetMonth > 11) { resetMonth = 0; resetYear++; }
      renderMonthlyReset();
    });
    $("saveMonthlySnapshotBtn").addEventListener("click", () => {
      saveState(true);
      showToast(`${MONTHS[resetMonth]} reset saved ✦`);
    });

    $("prevMonthBtn").addEventListener("click", () => {
      calMonth--;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      renderCalendar();
    });
    $("nextMonthBtn").addEventListener("click", () => {
      calMonth++;
      if (calMonth > 11) { calMonth = 0; calYear++; }
      renderCalendar();
    });
    $("selectedDateToggleBtn").addEventListener("click", () => {
      if (!selectedDayISO) return;
      if (state.healthHearts[selectedDayISO]) delete state.healthHearts[selectedDayISO];
      else state.healthHearts[selectedDayISO] = true;
      renderCalendar();
      saveState();
    });
    $("pinkMoodRow").querySelectorAll(".pink-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (!selectedDayISO) return;
        const cur = state.healthNotes[selectedDayISO] || { mood: "", note: "" };
        cur.mood = cur.mood === chip.dataset.mood ? "" : chip.dataset.mood;
        if (!cur.mood && !cur.note) delete state.healthNotes[selectedDayISO];
        else state.healthNotes[selectedDayISO] = cur;
        renderCalendar();
        saveState(true);
      });
    });
    $("pinkDayNote").addEventListener("input", (e) => {
      if (!selectedDayISO) return;
      const cur = state.healthNotes[selectedDayISO] || { mood: "", note: "" };
      cur.note = e.target.value;
      if (!cur.mood && !cur.note.trim()) delete state.healthNotes[selectedDayISO];
      else state.healthNotes[selectedDayISO] = cur;
      saveState(true);
      const selBtn = document.querySelector(".day.selected");
      if (selBtn) selBtn.classList.toggle("has-note", Boolean(cur.mood || cur.note.trim()));
    });

    $("moneyCatRow").querySelectorAll(".forest-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        activeMoneyCat = chip.dataset.cat;
        $("moneyCatRow").querySelectorAll(".forest-chip").forEach((c) => c.classList.toggle("active", c === chip));
      });
    });
    $("moneyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = Number($("moneyAmount").value);
      const note = $("moneyInput").value.trim();
      if (!amount || amount <= 0) { showToast("Enter a valid amount in ₹"); return; }
      if (!note) { showToast("Please add why you spent this"); $("moneyInput").focus(); return; }
      state.moneyEntries.unshift({ id: makeId(), amount, date: $("moneyDate").value || todayISO, note, category: activeMoneyCat });
      $("moneyAmount").value = "";
      $("moneyInput").value = "";
      renderMoney();
      saveState();
      showToast(`${formatINR(amount)} logged`);
    });
    $("moneyFilterToggle").addEventListener("click", () => { showAllMoneyMonths = !showAllMoneyMonths; renderMoney(); });

    $("visionFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await window.BecomingDB.putImage({
            id: makeId(),
            caption: $("visionCaptionInput").value.trim(),
            dataUrl: String(reader.result),
            createdAt: Date.now()
          });
          $("visionCaptionInput").value = "";
          renderVisionGallery();
          showToast("Pinned to Vision Board ✦");
        } catch {
          showToast("Could not save image");
        }
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    });

    $("affirmForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = $("affirmInput").value.trim();
      if (!text) return;
      state.affirmations.unshift({ id: makeId(), text });
      $("affirmInput").value = "";
      renderAffirmations();
      saveState(true);
      showToast("Affirmation added");
    });

    [["aeName", "name"], ["aeEssence", "essence"], ["aeStandards", "standards"], ["aeAesthetic", "aesthetic"], ["aeMantra", "mantra"]].forEach(([id, key]) => {
      $(id).addEventListener("input", (e) => { state.alterEgo[key] = e.target.value; saveState(true); });
    });

    // Settings, Reduced Motion, Backup, Install
    $("reducedMotionToggle").addEventListener("change", (e) => {
      state.reducedMotion = e.target.checked;
      applyReducedMotion();
      saveState(true);
      showToast(state.reducedMotion ? "Reduced motion on" : "Starflow active ✦");
    });

    $("installHeaderBtn").addEventListener("click", triggerInstall);
    $("installBannerBtn").addEventListener("click", triggerInstall);
    $("installDismissBtn").addEventListener("click", () => { localStorage.setItem(INSTALL_DISMISS_KEY, "1"); updateInstallUI(); });
    $("backupOpenBtn").addEventListener("click", () => {
      const kb = (new Blob([JSON.stringify(state)]).size / 1024).toFixed(1);
      $("storageMeta").textContent = `~${kb} KB + Vision DB offline`;
      $("backupModal").showModal();
    });
    $("backupCloseBtn").addEventListener("click", () => $("backupModal").close());
    $("exportDataBtn").addEventListener("click", exportBackup);
    $("importFileInput").addEventListener("change", (e) => { importBackup(e.target.files[0]); e.target.value = ""; });
    $("modalInstallBtn").addEventListener("click", () => { $("backupModal").close(); triggerInstall(); });
    $("clearDataBtn").addEventListener("click", async () => {
      if (confirm("Reset all Becoming data saved on this device? Export a backup first if needed.")) {
        state = defaultState();
        localStorage.removeItem(STORAGE_KEY);
        try { if (window.BecomingDB) await window.BecomingDB.clearImages(); } catch {}
        applyReducedMotion();
        hydrateUI();
        $("backupModal").close();
        showToast("Sanctuary reset");
      }
    });

    $("installGuideCloseBtn").addEventListener("click", () => $("installGuideModal").close());
    $("installGuideDoneBtn").addEventListener("click", () => $("installGuideModal").close());
    [$("backupModal"), $("installGuideModal")].forEach((d) => {
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    });

    $("updateApplyBtn").addEventListener("click", () => {
      if (waitingWorker) waitingWorker.postMessage({ type: "SKIP_WAITING" });
    });

    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstallPrompt = e; updateInstallUI(); });
    window.addEventListener("appinstalled", () => { deferredInstallPrompt = null; updateInstallUI(); showToast("Becoming installed ✦"); });
    window.addEventListener("online", updateOnlineBadge);
    window.addEventListener("offline", updateOnlineBadge);
  }

  function hydrateUI() {
    $("todayDateLabel").textContent = today.toLocaleDateString("en-IN", { weekday: "long", month: "short", day: "numeric" });
    $("intentionInput").value = state.intention || "";
    $("winsBox").value = state.winsFreeform || "";
    $("winDateInput").value = todayISO;
    $("moneyDate").value = todayISO;

    renderSign(false);
    renderWins();
    renderWeeklyCheckIn();
    renderMonthlyReset();
    setReviewCadence(state.reviewCadence);
    renderCalendar();
    renderMoney();
    renderSeasonsEditor();
    renderVisionGallery();
    renderAffirmations();
    renderAlterEgo();
    updateOverviewStats();
    updateOnlineBadge();
    updateInstallUI();
  }

  starflow = window.Starflow ? window.Starflow.init("starflowCanvas") : null;
  setupNavigation();
  bindEvents();
  applyReducedMotion();
  hydrateUI();
  registerSW();
})();
