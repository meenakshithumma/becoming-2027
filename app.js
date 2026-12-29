(() => {
  "use strict";

  const STORAGE_KEY = "becoming_2027_v2";
  const LEGACY_KEY = "becoming_2027_v1";
  const INSTALL_DISMISS_KEY = "becoming_install_dismissed_v1";

  const SIGNS = [
    "You allow abundance and money naturally, and your timing is working in your favor.",
    "You don't need everyone's approval to live a life that feels true.",
    "You are your own safe place, and you have permission to rest without guilt.",
    "Everything you are releasing is making quiet room for what is actually meant for you.",
    "Your softness is not fragility; it is the steadiness that carries you forward.",
    "You are allowed to outgrow versions of yourself that were built just to survive.",
    "Money circulates freely through your life when you spend with clarity and warmth.",
    "The doors meant for you will not require you to shrink to walk through them.",
    "Slow, consistent devotion beats frantic urgency every single time.",
    "Your body is speaking with kindness; listening early is a form of self-respect.",
    "What feels delayed is often being arranged with better grace than you imagined.",
    "You already possess the calm, discernment, and courage you keep searching for."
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
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} ${SHORT_MONTHS[(m || 1) - 1]} ${y}`;
  }

  function formatINR(num) {
    const n = Number(num) || 0;
    return `₹${CURRENCY.format(n)}`;
  }

  function makeId() {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function defaultState() {
    return {
      signIdx: 0,
      favoriteSigns: [],
      intention: "",
      winsFreeform: "",
      winEntries: [],
      reviewCadence: "weekly",
      reviewDraft: {
        weekly: { notes: "", priorities: "", alignment: 0, energy: 0 },
        monthly: { notes: "", priorities: "", alignment: 0, energy: 0 }
      },
      reviewSnapshots: [],
      healthHearts: {}, // { "YYYY-MM-DD": true }
      healthNotes: {},  // { "YYYY-MM-DD": { mood: "", note: "" } }
      moneyEntries: []  // { id, date, amount, note, category }
    };
  }

  function migrateIfNeeded() {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      try {
        const parsed = JSON.parse(rawV2);
        return mergeDefaults(parsed);
      } catch {
        return defaultState();
      }
    }

    const base = defaultState();
    const rawLegacy = localStorage.getItem(LEGACY_KEY);
    if (rawLegacy) {
      try {
        const old = JSON.parse(rawLegacy);
        if (typeof old.wins === "string") base.winsFreeform = old.wins;
        if (typeof old.reviews === "string") base.reviewDraft.weekly.notes = old.reviews;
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
          const y = today.getFullYear();
          const m = String(today.getMonth() + 1).padStart(2, "0");
          old.hearts.forEach((d) => {
            const num = Number(d);
            if (num >= 1 && num <= 31) {
              base.healthHearts[`${y}-${m}-${String(num).padStart(2, "0")}`] = true;
            }
          });
        }
      } catch {
        // Ignore malformed legacy payload
      }
    }
    return base;
  }

  function mergeDefaults(parsed) {
    const d = defaultState();
    return {
      ...d,
      ...parsed,
      reviewDraft: {
        weekly: { ...d.reviewDraft.weekly, ...(parsed.reviewDraft?.weekly || {}) },
        monthly: { ...d.reviewDraft.monthly, ...(parsed.reviewDraft?.monthly || {}) }
      },
      favoriteSigns: Array.isArray(parsed.favoriteSigns) ? parsed.favoriteSigns : [],
      winEntries: Array.isArray(parsed.winEntries) ? parsed.winEntries : [],
      reviewSnapshots: Array.isArray(parsed.reviewSnapshots) ? parsed.reviewSnapshots : [],
      moneyEntries: Array.isArray(parsed.moneyEntries) ? parsed.moneyEntries : [],
      healthHearts: parsed.healthHearts && typeof parsed.healthHearts === "object" ? parsed.healthHearts : {},
      healthNotes: parsed.healthNotes && typeof parsed.healthNotes === "object" ? parsed.healthNotes : {}
    };
  }

  let state = migrateIfNeeded();
  let calYear = today.getFullYear();
  let calMonth = today.getMonth();
  let selectedDayISO = todayISO;
  let activeWinTag = "Abundance";
  let activeMoneyCat = "Food";
  let showAllMoneyMonths = false;
  let deferredInstallPrompt = null;
  let waitingWorker = null;
  let saveTimer = null;
  let toastTimer = null;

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
        }, 420);
      }
      if (!quiet) updateOverviewStats();
    } catch {
      showToast("Storage full — please export a backup");
    }
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2300);
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------- Navigation & Hero ---------- */
  function setActiveTab(tab, scrollIntoApp = false) {
    const valid = ["home", "wins", "reviews", "health", "money"];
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

    if (history.replaceState) {
      history.replaceState(null, "", `#${tab}`);
    }

    if (scrollIntoApp) {
      $("appShell").scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      const shellTop = $("appShell").offsetTop;
      if (window.scrollY > shellTop + 12) {
        window.scrollTo({ top: shellTop, behavior: "smooth" });
      }
    }
  }

  function setupNavigation() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveTab(btn.dataset.tab, window.scrollY < $("signHero").offsetHeight * 0.4);
      });
    });

    document.querySelectorAll("[data-jump]").forEach((tile) => {
      tile.addEventListener("click", () => setActiveTab(tile.dataset.jump, false));
    });

    $("enterAppBtn").addEventListener("click", () => {
      $("appShell").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    $("backToSignBtn").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const hash = location.hash.replace("#", "").toLowerCase();
    if (["wins", "reviews", "health", "money"].includes(hash)) {
      setActiveTab(hash, false);
      requestAnimationFrame(() => $("appShell").scrollIntoView({ behavior: "auto", block: "start" }));
    } else if (window.matchMedia("(display-mode: standalone)").matches) {
      setActiveTab("home", false);
    }

    window.addEventListener("scroll", () => {
      const hero = $("signHero");
      const y = window.scrollY;
      const h = hero.offsetHeight || 700;
      if (y <= h * 1.1) {
        const progress = Math.min(1, y / (h * 0.72));
        hero.style.opacity = String(Math.max(0, 1 - progress * 1.05));
        hero.style.transform = `translateY(${-y * 0.18}px) scale(${Math.max(0.95, 1 - progress * 0.05)})`;
      }
    }, { passive: true });
  }

  /* ---------- Universe Signs ---------- */
  function renderSign(animate = false) {
    const idx = ((state.signIdx % SIGNS.length) + SIGNS.length) % SIGNS.length;
    state.signIdx = idx;
    const text = SIGNS[idx];
    const isFav = state.favoriteSigns.includes(idx);

    const apply = () => {
      $("dailySign").textContent = text;
      $("homeSignText").textContent = text;
      $("signCounter").textContent = `${idx + 1} / ${SIGNS.length}`;
      $("favSignHeart").textContent = isFav ? "♥" : "♡";
      $("favSignBtn").classList.toggle("saved", isFav);
      $("favSignBtn").setAttribute("aria-pressed", String(isFav));
    };

    if (animate) {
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
    state.signIdx = (state.signIdx + 1) % SIGNS.length;
    renderSign(true);
    saveState(true);
  }

  function toggleFavoriteSign() {
    const idx = state.signIdx;
    if (state.favoriteSigns.includes(idx)) {
      state.favoriteSigns = state.favoriteSigns.filter((x) => x !== idx);
      showToast("Removed from kept signs");
    } else {
      state.favoriteSigns = [idx, ...state.favoriteSigns];
      showToast("Saved to your kept signs ♥");
    }
    renderSign(false);
    saveState(true);
  }

  function renderFavoriteSigns() {
    const card = $("favoritesCard");
    const list = $("favSignsList");
    const favs = state.favoriteSigns.filter((i) => SIGNS[i]);
    card.classList.toggle("hidden", favs.length === 0);
    $("favCountLabel").textContent = `${favs.length} saved`;
    list.innerHTML = favs
      .map(
        (idx) => `
        <li class="fav-item">
          <span>“${escapeHTML(SIGNS[idx])}”</span>
          <button type="button" class="entry-delete" data-unfav="${idx}" aria-label="Remove saved sign">✕</button>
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

  /* ---------- Overview Stats ---------- */
  function currentMonthPrefix() {
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  }

  function updateOverviewStats() {
    const prefix = currentMonthPrefix();
    const winsCount = state.winEntries.length;
    const heartCount = Object.keys(state.healthHearts).filter(
      (k) => state.healthHearts[k] && k.startsWith(prefix)
    ).length;
    const monthSpend = state.moneyEntries
      .filter((e) => (e.date || "").startsWith(prefix))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    $("statWinsCount").textContent = String(winsCount);
    $("statHeartCount").textContent = String(heartCount);
    $("statHeartMonth").textContent = SHORT_MONTHS[today.getMonth()];
    $("statMoneyTotal").textContent = formatINR(monthSpend);
  }

  /* ---------- Wins Tab ---------- */
  function renderWins() {
    const list = $("winsList");
    $("winsTotalLabel").textContent = `${state.winEntries.length} ${state.winEntries.length === 1 ? "entry" : "entries"}`;

    if (state.winEntries.length === 0) {
      list.innerHTML = `<li class="empty-state">No logged wins yet — even a tiny breath of relief counts.</li>`;
      return;
    }

    list.innerHTML = state.winEntries
      .map(
        (w) => `
        <li class="entry-item">
          <div class="entry-body">
            <p class="entry-title">${escapeHTML(w.text)}</p>
            <div class="entry-meta">
              <span class="entry-tag">${escapeHTML(w.tag || "Win")}</span>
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
        showToast("Win removed");
      });
    });
  }

  /* ---------- Reviews Tab ---------- */
  function renderRatingDots(containerId, value, onSelect) {
    const wrap = $(containerId);
    wrap.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rating-dot" + (value >= i ? " active" : "");
      btn.textContent = String(i);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(value === i));
      btn.addEventListener("click", () => onSelect(i));
      wrap.appendChild(btn);
    }
  }

  function renderReviews() {
    const c = state.reviewCadence;
    const draft = state.reviewDraft[c];

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.cadence === c;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    $("reviewPromptLabel").textContent = c === "weekly" ? "WEEKLY REFLECTION" : "MONTHLY REFLECTION";
    $("reviewBox").value = draft.notes || "";
    $("reviewPriorities").value = draft.priorities || "";

    renderRatingDots("alignmentRating", draft.alignment || 0, (val) => {
      draft.alignment = val;
      renderReviews();
      saveState(true);
    });
    renderRatingDots("energyRating", draft.energy || 0, (val) => {
      draft.energy = val;
      renderReviews();
      saveState(true);
    });

    const list = $("reviewArchiveList");
    $("reviewCountLabel").textContent = `${state.reviewSnapshots.length} saved`;
    if (state.reviewSnapshots.length === 0) {
      list.innerHTML = `<li class="empty-state">Save a snapshot whenever you complete a weekly or monthly check-in.</li>`;
      return;
    }

    list.innerHTML = state.reviewSnapshots
      .map(
        (s) => `
        <li class="entry-item">
          <div class="entry-body">
            <div class="entry-meta" style="margin-bottom:6px">
              <span class="entry-tag">${escapeHTML(s.cadence)}</span>
              <span>${escapeHTML(formatDisplayDate(s.date))}</span>
              ${s.alignment ? `<span>Alignment ${s.alignment}/5</span>` : ""}
              ${s.energy ? `<span>Energy ${s.energy}/5</span>` : ""}
            </div>
            <p class="entry-title">${escapeHTML(s.notes || "Check-in saved")}</p>
            ${s.priorities ? `<p class="field-sub" style="margin-top:6px;white-space:pre-line">${escapeHTML(s.priorities)}</p>` : ""}
          </div>
          <button type="button" class="entry-delete" data-del-snap="${escapeHTML(s.id)}" aria-label="Delete check-in">✕</button>
        </li>`
      )
      .join("");

    list.querySelectorAll("[data-del-snap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.reviewSnapshots = state.reviewSnapshots.filter((x) => x.id !== btn.dataset.delSnap);
        renderReviews();
        saveState(true);
        showToast("Snapshot deleted");
      });
    });
  }

  /* ---------- Health — Pink Catalog Calendar ---------- */
  function renderCalendar() {
    $("calMonthLabel").textContent = `${MONTHS[calMonth]} ${calYear}`;
    const grid = $("calendarDays");
    grid.innerHTML = "";

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;

    let monthHeartCount = 0;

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
      if (isBlocked) monthHeartCount++;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      if (isBlocked) btn.classList.add("blocked");
      if (iso === todayISO) btn.classList.add("today");
      if (iso === selectedDayISO) btn.classList.add("selected");
      if (hasNote) btn.classList.add("has-note");

      btn.setAttribute("aria-label", `${d} ${MONTHS[calMonth]} ${calYear}${isBlocked ? ", heart blocker active" : ""}`);
      btn.setAttribute("aria-pressed", String(isBlocked));
      btn.innerHTML = isBlocked ? `<span class="day-heart">♥</span><span>${d}</span>` : `<span>${d}</span>`;

      btn.addEventListener("click", () => {
        selectedDayISO = iso;
        toggleHeart(iso);
      });
      grid.appendChild(btn);
    }

    $("pinkMonthCount").textContent = `${monthHeartCount} ♥`;
    renderPinkNotePanel();
  }

  function toggleHeart(iso) {
    if (state.healthHearts[iso]) delete state.healthHearts[iso];
    else state.healthHearts[iso] = true;
    renderCalendar();
    saveState();
  }

  function renderPinkNotePanel() {
    $("selectedDateTitle").textContent = formatDisplayDate(selectedDayISO);
    const isBlocked = Boolean(state.healthHearts[selectedDayISO]);
    const tBtn = $("selectedDateToggleBtn");
    tBtn.textContent = isBlocked ? "♥ Blocked" : "Mark ♥";
    tBtn.classList.toggle("active", isBlocked);

    const entry = state.healthNotes[selectedDayISO] || { mood: "", note: "" };
    $("pinkDayNote").value = entry.note || "";
    document.querySelectorAll(".pink-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.mood === entry.mood);
    });
  }

  /* ---------- Money Ledger ---------- */
  function renderMoney() {
    const prefix = currentMonthPrefix();
    $("moneyMonthLabel").textContent = `${SHORT_MONTHS[today.getMonth()]} ${today.getFullYear()}`;
    $("moneyFilterToggle").textContent = showAllMoneyMonths ? "This month only" : "All months";

    const monthItems = state.moneyEntries.filter((e) => (e.date || "").startsWith(prefix));
    const total = monthItems.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    $("moneyTotalDisplay").textContent = formatINR(total);

    // Category breakdown bars
    const totalsByCat = {};
    monthItems.forEach((e) => {
      const cat = e.category || "Essentials";
      totalsByCat[cat] = (totalsByCat[cat] || 0) + (Number(e.amount) || 0);
    });

    const sortedCats = Object.entries(totalsByCat).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const bars = $("moneyBreakdown");
    if (sortedCats.length === 0) {
      bars.innerHTML = `<span class="muted-note">No spends logged for ${SHORT_MONTHS[today.getMonth()]} yet.</span>`;
    } else {
      bars.innerHTML = sortedCats
        .map(([cat, val]) => {
          const pct = total > 0 ? Math.max(6, Math.round((val / total) * 100)) : 0;
          return `
            <div class="bar-row">
              <span class="bar-label">${escapeHTML(cat)}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
              <span class="bar-value">${escapeHTML(formatINR(val))}</span>
            </div>`;
        })
        .join("");
    }

    const visibleItems = (showAllMoneyMonths ? state.moneyEntries : monthItems)
      .slice()
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    const list = $("moneyList");
    if (visibleItems.length === 0) {
      list.innerHTML = `<li class="empty-state">Log mindful spends above to see where your energy and ₹ flow.</li>`;
      return;
    }

    list.innerHTML = visibleItems
      .map(
        (e) => `
        <li class="entry-item">
          <div class="entry-body">
            <p class="entry-title">${escapeHTML(e.note || e.category || "Spend")}</p>
            <div class="entry-meta">
              <span class="entry-tag">${escapeHTML(e.category || "Essentials")}</span>
              <span>${escapeHTML(formatDisplayDate(e.date))}</span>
            </div>
          </div>
          <span class="entry-amount">${escapeHTML(formatINR(e.amount))}</span>
          <button type="button" class="entry-delete" data-del-money="${escapeHTML(e.id)}" aria-label="Delete spend">✕</button>
        </li>`
      )
      .join("");

    list.querySelectorAll("[data-del-money]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.moneyEntries = state.moneyEntries.filter((x) => x.id !== btn.dataset.delMoney);
        renderMoney();
        saveState();
        showToast("Entry removed");
      });
    });
  }

  /* ---------- PWA Install, Service Worker & Connectivity ---------- */
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  function updateInstallUI() {
    const installed = isStandalone();
    const dismissed = localStorage.getItem(INSTALL_DISMISS_KEY) === "1";
    const canOffer = !installed && (Boolean(deferredInstallPrompt) || isIOS());

    $("installHeaderBtn").classList.toggle("hidden", !canOffer);
    $("installBanner").classList.toggle("hidden", !canOffer || dismissed);
  }

  async function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (outcome === "accepted") {
        showToast("Welcome home — Becoming is installed!");
      }
      updateInstallUI();
    } else {
      $("installGuideModal").showModal();
    }
  }

  function updateOnlineBadge() {
    const pill = $("connectionBadge");
    const text = $("connectionText");
    if (navigator.onLine) {
      pill.classList.remove("offline");
      text.textContent = "Ready";
    } else {
      pill.classList.add("offline");
      text.textContent = "Offline";
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      return;
    }

    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          $("updateToast").classList.remove("hidden");
        }
        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              waitingWorker = newWorker;
              $("updateToast").classList.remove("hidden");
            }
          });
        });
      })
      .catch(() => {
        // Silent fail in restricted contexts
      });

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }

  /* ---------- Backup Export / Import ---------- */
  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `becoming-2027-backup-${todayISO}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded");
  }

  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
        state = mergeDefaults(parsed);
        saveState();
        hydrateUI();
        $("backupModal").close();
        showToast("Backup restored");
      } catch {
        showToast("Could not read that backup file");
      }
    };
    reader.readAsText(file);
  }

  /* ---------- Bind Events & Hydrate ---------- */
  function bindEvents() {
    $("heroShuffleBtn").addEventListener("click", nextSign);
    $("nextSignBtn").addEventListener("click", nextSign);
    $("favSignBtn").addEventListener("click", toggleFavoriteSign);

    $("intentionInput").addEventListener("input", (e) => {
      state.intention = e.target.value;
      saveState(true);
    });

    $("winsBox").addEventListener("input", (e) => {
      state.winsFreeform = e.target.value;
      saveState(true);
    });

    $("winTagRow").querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        activeWinTag = chip.dataset.tag;
        $("winTagRow").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
      });
    });

    $("winForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = $("winEntryInput");
      const text = input.value.trim();
      if (!text) return;
      state.winEntries.unshift({ id: makeId(), text, tag: activeWinTag, date: todayISO });
      input.value = "";
      renderWins();
      saveState();
      showToast("Win captured ✦");
    });

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.reviewCadence = btn.dataset.cadence;
        renderReviews();
        saveState(true);
      });
    });

    $("reviewBox").addEventListener("input", (e) => {
      state.reviewDraft[state.reviewCadence].notes = e.target.value;
      saveState(true);
    });

    $("reviewPriorities").addEventListener("input", (e) => {
      state.reviewDraft[state.reviewCadence].priorities = e.target.value;
      saveState(true);
    });

    $("saveReviewSnapshotBtn").addEventListener("click", () => {
      const c = state.reviewCadence;
      const d = state.reviewDraft[c];
      if (!d.notes.trim() && !d.priorities.trim() && !d.alignment && !d.energy) {
        showToast("Add a quick note or rating first");
        return;
      }
      state.reviewSnapshots.unshift({
        id: makeId(),
        cadence: c === "weekly" ? "Weekly" : "Monthly",
        date: todayISO,
        notes: d.notes.trim(),
        priorities: d.priorities.trim(),
        alignment: d.alignment || 0,
        energy: d.energy || 0
      });
      renderReviews();
      saveState(true);
      showToast("Check-in snapshot saved");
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

    $("selectedDateToggleBtn").addEventListener("click", () => toggleHeart(selectedDayISO));

    $("pinkMoodRow").querySelectorAll(".pink-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const cur = state.healthNotes[selectedDayISO] || { mood: "", note: "" };
        cur.mood = cur.mood === chip.dataset.mood ? "" : chip.dataset.mood;
        if (!cur.mood && !cur.note) delete state.healthNotes[selectedDayISO];
        else state.healthNotes[selectedDayISO] = cur;
        renderCalendar();
        saveState(true);
      });
    });

    $("pinkDayNote").addEventListener("input", (e) => {
      const cur = state.healthNotes[selectedDayISO] || { mood: "", note: "" };
      cur.note = e.target.value;
      if (!cur.mood && !cur.note.trim()) delete state.healthNotes[selectedDayISO];
      else state.healthNotes[selectedDayISO] = cur;
      saveState(true);
      const activeBtn = document.querySelector(".day.selected");
      if (activeBtn) activeBtn.classList.toggle("has-note", Boolean(cur.mood || cur.note.trim()));
    });

    $("moneyCatRow").querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        activeMoneyCat = chip.dataset.cat;
        $("moneyCatRow").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
      });
    });

    $("moneyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = Number($("moneyAmount").value);
      if (!amount || amount <= 0) return;
      const date = $("moneyDate").value || todayISO;
      const note = $("moneyInput").value.trim() || activeMoneyCat;
      state.moneyEntries.unshift({ id: makeId(), amount, date, note, category: activeMoneyCat });
      $("moneyAmount").value = "";
      $("moneyInput").value = "";
      renderMoney();
      saveState();
      showToast(`${formatINR(amount)} logged`);
    });

    $("moneyFilterToggle").addEventListener("click", () => {
      showAllMoneyMonths = !showAllMoneyMonths;
      renderMoney();
    });

    // Install triggers & modals
    $("installHeaderBtn").addEventListener("click", triggerInstall);
    $("installBannerBtn").addEventListener("click", triggerInstall);
    $("installDismissBtn").addEventListener("click", () => {
      localStorage.setItem(INSTALL_DISMISS_KEY, "1");
      updateInstallUI();
    });

    $("backupOpenBtn").addEventListener("click", () => {
      const bytes = new Blob([JSON.stringify(state)]).size;
      $("storageMeta").textContent = `~${(bytes / 1024).toFixed(1)} KB saved on device`;
      $("backupModal").showModal();
    });
    $("backupCloseBtn").addEventListener("click", () => $("backupModal").close());
    $("exportDataBtn").addEventListener("click", exportBackup);
    $("importFileInput").addEventListener("change", (e) => {
      importBackup(e.target.files[0]);
      e.target.value = "";
    });
    $("modalInstallBtn").addEventListener("click", () => {
      $("backupModal").close();
      triggerInstall();
    });
    $("clearDataBtn").addEventListener("click", () => {
      if (confirm("Reset all Becoming data saved on this device? Consider exporting a backup first.")) {
        state = defaultState();
        localStorage.removeItem(STORAGE_KEY);
        hydrateUI();
        $("backupModal").close();
        showToast("Sanctuary reset");
      }
    });

    $("installGuideCloseBtn").addEventListener("click", () => $("installGuideModal").close());
    $("installGuideDoneBtn").addEventListener("click", () => $("installGuideModal").close());

    // Close dialogs when clicking backdrop
    [$("backupModal"), $("installGuideModal")].forEach((dlg) => {
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    // SW update apply
    $("updateApplyBtn").addEventListener("click", () => {
      if (waitingWorker) {
        waitingWorker.postMessage({ type: "SKIP_WAITING" });
      }
    });

    // Browser install events
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      updateInstallUI();
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      updateInstallUI();
      showToast("Becoming added to your device ✦");
    });

    window.addEventListener("online", updateOnlineBadge);
    window.addEventListener("offline", updateOnlineBadge);
  }

  function hydrateUI() {
    $("todayDateLabel").textContent = today.toLocaleDateString("en-IN", {
      weekday: "long",
      month: "short",
      day: "numeric"
    });
    $("intentionInput").value = state.intention || "";
    $("winsBox").value = state.winsFreeform || "";
    $("moneyDate").value = todayISO;

    renderSign(false);
    renderWins();
    renderReviews();
    renderCalendar();
    renderMoney();
    updateOverviewStats();
    updateOnlineBadge();
    updateInstallUI();
  }

  setupNavigation();
  bindEvents();
  hydrateUI();
  registerServiceWorker();
})();
