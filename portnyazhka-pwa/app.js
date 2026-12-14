(function () {
  "use strict";

  const STORAGE_KEYS = {
    HISTORY: "portnyazhka_yield_history_v1",
    THEME: "portnyazhka_theme_v1",
    API_KEY: "portnyazhka_gemini_key_v1",
    PROXY_URL: "portnyazhka_proxy_url_v1"
  };

  const WIDTH_PRESETS = ["1,4", "1,5", "1,8", "2,0", "2,2"];
  const GSM_PRESETS = ["160", "180", "240", "320", "400"];
  const THEME_PRESETS = [
    "Геометрия и треугольники",
    "Скандинавский узор",
    "Ботаника и листья",
    "Детский принт со звёздами"
  ];
  const DIMENSION_PRESETS = [
    "Раппорт 10×10 см",
    "Раппорт 15×15 см, ширина 180 см",
    "Крупный мотив 30×30 см"
  ];

  // State
  let yieldHistory = loadJson(STORAGE_KEYS.HISTORY, []);
  let currentYieldResult = null;
  let currentDesignResult = null;
  let currentColorPhotoDataUrl = null;
  let snackbarTimer = null;

  // Helpers
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota issues
    }
  }

  function showSnackbar(msg) {
    const el = document.getElementById("snackbar");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(snackbarTimer);
    snackbarTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  async function copyText(text, successMessage) {
    try {
      await navigator.clipboard.writeText(text);
      showSnackbar(successMessage);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showSnackbar(successMessage);
    }
  }

  // Number Formatting matching FabricYieldCalculator.kt
  function sanitizeDecimalInput(raw) {
    let out = "";
    let hasSep = false;
    for (const ch of raw) {
      if (ch >= "0" && ch <= "9") {
        out += ch;
      } else if ((ch === "," || ch === ".") && !hasSep) {
        if (!out) out += "0";
        out += ",";
        hasSep = true;
      }
    }
    return out;
  }

  function parseDecimal(raw) {
    const norm = raw.trim().replace(",", ".").replace(/\s+/g, "");
    if (!norm) return null;
    const num = Number(norm);
    return Number.isFinite(num) ? num : null;
  }

  function formatRu(num, maxDecimals) {
    return new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals
    }).format(num);
  }

  function formatInputNum(num) {
    return new Intl.NumberFormat("ru-RU", {
      useGrouping: false,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(num);
  }

  function calculateYield(widthMeters, gsm) {
    if (!Number.isFinite(widthMeters) || !Number.isFinite(gsm) || widthMeters <= 0 || gsm <= 0) {
      return null;
    }
    const gramsPerMeter = widthMeters * gsm;
    const kgPerMeter = gramsPerMeter / 1000.0;
    const metersPerKg = 1000.0 / gramsPerMeter;
    return { widthMeters, gsm, gramsPerMeter, kgPerMeter, metersPerKg };
  }

  // Theme
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEYS.THEME, next);
  }

  // Navigation
  function switchTab(tabName) {
    document.querySelectorAll(".tab-panel").forEach((el) => {
      el.classList.toggle("active", el.id === `tab-${tabName}`);
    });
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
  }

  // Yield Tab
  function renderPresetChips(containerId, presets, activeVal, suffix, onSelect) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";
    presets.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (activeVal === p ? " selected" : "");
      btn.textContent = `${p}${suffix}`;
      btn.addEventListener("click", () => onSelect(p));
      container.appendChild(btn);
    });
  }

  function updateYieldUI() {
    const widthEl = document.getElementById("input-width");
    const gsmEl = document.getElementById("input-gsm");
    const widthErrEl = document.getElementById("error-width");
    const gsmErrEl = document.getElementById("error-gsm");

    const width = parseDecimal(widthEl.value);
    const gsm = parseDecimal(gsmEl.value);

    const widthErr = widthEl.value.length > 0 && (width === null || width <= 0);
    const gsmErr = gsmEl.value.length > 0 && (gsm === null || gsm <= 0);

    widthErrEl.classList.toggle("hidden", !widthErr);
    gsmErrEl.classList.toggle("hidden", !gsmErr);

    renderPresetChips("width-presets", WIDTH_PRESETS, widthEl.value, " м", (p) => {
      widthEl.value = p;
      updateYieldUI();
    });
    renderPresetChips("gsm-presets", GSM_PRESETS, gsmEl.value, " г/м²", (p) => {
      gsmEl.value = p;
      updateYieldUI();
    });

    const result = width !== null && gsm !== null && !widthErr && !gsmErr
      ? calculateYield(width, gsm)
      : null;

    currentYieldResult = result;

    const emptyBox = document.getElementById("yield-empty");
    const popBox = document.getElementById("yield-populated");

    if (!result) {
      emptyBox.classList.remove("hidden");
      popBox.classList.add("hidden");
      return;
    }

    emptyBox.classList.add("hidden");
    popBox.classList.remove("hidden");

    const yieldTxt = formatRu(result.metersPerKg, 2);
    const kgTxt = formatRu(result.kgPerMeter, 3);
    const gramsTxt = formatRu(result.gramsPerMeter, 1);
    const wTxt = formatInputNum(result.widthMeters);
    const gTxt = formatInputNum(result.gsm);

    document.getElementById("res-meters-per-kg").textContent = yieldTxt;
    document.getElementById("res-kg-per-meter").textContent = kgTxt;
    document.getElementById("res-grams-per-meter").textContent = gramsTxt;

    document.getElementById("viz-dims-label").textContent = `${wTxt} м × 1,0 м`;
    document.getElementById("viz-density-label").textContent = `${gTxt} г/м²`;

    const pct = Math.max(32, Math.min(100, Math.round((result.widthMeters / 2.4) * 100)));
    document.getElementById("viz-rect").style.width = `${pct}%`;

    document.getElementById("formula-kg").textContent = `(${wTxt} × ${gTxt}) / 1000 = ${kgTxt} кг/м`;
    document.getElementById("formula-yield").textContent = `1000 / (${wTxt} × ${gTxt}) = ${yieldTxt} м/кг`;
  }

  function renderHistory() {
    const listEl = document.getElementById("history-list");
    const clearBtn = document.getElementById("btn-clear-history");
    clearBtn.classList.toggle("hidden", yieldHistory.length === 0);

    if (yieldHistory.length === 0) {
      listEl.innerHTML = '<p class="muted-note">Сохранённые расчёты появятся здесь для быстрого сравнения рулонов</p>';
      return;
    }

    listEl.innerHTML = "";
    yieldHistory.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "history-item";
      row.innerHTML = `
        <div>
          <div class="history-main">${formatRu(entry.result.metersPerKg, 2)} м/кг</div>
          <div class="history-sub">${entry.widthInput} м · ${entry.gsmInput} г/м² · ${formatRu(entry.result.kgPerMeter, 3)} кг/м</div>
        </div>
        <button class="icon-btn" title="Удалить запись" aria-label="Удалить запись">×</button>
      `;
      row.addEventListener("click", (e) => {
        if (e.target.tagName === "BUTTON") {
          yieldHistory = yieldHistory.filter((item) => item.id !== entry.id);
          saveJson(STORAGE_KEYS.HISTORY, yieldHistory);
          renderHistory();
          return;
        }
        document.getElementById("input-width").value = entry.widthInput;
        document.getElementById("input-gsm").value = entry.gsmInput;
        updateYieldUI();
      });
      listEl.appendChild(row);
    });
  }

  // Gemini REST Integration (direct BYOK or custom Cloudflare Worker proxy)
  function getApiConfig() {
    return {
      apiKey: (localStorage.getItem(STORAGE_KEYS.API_KEY) || "").trim(),
      proxyUrl: (localStorage.getItem(STORAGE_KEYS.PROXY_URL) || "").trim().replace(/\/+$/, "")
    };
  }

  function hasAiAccess() {
    const cfg = getApiConfig();
    return Boolean(cfg.apiKey || cfg.proxyUrl);
  }

  function refreshAiNotices() {
    document.getElementById("design-key-notice").classList.toggle("hidden", hasAiAccess());
  }

  function extractInteractionOutputs(data) {
    const blocks = [];
    if (Array.isArray(data.outputs)) blocks.push(...data.outputs);
    if (Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (Array.isArray(step.content)) blocks.push(...step.content);
      }
    }
    if (data.output_image) blocks.push({ type: "image", ...data.output_image });
    if (data.output_text) blocks.push({ type: "text", text: data.output_text });

    const textBlock = [...blocks].reverse().find((b) => b.type === "text" && b.text);
    const imageBlock = [...blocks].reverse().find((b) => b.type === "image" && b.data);
    return {
      text: textBlock ? textBlock.text : null,
      imageBase64: imageBlock ? imageBlock.data : null,
      imageMime: imageBlock?.mime_type || "image/png"
    };
  }

  async function callGeminiInteraction(payload) {
    const { apiKey, proxyUrl } = getApiConfig();
    if (!apiKey && !proxyUrl) {
      throw new Error("Не указан Gemini API Key или прокси-сервер. Откройте настройки (шестерёнка) и добавьте ключ.");
    }

    const endpoint = proxyUrl
      ? `${proxyUrl}/v1beta/interactions`
      : "https://generativelanguage.googleapis.com/v1beta/interactions";

    const headers = {
      "Content-Type": "application/json",
      "Api-Revision": "2026-05-20"
    };
    if (apiKey) headers["x-goog-api-key"] = apiKey;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 75000);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json?.error?.message || json?.message || `Ошибка сервера (${res.status})`;
        throw new Error(msg);
      }
      return extractInteractionOutputs(json);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Pantone Swatch Card Renderer
  function renderSwatchCard(swatch, highlightLabel) {
    const hex = /^#[0-9a-fA-F]{6}$/.test(swatch.hex || "") ? swatch.hex.toUpperCase() : "#BDB5AB";
    const card = document.createElement("div");
    card.className = "pantone-card";
    card.innerHTML = `
      <div class="pantone-chip">
        <div class="pantone-color-fill" style="background:${hex}"></div>
        <div class="pantone-hex">${hex}</div>
      </div>
      <div class="pantone-info">
        <div class="pantone-element">
          ${highlightLabel ? `<span class="pantone-tag">${escapeHtml(highlightLabel)}</span>` : ""}
          <span>${escapeHtml(swatch.elementName || "Элемент")}</span>
        </div>
        <div class="pantone-code">${escapeHtml(swatch.pantoneCode || "PANTONE")}${swatch.pantoneName ? " · " + escapeHtml(swatch.pantoneName) : ""}</div>
        <div class="pantone-meta">${escapeHtml(swatch.russianColorName || "")}${swatch.sharePercent > 0 ? ` • ${swatch.sharePercent}%` : ""}</div>
      </div>
    `;
    card.addEventListener("click", () => {
      const txt = `${swatch.elementName}: ${swatch.pantoneCode} ${swatch.pantoneName} (${swatch.russianColorName}, ${hex})`;
      copyText(txt, "Цвет Pantone скопирован");
    });
    return card;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Knitwear Design Tab
  function setDesignView(mode, text) {
    ["design-idle", "design-loading", "design-error", "design-result"].forEach((id) => {
      document.getElementById(id).classList.add("hidden");
    });
    document.getElementById(`design-${mode}`).classList.remove("hidden");
    if (mode === "loading") document.getElementById("design-loading-text").textContent = text;
    if (mode === "error") document.getElementById("design-error-text").textContent = text;
  }

  async function generateKnitwearDesign() {
    const themeInput = document.getElementById("input-design-theme");
    const dimsInput = document.getElementById("input-design-dims");
    const layoutInput = document.getElementById("input-design-layout");
    const theme = themeInput.value.trim();

    if (!theme) {
      document.getElementById("error-design-theme").classList.remove("hidden");
      return;
    }
    document.getElementById("error-design-theme").classList.add("hidden");

    const dimensions = dimsInput.value.trim();
    const layoutNotes = layoutInput.value.trim();

    try {
      setDesignView("loading", "Генерируем дизайн трикотажа (30–60 сек)…");

      let prompt =
        "Flat top-down seamless knitted fabric textile pattern design for garment production. " +
        "Subtle realistic knitwear jersey stitch texture, clean flat vector-like textile print with crisp well-separated solid spot colors suitable for Pantone color separation, no shadows, no garment mockup, no mannequin, no text or labels. " +
        `Theme: ${theme}. `;
      if (dimensions) prompt += `Approximate scale and dimensions: ${dimensions}. `;
      if (layoutNotes) prompt += `Detail placement and layout: ${layoutNotes}.`;

      const imgOut = await callGeminiInteraction({
        model: "gemini-nano-banana-2.1",
        input: [{ type: "text", text: prompt }],
        response_format: [{ type: "image" }]
      });

      if (!imgOut.imageBase64) {
        throw new Error("Модель не вернула изображение дизайна.");
      }

      setDesignView("loading", "Выполняем разделение цветов по Pantone…");

      const sepPrompt =
        `Ты — технолог-колорист трикотажного производства и эксперт по текстильной палитре Pantone TCX (Fashion, Home + Interiors). ` +
        `Проанализируй сгенерированный дизайн трикотажа и выполни точное цветоделение по Pantone TCX. ` +
        `Контекст: тема «${theme}», размеры «${dimensions}», расположение деталей «${layoutNotes}». ` +
        `Выдели от 2 до 6 основных цветов (включая фон и каждый цветной элемент узора).`;

      const sepOut = await callGeminiInteraction({
        model: "gemini-3.8-flash",
        input: [
          { type: "image", data: imgOut.imageBase64, mime_type: imgOut.imageMime },
          { type: "text", text: sepPrompt }
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              designSummary: { type: "string" },
              pantoneSwatches: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    elementName: { type: "string" },
                    pantoneCode: { type: "string" },
                    pantoneName: { type: "string" },
                    russianColorName: { type: "string" },
                    hex: { type: "string" },
                    sharePercent: { type: "integer" }
                  }
                }
              }
            }
          }
        }
      });

      const parsed = JSON.parse(sepOut.text || "{}");
      const dataUrl = `data:${imgOut.imageMime};base64,${imgOut.imageBase64}`;
      currentDesignResult = {
        theme,
        dataUrl,
        summary: parsed.designSummary || "",
        swatches: parsed.pantoneSwatches || []
      };

      document.getElementById("design-result-img").src = dataUrl;
      document.getElementById("btn-download-design").href = dataUrl;
      document.getElementById("design-summary-text").textContent = currentDesignResult.summary;

      const listEl = document.getElementById("design-swatches-list");
      listEl.innerHTML = "";
      currentDesignResult.swatches.forEach((s) => listEl.appendChild(renderSwatchCard(s)));

      setDesignView("result");
    } catch (err) {
      setDesignView("error", err?.message || "Не удалось создать дизайн. Проверьте подключение и ключ.");
    }
  }

  // Color Finder Tab
  function setColorsView(mode, text) {
    ["colors-idle", "colors-loading", "colors-error", "colors-result"].forEach((id) => {
      document.getElementById(id).classList.add("hidden");
    });
    document.getElementById(`colors-${mode}`).classList.remove("hidden");
    if (mode === "error") document.getElementById("colors-error-text").textContent = text;
  }

  function resizeImageFileToDataUrl(file, maxDim = 1280) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve({
            dataUrl: canvas.toDataURL("image/jpeg", 0.88),
            img
          });
        };
        img.onerror = () => reject(new Error("Не удалось прочитать изображение."));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Ошибка чтения файла."));
      reader.readAsDataURL(file);
    });
  }

  function renderColorAnalysisResult(result, modeText) {
    document.getElementById("colors-mode-badge").textContent = modeText;
    document.getElementById("colors-summary-text").textContent = result.overallDescription || "";

    const bgWrap = document.getElementById("colors-bg-swatch");
    bgWrap.innerHTML = "";
    if (result.backgroundSwatch) {
      bgWrap.appendChild(renderSwatchCard(result.backgroundSwatch, "Фон"));
    }

    const elemWrap = document.getElementById("colors-elements-list");
    elemWrap.innerHTML = "";
    (result.elementSwatches || []).forEach((s) => elemWrap.appendChild(renderSwatchCard(s)));

    setColorsView("result");
  }

  async function runOfflineColorAnalysis() {
    if (!currentColorPhotoDataUrl) return;
    const img = document.getElementById("color-preview-img");
    if (!img.complete) {
      await new Promise((r) => { img.onload = r; });
    }
    const result = window.PortnyazhkaPantone.analyzeImageOffline(img);
    renderColorAnalysisResult(result, "Офлайн-подбор по пикселям (Pantone TCX)");
  }

  async function analyzeSelectedPhoto(forceOffline = false) {
    if (!currentColorPhotoDataUrl) return;

    if (forceOffline || !hasAiAccess()) {
      await runOfflineColorAnalysis();
      return;
    }

    try {
      setColorsView("loading");
      const base64 = currentColorPhotoDataUrl.split(",")[1];
      const prompt =
        "Ты — эксперт-колорист по текстильной палитре Pantone TCX (Fashion, Home + Interiors). " +
        "Проанализируй фотографию ткани, трикотажа или принта. Определи основной фон и все цветовые элементы/узоры поверх фона. " +
        "Указывай точные названия Pantone (pantoneCode и pantoneName) и понятные названия элементов и цветов на русском.";

      const out = await callGeminiInteraction({
        model: "gemini-3.8-flash",
        input: [
          { type: "image", data: base64, mime_type: "image/jpeg" },
          { type: "text", text: prompt }
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              overallDescription: { type: "string" },
              backgroundSwatch: {
                type: "object",
                properties: {
                  elementName: { type: "string" },
                  pantoneCode: { type: "string" },
                  pantoneName: { type: "string" },
                  russianColorName: { type: "string" },
                  hex: { type: "string" },
                  sharePercent: { type: "integer" }
                }
              },
              elementSwatches: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    elementName: { type: "string" },
                    pantoneCode: { type: "string" },
                    pantoneName: { type: "string" },
                    russianColorName: { type: "string" },
                    hex: { type: "string" },
                    sharePercent: { type: "integer" }
                  }
                }
              }
            }
          }
        }
      });

      const parsed = JSON.parse(out.text || "{}");
      renderColorAnalysisResult(parsed, "ИИ-анализ Gemini Vision (Pantone TCX)");
    } catch (err) {
      setColorsView("error", err?.message || "Не удалось проанализировать цвета на изображении.");
    }
  }

  async function handlePhotoFile(file) {
    if (!file) return;
    try {
      const { dataUrl } = await resizeImageFileToDataUrl(file);
      currentColorPhotoDataUrl = dataUrl;
      const previewWrap = document.getElementById("color-preview-wrap");
      const previewImg = document.getElementById("color-preview-img");
      previewImg.src = dataUrl;
      previewWrap.classList.remove("hidden");
      await analyzeSelectedPhoto(false);
    } catch (err) {
      setColorsView("error", err?.message || "Не удалось загрузить фото.");
    }
  }

  // Settings Modal
  function openSettingsModal() {
    const cfg = getApiConfig();
    document.getElementById("input-api-key").value = cfg.apiKey;
    document.getElementById("input-proxy-url").value = cfg.proxyUrl;
    document.getElementById("settings-modal").classList.remove("hidden");
  }

  function closeSettingsModal() {
    document.getElementById("settings-modal").classList.add("hidden");
  }

  // Init
  function init() {
    initTheme();
    refreshAiNotices();

    // Navigation bindings
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("btn-theme-rail").addEventListener("click", toggleTheme);
    document.getElementById("btn-theme-top").addEventListener("click", toggleTheme);
    document.getElementById("btn-settings-rail").addEventListener("click", openSettingsModal);
    document.getElementById("btn-settings-top").addEventListener("click", openSettingsModal);
    document.getElementById("btn-ios-help").addEventListener("click", openSettingsModal);
    document.getElementById("btn-open-settings-design").addEventListener("click", openSettingsModal);
    document.getElementById("btn-close-settings").addEventListener("click", closeSettingsModal);

    document.getElementById("btn-save-settings").addEventListener("click", () => {
      localStorage.setItem(STORAGE_KEYS.API_KEY, document.getElementById("input-api-key").value.trim());
      localStorage.setItem(STORAGE_KEYS.PROXY_URL, document.getElementById("input-proxy-url").value.trim());
      refreshAiNotices();
      closeSettingsModal();
      showSnackbar("Настройки сохранены");
    });

    document.getElementById("btn-clear-settings").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
      localStorage.removeItem(STORAGE_KEYS.PROXY_URL);
      document.getElementById("input-api-key").value = "";
      document.getElementById("input-proxy-url").value = "";
      refreshAiNotices();
      showSnackbar("Ключ удалён");
    });

    // Yield Tab Events
    const widthEl = document.getElementById("input-width");
    const gsmEl = document.getElementById("input-gsm");

    widthEl.addEventListener("input", () => {
      widthEl.value = sanitizeDecimalInput(widthEl.value);
      updateYieldUI();
    });
    gsmEl.addEventListener("input", () => {
      gsmEl.value = sanitizeDecimalInput(gsmEl.value);
      updateYieldUI();
    });
    document.getElementById("btn-clear-width").addEventListener("click", () => {
      widthEl.value = "";
      updateYieldUI();
    });
    document.getElementById("btn-clear-gsm").addEventListener("click", () => {
      gsmEl.value = "";
      updateYieldUI();
    });
    document.getElementById("btn-reset-yield").addEventListener("click", () => {
      widthEl.value = "";
      gsmEl.value = "";
      updateYieldUI();
    });

    document.getElementById("btn-save-yield").addEventListener("click", () => {
      if (!currentYieldResult) return;
      const top = yieldHistory[0];
      if (
        top &&
        top.result.widthMeters === currentYieldResult.widthMeters &&
        top.result.gsm === currentYieldResult.gsm
      ) {
        return;
      }
      const entry = {
        id: Date.now(),
        widthInput: formatInputNum(currentYieldResult.widthMeters),
        gsmInput: formatInputNum(currentYieldResult.gsm),
        result: currentYieldResult
      };
      yieldHistory = [entry, ...yieldHistory].slice(0, 20);
      saveJson(STORAGE_KEYS.HISTORY, yieldHistory);
      renderHistory();
      showSnackbar("Расчёт сохранён в журнал");
    });

    document.getElementById("btn-copy-yield").addEventListener("click", () => {
      if (!currentYieldResult) return;
      const w = formatInputNum(currentYieldResult.widthMeters);
      const gsm = formatInputNum(currentYieldResult.gsm);
      const y = formatRu(currentYieldResult.metersPerKg, 2);
      const kg = formatRu(currentYieldResult.kgPerMeter, 3);
      copyText(
        `Портняжка: ширина ${w} м, граммаж ${gsm} г/м² → выход ${y} м/кг (${kg} кг/м)`,
        "Результат скопирован"
      );
    });

    document.getElementById("btn-clear-history").addEventListener("click", () => {
      yieldHistory = [];
      saveJson(STORAGE_KEYS.HISTORY, yieldHistory);
      renderHistory();
    });

    updateYieldUI();
    renderHistory();

    // Design Tab Events
    const themeInput = document.getElementById("input-design-theme");
    const dimsInput = document.getElementById("input-design-dims");
    renderPresetChips("theme-presets", THEME_PRESETS, "", "", (p) => {
      themeInput.value = p;
      document.getElementById("error-design-theme").classList.add("hidden");
    });
    renderPresetChips("dimension-presets", DIMENSION_PRESETS, "", "", (p) => {
      dimsInput.value = p;
    });
    document.getElementById("btn-reset-design").addEventListener("click", () => {
      themeInput.value = "";
      dimsInput.value = "";
      document.getElementById("input-design-layout").value = "";
      setDesignView("idle");
    });
    document.getElementById("btn-generate-design").addEventListener("click", generateKnitwearDesign);
    document.getElementById("btn-retry-design").addEventListener("click", generateKnitwearDesign);
    document.getElementById("btn-copy-palette").addEventListener("click", () => {
      if (!currentDesignResult) return;
      const lines = [`Портняжка — Палитра дизайна: ${currentDesignResult.theme}`];
      currentDesignResult.swatches.forEach((s) => {
        lines.push(`• ${s.elementName}: ${s.pantoneCode} ${s.pantoneName} (${s.russianColorName}) — ${s.sharePercent}%`);
      });
      copyText(lines.join("\n"), "Палитра Pantone скопирована");
    });
    document.getElementById("btn-zoom-design").addEventListener("click", () => {
      if (!currentDesignResult) return;
      document.getElementById("zoom-img").src = currentDesignResult.dataUrl;
      document.getElementById("zoom-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-zoom").addEventListener("click", () => {
      document.getElementById("zoom-modal").classList.add("hidden");
    });

    // Color Finder Tab Events
    document.getElementById("input-camera-photo").addEventListener("change", (e) => {
      handlePhotoFile(e.target.files?.[0]);
    });
    document.getElementById("input-gallery-photo").addEventListener("change", (e) => {
      handlePhotoFile(e.target.files?.[0]);
    });
    document.getElementById("btn-reanalyze-colors").addEventListener("click", () => analyzeSelectedPhoto(false));
    document.getElementById("btn-retry-colors").addEventListener("click", () => analyzeSelectedPhoto(false));
    document.getElementById("btn-offline-colors").addEventListener("click", () => analyzeSelectedPhoto(true));

    // Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
