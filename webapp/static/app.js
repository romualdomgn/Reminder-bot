const DEFAULT_FONT_FAMILY = "system";
const DEFAULT_FONT_SIZE = 15;
const MIN_FONT_SIZE = 11;
const MAX_FONT_SIZE = 24;
const APPEARANCE_STORAGE_KEY = "reminder_app_appearance_v1";

const FONT_CATALOG = [
  { id: "system", group: "classic", labelKey: "font_system_label", stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  { id: "sans", group: "classic", label: "Sans-Serif (Sans)", stack: 'ui-sans-serif, "Noto Sans", "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
  { id: "arial", group: "classic", label: "Arial", stack: 'Arial, "Helvetica Neue", Helvetica, "Liberation Sans", sans-serif' },
  { id: "verdana", group: "classic", label: "Verdana", stack: 'Verdana, Geneva, "DejaVu Sans", sans-serif' },
  { id: "times", group: "classic", label: "Times New Roman", stack: '"Times New Roman", Times, "Liberation Serif", "DejaVu Serif", serif' },
  { id: "georgia", group: "classic", label: "Georgia", stack: 'Georgia, Cambria, "Times New Roman", serif' },
  { id: "tahoma", group: "classic", label: "Tahoma", stack: 'Tahoma, Verdana, "Segoe UI", sans-serif' },
  { id: "trebuchet", group: "classic", label: "Trebuchet MS", stack: '"Trebuchet MS", "Gill Sans", "Segoe UI", sans-serif' },
  { id: "helvetica", group: "classic", label: "Helvetica", stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { id: "calibri", group: "classic", label: "Calibri", stack: 'Calibri, "Carlito", "Segoe UI", Roboto, sans-serif' },
  { id: "cambria", group: "classic", label: "Cambria", stack: 'Cambria, "Caladea", Georgia, serif' },
  { id: "palatino", group: "classic", label: "Palatino", stack: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif' },
  { id: "garamond", group: "classic", label: "Garamond", stack: 'Garamond, "EB Garamond", Baskerville, Georgia, serif' },
  { id: "courier", group: "classic", label: "Courier New", stack: '"Courier New", Courier, "Liberation Mono", monospace' },
  { id: "monospace", group: "classic", label: "Monospace (Consolas / Menlo)", stack: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", monospace' },
  { id: "comic", group: "classic", label: "Comic Sans", stack: '"Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive, sans-serif' },
  { id: "roboto", group: "modern", label: "Roboto", stack: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', gfont: "Roboto:wght@400;500;600;700" },
  { id: "inter", group: "modern", label: "Inter", stack: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', gfont: "Inter:wght@400;500;600;700" },
  { id: "open_sans", group: "modern", label: "Open Sans", stack: '"Open Sans", "Segoe UI", Roboto, sans-serif', gfont: "Open+Sans:wght@400;500;600;700" },
  { id: "pt_sans", group: "modern", label: "PT Sans", stack: '"PT Sans", "Segoe UI", Arial, sans-serif', gfont: "PT+Sans:wght@400;700" },
  { id: "pt_serif", group: "modern", label: "PT Serif", stack: '"PT Serif", Georgia, "Times New Roman", serif', gfont: "PT+Serif:wght@400;700" },
  { id: "montserrat", group: "modern", label: "Montserrat", stack: '"Montserrat", "Segoe UI", sans-serif', gfont: "Montserrat:wght@400;500;600;700" },
  { id: "ubuntu", group: "modern", label: "Ubuntu", stack: '"Ubuntu", "Segoe UI", sans-serif', gfont: "Ubuntu:wght@400;500;700" },
  { id: "nunito", group: "modern", label: "Nunito", stack: '"Nunito", "Segoe UI", sans-serif', gfont: "Nunito:wght@400;600;700" },
  { id: "merriweather", group: "modern", label: "Merriweather", stack: '"Merriweather", Georgia, serif', gfont: "Merriweather:wght@400;700" },
  { id: "jetbrains_mono", group: "modern", label: "JetBrains Mono", stack: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace', gfont: "JetBrains+Mono:wght@400;600;700" },
];

const _loadedWebFonts = new Set();

function findFontOption(fontId) {
  return FONT_CATALOG.find((f) => f.id === fontId) || FONT_CATALOG[0];
}

function getFontDisplayName(fontId) {
  const opt = findFontOption(fontId);
  return opt.labelKey ? uiT(opt.labelKey) : opt.label;
}

function clampFontSize(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return DEFAULT_FONT_SIZE;
  return Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, Math.round(num)));
}

function ensureWebFontLoaded(fontObj) {
  if (!fontObj?.gfont || _loadedWebFonts.has(fontObj.id)) return;
  _loadedWebFonts.add(fontObj.id);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${fontObj.gfont}&subset=cyrillic,latin&display=swap`;
  document.head.appendChild(link);
}

const state = {
  tab: "reminders",
  userSubtab: "all_access",
  bootstrap: null,
  reminders: [],
  usersData: null,
  renderToken: 0,
  abortCtrl: null,
  appearance: {
    font_family: DEFAULT_FONT_FAMILY,
    font_size: DEFAULT_FONT_SIZE,
  },
  appearanceSaveTimer: null,
};

function applyAppearance(fontFamily, fontSize, persistLocal = true) {
  const fontObj = findFontOption(fontFamily);
  const safeSize = clampFontSize(fontSize);
  ensureWebFontLoaded(fontObj);

  state.appearance.font_family = fontObj.id;
  state.appearance.font_size = safeSize;

  const root = document.documentElement;
  root.style.setProperty("--app-font", fontObj.stack);
  root.style.setProperty("--font-size", `${safeSize}px`);
  root.style.setProperty("--font-delta", `${safeSize - DEFAULT_FONT_SIZE}px`);

  if (persistLocal) {
    try {
      localStorage.setItem(
        APPEARANCE_STORAGE_KEY,
        JSON.stringify({ font_family: fontObj.id, font_size: safeSize })
      );
    } catch (_) {}
  }
}

function preloadCachedAppearance() {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    applyAppearance(parsed?.font_family, parsed?.font_size, false);
  } catch (_) {}
}

function getRecurrenceOptions() {
  return [
    ["once", uiT("rec_once")],
    ["daily", uiT("rec_daily")],
    ["weekly", uiT("rec_weekly")],
    ["biweekly", uiT("rec_biweekly")],
    ["monthly", uiT("rec_monthly")],
    ["yearly", uiT("rec_yearly")],
  ];
}

function applyStaticTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = uiT(el.dataset.i18n);
  });
  const refreshBtn = document.getElementById("refreshBtn");
  if (refreshBtn) refreshBtn.title = uiT("refresh_title");
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getEffectiveTimeFormat() {
  if (currentUiLang === "en" && state.bootstrap?.time_format === "12h") {
    return "12h";
  }
  return "24h";
}

function isoToDdmmyyyy(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || "";
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

function parseHhmm24(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
  if (!m) return { h24: 15, min: 0 };
  const h24 = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return { h24, min };
}

function to12hParts(h24, min) {
  const period = h24 < 12 ? "AM" : "PM";
  const h12 = h24 % 12 || 12;
  return { h12, min, period };
}

function to24hHhmm(h12, min, period) {
  let h24 = Number(h12) % 12;
  if (period === "PM") h24 += 12;
  return `${pad2(h24)}:${pad2(Number(min))}`;
}

function buildTimePickerHtml(prefix, hhmm24, timeFormat) {
  const { h24, min } = parseHhmm24(hhmm24);
  const is12 = timeFormat === "12h";

  const minOpts = Array.from({ length: 60 }, (_, i) => {
    const v = pad2(i);
    return `<option value="${v}" ${i === min ? "selected" : ""}>${v}</option>`;
  }).join("");

  if (is12) {
    const parts = to12hParts(h24, min);
    const hourOpts = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      return `<option value="${h}" ${h === parts.h12 ? "selected" : ""}>${pad2(h)}</option>`;
    }).join("");
    return `
      <div class="time-picker time-picker-12h" id="${prefix}Picker">
        <select id="${prefix}Hour" class="time-sel" aria-label="Hour">${hourOpts}</select>
        <span class="time-sep">:</span>
        <select id="${prefix}Min" class="time-sel" aria-label="Minute">${minOpts}</select>
        <select id="${prefix}Period" class="time-sel time-ampm" aria-label="AM/PM">
          <option value="AM" ${parts.period === "AM" ? "selected" : ""}>AM</option>
          <option value="PM" ${parts.period === "PM" ? "selected" : ""}>PM</option>
        </select>
      </div>
    `;
  }

  const hourOpts = Array.from({ length: 24 }, (_, h) => {
    const v = pad2(h);
    return `<option value="${v}" ${h === h24 ? "selected" : ""}>${v}</option>`;
  }).join("");
  return `
    <div class="time-picker" id="${prefix}Picker">
      <select id="${prefix}Hour" class="time-sel" aria-label="Hour">${hourOpts}</select>
      <span class="time-sep">:</span>
      <select id="${prefix}Min" class="time-sel" aria-label="Minute">${minOpts}</select>
    </div>
  `;
}

function bindTimePicker(prefix, timeFormat, onChange = null) {
  const is12 = timeFormat === "12h";
  const hourEl = document.getElementById(`${prefix}Hour`);
  const minEl = document.getElementById(`${prefix}Min`);
  const periodEl = is12 ? document.getElementById(`${prefix}Period`) : null;

  const notify = () => {
    if (typeof onChange === "function") onChange();
  };
  if (hourEl) hourEl.addEventListener("change", notify);
  if (minEl) minEl.addEventListener("change", notify);
  if (periodEl) periodEl.addEventListener("change", notify);

  return {
    getValue24() {
      if (!hourEl || !minEl) return "";
      if (is12 && periodEl) {
        return to24hHhmm(hourEl.value, minEl.value, periodEl.value);
      }
      return `${pad2(Number(hourEl.value))}:${pad2(Number(minEl.value))}`;
    },
    setValue24(hhmm24) {
      if (!hourEl || !minEl) return;
      const { h24, min } = parseHhmm24(hhmm24);
      minEl.value = pad2(min);
      if (is12 && periodEl) {
        const parts = to12hParts(h24, min);
        hourEl.value = String(parts.h12);
        periodEl.value = parts.period;
      } else {
        hourEl.value = pad2(h24);
      }
    },
  };
}

function getUserNowParts() {
  const offsetMins = Number(state.bootstrap?.now?.offset_minutes ?? 0);
  const shiftedMs = Date.now() + offsetMins * 60 * 1000;
  const d = new Date(shiftedMs);
  return {
    ms: shiftedMs,
    isoDate: d.toISOString().slice(0, 10),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    hhmm: `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`,
  };
}

function addMinutesToUserNow(minutes) {
  const now = getUserNowParts();
  const target = new Date(now.ms + minutes * 60 * 1000);
  return {
    date: target.toISOString().slice(0, 10),
    time: `${pad2(target.getUTCHours())}:${pad2(target.getUTCMinutes())}`,
  };
}

function addDaysIso(baseIso, days) {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function addMonthsIso(baseIso, months) {
  const [y, m, d] = baseIso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

function formatInfoBodyHtml(rawText) {
  const escaped = escapeHtml(rawText);
  return escaped.replace(
    /(https?:\/\/[^\s<]+)|(^|[\s(])@([a-zA-Z0-9_]{3,32})\b/g,
    (_match, url, prefix, username) => {
      if (url) {
        const cleanUrl = url.replace(/[.,!?;:)]+$/, "");
        const trail = url.slice(cleanUrl.length);
        return `<a href="${cleanUrl}" class="info-link" data-ext-url="${cleanUrl}" target="_blank" rel="noopener noreferrer">${cleanUrl}</a>${trail}`;
      }
      const tgUrl = `https://t.me/${username}`;
      return `${prefix}<a href="${tgUrl}" class="info-link" data-tg-url="${tgUrl}" target="_blank" rel="noopener noreferrer">@${username}</a>`;
    }
  );
}

function bindSpoilerToggles(container) {
  container.querySelectorAll("tg-spoiler").forEach((sp) => {
    sp.onclick = () => sp.classList.toggle("revealed");
  });
}

function isTokenActive(token) {
  return token === undefined || token === state.renderToken;
}

async function refreshBootstrap(signal = undefined) {
  const data = await apiRequest("/api/bootstrap", signal ? { signal } : {});
  state.bootstrap = data;
  if (data.lang) {
    setUiLang(data.lang);
    applyStaticTranslations();
  }
  if (data.font_family || data.font_size !== undefined) {
    applyAppearance(data.font_family || state.appearance.font_family, data.font_size ?? state.appearance.font_size);
  }
  const dateLbl = data.now.date_label || data.now.date_ru || isoToDdmmyyyy(data.now.iso_date);
  document.getElementById("clockLine").textContent = `${uiT("now_prefix")} ${data.now.time}, ${dateLbl}`;
  document.getElementById("tzLine").textContent = data.now.tz_label;

  const badge = document.getElementById("notifBadge");
  const count = data.counts.notifications || 0;
  badge.textContent = String(count);
  badge.classList.toggle("hidden", count === 0);
}

async function renderCurrentTab() {
  if (state.abortCtrl) {
    state.abortCtrl.abort();
  }
  const ctrl = new AbortController();
  state.abortCtrl = ctrl;
  const token = ++state.renderToken;
  const targetTab = state.tab;

  const content = document.getElementById("content");
  content.innerHTML = `<div class="empty">${escapeHtml(uiT("loading"))}</div>`;
  try {
    await refreshBootstrap(ctrl.signal);
    if (!isTokenActive(token) || state.tab !== targetTab) return;

    if (targetTab === "reminders") await renderReminders(ctrl.signal, token);
    else if (targetTab === "notifications") await renderNotifications(ctrl.signal, token);
    else if (targetTab === "users") await renderUsers(ctrl.signal, token);
    else if (targetTab === "settings") await renderSettings(ctrl.signal, token);
    else if (targetTab === "info") await renderInfo(ctrl.signal, token);
  } catch (err) {
    if (err?.name === "AbortError" || !isTokenActive(token)) return;
    const isAuthErr = err?.status === 401 || err?.status === 403;
    const title = isAuthErr ? uiT("err_access_restricted") : uiT("err_load_failed");
    const retryHtml = isAuthErr
      ? ""
      : `<div class="row-actions"><button type="button" id="retryLoadBtn" class="btn small">${escapeHtml(uiT("btn_retry"))}</button></div>`;
    content.innerHTML = `<div class="card"><b>${escapeHtml(title)}</b><div class="card-text">${escapeHtml(err.message)}</div>${retryHtml}</div>`;
    const retryBtn = document.getElementById("retryLoadBtn");
    if (retryBtn) retryBtn.onclick = () => renderCurrentTab();
  }
}

async function renderReminders(signal = undefined, token = undefined) {
  const data = await apiRequest("/api/reminders", signal ? { signal } : {});
  if (!isTokenActive(token)) return;

  const content = document.getElementById("content");
  const parts = [`<button id="createRemBtn" class="btn full">${escapeHtml(uiT("btn_create_rem"))}</button>`];

  if (!data.groups.length) {
    parts.push(`<div class="empty">${escapeHtml(uiT("rem_empty"))}</div>`);
  } else {
    for (const grp of data.groups) {
      if (grp.title) parts.push(`<div class="group-title">${escapeHtml(grp.title)}</div>`);
      for (const item of grp.items) {
        const rec = item.recurrence_label ? `<div class="card-rec">${escapeHtml(item.recurrence_label)}</div>` : "";
        const bodyHtml = item.text_html || escapeHtml(item.text);
        parts.push(`
          <div class="card" data-rem-id="${item.id}">
            <div class="card-head">
              <div>
                <div class="card-dt">${escapeHtml(item.dt_label)}</div>
                ${rec}
              </div>
              <div class="card-actions">
                <button class="icon-btn js-edit-rem" data-id="${item.id}" title="${escapeHtml(uiT("edit_title"))}">✏️</button>
                <button class="icon-btn js-del-rem" data-id="${item.id}" title="${escapeHtml(uiT("delete_title"))}">🗑</button>
              </div>
            </div>
            <div class="card-text">${bodyHtml}</div>
          </div>
        `);
      }
    }
  }

  content.innerHTML = parts.join("");
  bindSpoilerToggles(content);
  const flatItems = data.groups.flatMap((g) => g.items);
  state.reminders = flatItems;

  document.getElementById("createRemBtn").onclick = () => openReminderModal(null);
  content.querySelectorAll(".js-edit-rem").forEach((btn) => {
    btn.onclick = () => {
      const rem = flatItems.find((x) => x.id === Number(btn.dataset.id));
      if (rem) openReminderModal(rem);
    };
  });
  content.querySelectorAll(".js-del-rem").forEach((btn) => {
    let deleting = false;
    btn.onclick = async () => {
      if (deleting) return;
      deleting = true;
      btn.disabled = true;
      try {
        await apiRequest(`/api/reminders/${btn.dataset.id}`, { method: "DELETE" });
        await renderCurrentTab();
        showToast(uiT("toast_rem_deleted"), uiT("toast_undo_btn"), async () => {
          await apiRequest("/api/reminders/undo", { method: "POST" });
          await renderCurrentTab();
          showToast(uiT("toast_undo_done"));
        }, 6000);
      } catch (err) {
        showToast(err.message);
        if (document.body.contains(btn)) btn.disabled = false;
      } finally {
        deleting = false;
      }
    };
  });
}

function openReminderModal(rem, prefillHtml = "") {
  const isEdit = Boolean(rem);
  const nowParts = getUserNowParts();
  const todayIso = nowParts.isoDate;
  const defDate = isEdit ? rem.date : state.bootstrap.quick_default.date;
  const defTime = isEdit ? rem.time : state.bootstrap.quick_default.time;
  const defRec = isEdit ? rem.recurrence : "once";
  const defHtml = isEdit ? (rem.text_html || escapeHtml(rem.text)) : prefillHtml;
  const showEveningChip = nowParts.hour < 19;
  const effTf = getEffectiveTimeFormat();
  const is12h = effTf === "12h";

  const recOpts = getRecurrenceOptions().map(
    ([val, lbl]) => `<option value="${val}" ${val === defRec ? "selected" : ""}>${escapeHtml(lbl)}</option>`
  ).join("");

  const eveningLabel = is12h ? uiT("qt_evening_12h") : uiT("qt_evening");
  const morningLabel = is12h ? uiT("qt_morning_12h") : uiT("qt_morning");
  const eveningBtnHtml = showEveningChip
    ? `<button type="button" class="chip" data-qtime="evening">${escapeHtml(eveningLabel)}</button>`
    : "";

  openModal(`
    <div class="modal-title">${escapeHtml(isEdit ? uiT("modal_edit_rem") : uiT("modal_new_rem"))}</div>
    <label>${escapeHtml(uiT("lbl_rem_text"))}</label>
    <div id="remToolbar" class="rte-toolbar">
      <button type="button" class="rte-btn" data-fmt="bold" title="${escapeHtml(uiT("fmt_bold"))}"><b>B</b></button>
      <button type="button" class="rte-btn" data-fmt="italic" title="${escapeHtml(uiT("fmt_italic"))}"><i>I</i></button>
      <button type="button" class="rte-btn" data-fmt="underline" title="${escapeHtml(uiT("fmt_underline"))}"><u>U</u></button>
      <button type="button" class="rte-btn" data-fmt="strikeThrough" title="${escapeHtml(uiT("fmt_strike"))}"><s>S</s></button>
      <button type="button" class="rte-btn" data-fmt="code" title="${escapeHtml(uiT("fmt_code"))}">&lt;/&gt;</button>
      <button type="button" class="rte-btn" data-fmt="spoiler" title="${escapeHtml(uiT("fmt_spoiler"))}">🙈</button>
      <button type="button" class="rte-btn" data-fmt="clear" title="${escapeHtml(uiT("fmt_clear"))}">Tₓ</button>
    </div>
    <div id="remEditor" class="rte-editor" contenteditable="true" data-placeholder="${escapeHtml(uiT("ph_rem_text"))}"></div>
    <label>${escapeHtml(uiT("lbl_quick_time"))}</label>
    <div class="chips" id="quickTimeChips">
      <button type="button" class="chip" data-qtime="15m">${escapeHtml(uiT("qt_15m"))}</button>
      <button type="button" class="chip" data-qtime="1h">${escapeHtml(uiT("qt_1h"))}</button>
      ${eveningBtnHtml}
      <button type="button" class="chip" data-qtime="morning">${escapeHtml(morningLabel)}</button>
    </div>
    <label>${escapeHtml(uiT("lbl_quick_date"))}</label>
    <div class="chips">
      <button type="button" class="chip" data-qdate="today">${escapeHtml(uiT("qd_today"))}</button>
      <button type="button" class="chip" data-qdate="1d">${escapeHtml(uiT("qd_tomorrow"))}</button>
      <button type="button" class="chip" data-qdate="1w">${escapeHtml(uiT("qd_week"))}</button>
      <button type="button" class="chip" data-qdate="1m">${escapeHtml(uiT("qd_month"))}</button>
      <button type="button" class="chip" data-qdate="1y">${escapeHtml(uiT("qd_year"))}</button>
    </div>
    <div class="dt-grid ${is12h ? "dt-grid-12h" : ""}">
      <div>
        <label>${escapeHtml(uiT("lbl_date"))}</label>
        <div class="date-picker-wrap" id="remDateWrap" role="button" tabindex="0" aria-expanded="false">
          <span id="remDateDisplay" class="date-display">${escapeHtml(isoToDdmmyyyy(defDate))}</span>
          <span class="date-ico" aria-hidden="true">📅</span>
          <input id="remDate" type="hidden" value="${defDate}" />
        </div>
      </div>
      <div>
        <label>${escapeHtml(is12h ? uiT("lbl_time_12h") : uiT("lbl_time"))}</label>
        ${buildTimePickerHtml("remTime", defTime, effTf)}
      </div>
    </div>
    <div id="remCalendarBox" class="cal-popover hidden"></div>
    <label>${escapeHtml(uiT("lbl_recurrence"))}</label>
    <select id="remRec">${recOpts}</select>
    <div class="row-actions" style="margin-top:14px">
      <button id="saveRemBtn" class="btn" style="flex:1">${escapeHtml(uiT("btn_save"))}</button>
      <button id="cancelModalBtn" class="btn secondary">${escapeHtml(uiT("btn_cancel"))}</button>
    </div>
  `);

  const editorApi = initRichTextEditor("remEditor", "remToolbar", defHtml);
  if (editorApi && typeof editorApi.destroy === "function") {
    setModalCleanup(() => editorApi.destroy());
  }
  document.getElementById("cancelModalBtn").onclick = closeModal;

  const qdateChips = Array.from(document.querySelectorAll("[data-qdate]"));
  const qtimeChips = Array.from(document.querySelectorAll("[data-qtime]"));
  const dateInput = document.getElementById("remDate");
  const dateDisplay = document.getElementById("remDateDisplay");
  const dateWrap = document.getElementById("remDateWrap");
  const calBox = document.getElementById("remCalendarBox");

  function parseIsoParts(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  }

  let calOpen = false;
  const initParts = parseIsoParts(defDate) || parseIsoParts(todayIso);
  let calYear = initParts.year;
  let calMonth = initParts.month;

  function syncDateDisplay() {
    if (dateDisplay) {
      dateDisplay.textContent = isoToDdmmyyyy(dateInput.value) || "DD.MM.YYYY";
    }
  }

  const quickDatesMap = {
    today: state.bootstrap.quick_default.date,
    "1d": addDaysIso(todayIso, 1),
    "1w": addDaysIso(todayIso, 7),
    "1m": addMonthsIso(todayIso, 1),
    "1y": addMonthsIso(todayIso, 12),
  };

  function setActiveQuickChip(activeCode) {
    qdateChips.forEach((chip) => chip.classList.toggle("active-blue", chip.dataset.qdate === activeCode));
  }
  function setActiveQuickTimeChip(activeCode) {
    qtimeChips.forEach((chip) => chip.classList.toggle("active-blue", chip.dataset.qtime === activeCode));
  }

  function setCalendarOpen(open) {
    calOpen = Boolean(open);
    calBox.classList.toggle("hidden", !calOpen);
    dateWrap.classList.toggle("open", calOpen);
    dateWrap.setAttribute("aria-expanded", calOpen ? "true" : "false");
    if (calOpen) {
      const sel = parseIsoParts(dateInput.value) || parseIsoParts(getUserNowParts().isoDate);
      calYear = sel.year;
      calMonth = sel.month;
      renderInlineCalendar();
      calBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function renderInlineCalendar() {
    if (!calOpen) return;
    const freshTodayIso = getUserNowParts().isoDate;
    const tParts = parseIsoParts(freshTodayIso);
    const months = getCalMonths();
    const weekdays = getCalWeekdaysMon();
    const selectedIso = dateInput.value;

    const canPrevYear = calYear > tParts.year;
    const canPrevMonth = calYear > tParts.year || (calYear === tParts.year && calMonth > tParts.month);

    // Неделя начинается с понедельника: 0 = Пн/Mo, ..., 6 = Вс/Su
    const firstDowMon = (new Date(Date.UTC(calYear, calMonth - 1, 1)).getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();

    const wdHtml = weekdays.map((w, idx) =>
      `<div class="cal-wd ${idx >= 5 ? "cal-wknd" : ""}">${escapeHtml(w)}</div>`
    ).join("");

    const cells = [];
    for (let i = 0; i < firstDowMon; i += 1) {
      cells.push(`<span class="cal-empty"></span>`);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = `${calYear}-${pad2(calMonth)}-${pad2(day)}`;
      const col = (firstDowMon + day - 1) % 7;
      const isPast = iso < freshTodayIso;
      const isToday = iso === freshTodayIso;
      const isSelected = iso === selectedIso;
      const classes = ["cal-day"];
      if (col >= 5) classes.push("cal-wknd");
      if (isToday) classes.push("is-today");
      if (isSelected) classes.push(isEdit ? "is-edit-selected" : "is-selected");
      if (isPast) classes.push("is-past");

      cells.push(
        `<button type="button" class="${classes.join(" ")}" data-cal-iso="${iso}" ${isPast ? "disabled" : ""}>${day}</button>`
      );
    }

    calBox.innerHTML = `
      <div class="cal-header">
        <div class="cal-nav-group">
          <button type="button" class="cal-nav-btn" id="calPrevYear" title="${escapeHtml(uiT("cal_prev_year"))}" ${canPrevYear ? "" : "disabled"}>«</button>
          <button type="button" class="cal-nav-btn" id="calPrevMonth" title="${escapeHtml(uiT("cal_prev_month"))}" ${canPrevMonth ? "" : "disabled"}>‹</button>
        </div>
        <div class="cal-title">${escapeHtml(months[calMonth - 1])} ${calYear}</div>
        <div class="cal-nav-group">
          <button type="button" class="cal-nav-btn" id="calNextMonth" title="${escapeHtml(uiT("cal_next_month"))}">›</button>
          <button type="button" class="cal-nav-btn" id="calNextYear" title="${escapeHtml(uiT("cal_next_year"))}">»</button>
        </div>
      </div>
      <div class="cal-grid">
        ${wdHtml}
        ${cells.join("")}
      </div>
    `;

    const prevY = document.getElementById("calPrevYear");
    const prevM = document.getElementById("calPrevMonth");
    const nextM = document.getElementById("calNextMonth");
    const nextY = document.getElementById("calNextYear");

    if (prevY) {
      prevY.onclick = () => {
        if (calYear <= tParts.year) return;
        calYear -= 1;
        if (calYear === tParts.year && calMonth < tParts.month) {
          calMonth = tParts.month;
        }
        renderInlineCalendar();
      };
    }
    if (prevM) {
      prevM.onclick = () => {
        if (!canPrevMonth) return;
        if (calMonth === 1) {
          calYear -= 1;
          calMonth = 12;
        } else {
          calMonth -= 1;
        }
        renderInlineCalendar();
      };
    }
    if (nextM) {
      nextM.onclick = () => {
        if (calMonth === 12) {
          calYear += 1;
          calMonth = 1;
        } else {
          calMonth += 1;
        }
        renderInlineCalendar();
      };
    }
    if (nextY) {
      nextY.onclick = () => {
        calYear += 1;
        renderInlineCalendar();
      };
    }

    calBox.querySelectorAll("[data-cal-iso]").forEach((btn) => {
      btn.onclick = () => {
        if (btn.disabled) return;
        dateInput.value = btn.dataset.calIso;
        onDateChanged();
        setCalendarOpen(false);
      };
    });
  }

  function onDateChanged() {
    syncDateDisplay();
    setActiveQuickTimeChip("");
    const matched = Object.entries(quickDatesMap).find(([, iso]) => iso === dateInput.value);
    setActiveQuickChip(matched ? matched[0] : "");
    if (calOpen) {
      const p = parseIsoParts(dateInput.value);
      if (p) {
        calYear = p.year;
        calMonth = p.month;
      }
      renderInlineCalendar();
    }
  }

  if (dateWrap) {
    dateWrap.addEventListener("click", () => setCalendarOpen(!calOpen));
    dateWrap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setCalendarOpen(!calOpen);
      }
    });
  }

  const timePicker = bindTimePicker("remTime", effTf, () => setActiveQuickTimeChip(""));

  qtimeChips.forEach((chip) => {
    chip.onclick = () => {
      const code = chip.dataset.qtime;
      const freshNow = getUserNowParts();

      let chosenDate = freshNow.isoDate;
      let chosenTime = "15:00";

      if (code === "15m") {
        const res = addMinutesToUserNow(15);
        chosenDate = res.date;
        chosenTime = res.time;
      } else if (code === "1h") {
        const res = addMinutesToUserNow(60);
        chosenDate = res.date;
        chosenTime = res.time;
      } else if (code === "evening") {
        if (freshNow.hour >= 19) {
          chip.classList.add("hidden");
          setActiveQuickTimeChip("");
          showToast(is12h ? uiT("toast_evening_passed_12h") : uiT("toast_evening_passed"));
          return;
        }
        chosenDate = freshNow.isoDate;
        chosenTime = "19:00";
      } else if (code === "morning") {
        chosenDate = addDaysIso(freshNow.isoDate, 1);
        chosenTime = "09:00";
      }

      dateInput.value = chosenDate;
      syncDateDisplay();
      timePicker.setValue24(chosenTime);
      setActiveQuickTimeChip(code);
      setActiveQuickChip("");
      if (calOpen) {
        const p = parseIsoParts(chosenDate);
        if (p) {
          calYear = p.year;
          calMonth = p.month;
        }
        renderInlineCalendar();
      }
    };
  });

  qdateChips.forEach((chip) => {
    chip.onclick = () => {
      const code = chip.dataset.qdate;
      setActiveQuickChip(code);
      setActiveQuickTimeChip("");
      if (code === "today") {
        dateInput.value = state.bootstrap.quick_default.date;
        timePicker.setValue24(state.bootstrap.quick_default.time);
      } else {
        dateInput.value = quickDatesMap[code];
        timePicker.setValue24("15:00");
      }
      syncDateDisplay();
      if (calOpen) {
        const p = parseIsoParts(dateInput.value);
        if (p) {
          calYear = p.year;
          calMonth = p.month;
        }
        renderInlineCalendar();
      }
    };
  });

  const saveBtn = document.getElementById("saveRemBtn");
  let saving = false;
  saveBtn.onclick = async () => {
    if (saving) return;
    const plain = editorApi ? editorApi.getPlainText() : "";
    const text = editorApi ? editorApi.getHtml() : "";
    const date = dateInput.value;
    const time = timePicker.getValue24();
    const recurrence = document.getElementById("remRec").value;
    if (!plain || !text) return showToast(uiT("toast_enter_text"));
    if (!date || !time) return showToast(uiT("toast_enter_dt"));

    saving = true;
    saveBtn.disabled = true;
    saveBtn.textContent = uiT("btn_saving");
    try {
      if (isEdit) {
        await apiRequest(`/api/reminders/${rem.id}`, {
          method: "PATCH",
          body: JSON.stringify({ text, date, time, recurrence }),
        });
        showToast(uiT("toast_rem_updated"));
      } else {
        await apiRequest("/api/reminders", {
          method: "POST",
          body: JSON.stringify({ text, date, time, recurrence }),
        });
        showToast(uiT("toast_rem_created"));
      }
      closeModal();
      state.tab = "reminders";
      syncActiveTabUI();
      await renderCurrentTab();
    } catch (err) {
      showToast(err.message);
    } finally {
      saving = false;
      if (document.body.contains(saveBtn)) {
        saveBtn.disabled = false;
        saveBtn.textContent = uiT("btn_save");
      }
    }
  };
}

async function renderNotifications(signal = undefined, token = undefined) {
  const data = await apiRequest("/api/notifications", signal ? { signal } : {});
  if (!isTokenActive(token)) return;

  const content = document.getElementById("content");
  if (!data.items.length) {
    content.innerHTML = `<div class="empty">${escapeHtml(uiT("notif_empty"))}</div>`;
    return;
  }

  content.innerHTML = data.items.map((n) => `
    <div class="card" data-notif-card="${n.id}">
      ${n.recurrence_label ? `<div class="card-rec">${escapeHtml(n.recurrence_label)}</div>` : ""}
      <div class="card-text">${n.text_html || escapeHtml(n.text)}</div>
      <div class="row-actions">
        <button class="btn small secondary js-n-repeat" data-id="${n.id}">${escapeHtml(uiT("btn_repeat"))}</button>
        <button class="btn small secondary js-n-snooze-toggle" data-id="${n.id}">${escapeHtml(uiT("btn_snooze"))}</button>
        <button class="btn small secondary js-n-ack" data-id="${n.id}">${escapeHtml(uiT("btn_ack"))}</button>
      </div>
      <div id="snooze-${n.id}" class="chips hidden" style="margin-top:8px">
        <button class="chip js-n-snooze" data-id="${n.id}" data-int="5m">${escapeHtml(uiT("sn_5m"))}</button>
        <button class="chip js-n-snooze" data-id="${n.id}" data-int="30m">${escapeHtml(uiT("sn_30m"))}</button>
        <button class="chip js-n-snooze" data-id="${n.id}" data-int="1h">${escapeHtml(uiT("sn_1h"))}</button>
        <button class="chip js-n-snooze" data-id="${n.id}" data-int="1d">${escapeHtml(uiT("sn_1d"))}</button>
      </div>
    </div>
  `).join("");
  bindSpoilerToggles(content);

  content.querySelectorAll(".js-n-snooze-toggle").forEach((b) => {
    b.onclick = () => {
      const panel = document.getElementById(`snooze-${b.dataset.id}`);
      const isNowHidden = panel.classList.toggle("hidden");
      b.classList.toggle("active-blue", !isNowHidden);
    };
  });

  content.querySelectorAll(".js-n-ack").forEach((b) => {
    b.onclick = async () => {
      const card = b.closest(".card");
      const actionBtns = card ? Array.from(card.querySelectorAll(".row-actions button")) : [b];
      actionBtns.forEach((btn) => { btn.classList.toggle("active-blue", btn === b); btn.disabled = true; });
      try {
        await Promise.all([
          apiRequest(`/api/notifications/${b.dataset.id}/ack`, { method: "POST" }),
          new Promise((resolve) => setTimeout(resolve, 250)),
        ]);
        showToast(uiT("toast_acked"));
        await renderCurrentTab();
      } catch (err) {
        actionBtns.forEach((btn) => { btn.classList.remove("active-blue"); btn.disabled = false; });
        showToast(err.message);
      }
    };
  });

  content.querySelectorAll(".js-n-snooze").forEach((b) => {
    b.onclick = async () => {
      const group = document.getElementById(`snooze-${b.dataset.id}`);
      const buttons = group ? Array.from(group.querySelectorAll(".js-n-snooze")) : [b];
      buttons.forEach((btn) => { btn.classList.toggle("active-blue", btn === b); btn.disabled = true; });
      try {
        const [res] = await Promise.all([
          apiRequest(`/api/notifications/${b.dataset.id}/snooze`, {
            method: "POST",
            body: JSON.stringify({ interval: b.dataset.int }),
          }),
          new Promise((resolve) => setTimeout(resolve, 250)),
        ]);
        showToast(uiT("toast_snoozed", { label: res.label }));
        await renderCurrentTab();
      } catch (err) {
        buttons.forEach((btn) => { btn.classList.remove("active-blue"); btn.disabled = false; });
        showToast(err.message);
      }
    };
  });

  content.querySelectorAll(".js-n-repeat").forEach((b) => {
    b.onclick = async () => {
      const card = b.closest(".card");
      const actionBtns = card ? Array.from(card.querySelectorAll(".row-actions button")) : [b];
      actionBtns.forEach((btn) => { btn.classList.toggle("active-blue", btn === b); btn.disabled = true; });
      try {
        const [res] = await Promise.all([
          apiRequest(`/api/notifications/${b.dataset.id}/repeat`, { method: "POST" }),
          new Promise((resolve) => setTimeout(resolve, 250)),
        ]);
        await refreshBootstrap();
        openReminderModal(null, res.text_html || escapeHtml(res.text));
      } catch (err) {
        actionBtns.forEach((btn) => { btn.classList.remove("active-blue"); btn.disabled = false; });
        showToast(err.message);
      }
    };
  });
}

function renderUsersView(data) {
  const isAdmin = Boolean(data.is_admin);
  const list = isAdmin ? (data[state.userSubtab] || []) : (data.invited_users || []);
  const content = document.getElementById("content");
  const emptyText = isAdmin ? uiT("users_empty_admin") : uiT("users_empty_user");

  const listHtml = !list.length
    ? `<div class="empty">${escapeHtml(emptyText)}</div>`
    : list.map((u, idx) => `
      <div class="card">
        <div class="card-head">
          <div>
            <div><b>${idx + 1}. ${escapeHtml(u.name)}</b> ${u.is_admin ? "👑" : ""}</div>
            <div class="card-rec">ID: ${u.user_id}${u.created_at ? ` • ${escapeHtml(u.created_at)}` : ""}</div>
            ${u.invited_by ? `<div class="card-rec">${escapeHtml(uiT("users_added_by", { inviter: u.inviter_name || u.invited_by }))}</div>` : ""}
          </div>
          <div class="card-actions">
            ${isAdmin ? `<span class="rem-count-box" title="${escapeHtml(uiT("users_rem_count_title"))}" aria-label="${escapeHtml(uiT("users_rem_count_title"))}: ${Number(u.reminders_count ?? 0)}">${Number(u.reminders_count ?? 0)}</span>` : ""}
            <button class="icon-btn js-u-edit" data-id="${u.user_id}" data-name="${escapeHtml(u.name)}" title="${escapeHtml(uiT("rename_title"))}">✏️</button>
            ${u.is_admin ? "" : `<button class="icon-btn js-u-del" data-id="${u.user_id}" data-name="${escapeHtml(u.name)}" title="${escapeHtml(uiT("delete_title"))}">🗑</button>`}
          </div>
        </div>
      </div>
    `).join("");

  const headerBlock = isAdmin
    ? `
      <div class="subtabs">
        <button class="subtab ${state.userSubtab === "all_access" ? "active" : ""}" data-sub="all_access">${escapeHtml(uiT("subtab_all", { count: data.all_access.length }))}</button>
        <button class="subtab ${state.userSubtab === "my_users" ? "active" : ""}" data-sub="my_users">${escapeHtml(uiT("subtab_my", { count: data.my_users.length }))}</button>
        <button class="subtab ${state.userSubtab === "other_users" ? "active" : ""}" data-sub="other_users">${escapeHtml(uiT("subtab_other", { count: data.other_users.length }))}</button>
      </div>
    `
    : `<div class="group-title">${escapeHtml(uiT("users_invited_header", { count: list.length }))}</div>`;

  content.innerHTML = `
    <button id="addUserBtn" class="btn full">${escapeHtml(uiT("btn_add_user"))}</button>
    ${headerBlock}
    ${listHtml}
  `;

  content.querySelectorAll(".subtab").forEach((b) => {
    b.onclick = () => { state.userSubtab = b.dataset.sub; renderUsersView(data); };
  });

  document.getElementById("addUserBtn").onclick = () => {
    openModal(`
      <div class="modal-title">${escapeHtml(uiT("modal_add_user"))}</div>
      <label>${escapeHtml(uiT("lbl_tg_id"))}</label>
      <input id="newUserId" type="number" inputmode="numeric" placeholder="123456789" />
      <label>${escapeHtml(uiT("lbl_user_name"))}</label>
      <input id="newUserName" type="text" maxlength="100" placeholder="${escapeHtml(uiT("ph_user_name"))}" />
      <div class="row-actions" style="margin-top:14px">
        <button id="saveUserBtn" class="btn" style="flex:1">${escapeHtml(uiT("btn_add"))}</button>
        <button id="cancelModalBtn" class="btn secondary">${escapeHtml(uiT("btn_cancel"))}</button>
      </div>
    `);
    document.getElementById("cancelModalBtn").onclick = closeModal;
    const saveUserBtn = document.getElementById("saveUserBtn");
    let submitting = false;
    saveUserBtn.onclick = async () => {
      if (submitting) return;
      const uid = Number(document.getElementById("newUserId").value);
      const name = document.getElementById("newUserName").value.trim();
      if (!uid || uid <= 0 || !name) return showToast(uiT("toast_fill_id_name"));
      submitting = true;
      saveUserBtn.disabled = true;
      try {
        await apiRequest("/api/users", { method: "POST", body: JSON.stringify({ user_id: uid, name }) });
        closeModal();
        showToast(uiT("toast_user_added"));
        await renderCurrentTab();
      } catch (err) {
        showToast(err.message);
      } finally {
        submitting = false;
        if (document.body.contains(saveUserBtn)) saveUserBtn.disabled = false;
      }
    };
  };

  content.querySelectorAll(".js-u-edit").forEach((b) => {
    b.onclick = () => {
      openModal(`
        <div class="modal-title">${escapeHtml(uiT("modal_rename_user"))}</div>
        <label>${escapeHtml(uiT("lbl_new_name_for", { id: b.dataset.id }))}</label>
        <input id="editUserName" type="text" maxlength="100" value="${escapeHtml(b.dataset.name)}" />
        <div class="row-actions" style="margin-top:14px">
          <button id="saveRenameBtn" class="btn" style="flex:1">${escapeHtml(uiT("btn_save"))}</button>
          <button id="cancelModalBtn" class="btn secondary">${escapeHtml(uiT("btn_cancel"))}</button>
        </div>
      `);
      document.getElementById("cancelModalBtn").onclick = closeModal;
      const saveRenameBtn = document.getElementById("saveRenameBtn");
      let submitting = false;
      saveRenameBtn.onclick = async () => {
        if (submitting) return;
        const name = document.getElementById("editUserName").value.trim();
        if (!name) return showToast(uiT("toast_enter_name"));
        submitting = true;
        saveRenameBtn.disabled = true;
        try {
          await apiRequest(`/api/users/${b.dataset.id}`, { method: "PATCH", body: JSON.stringify({ name }) });
          closeModal();
          showToast(uiT("toast_name_updated"));
          await renderCurrentTab();
        } catch (err) {
          showToast(err.message);
        } finally {
          submitting = false;
          if (document.body.contains(saveRenameBtn)) saveRenameBtn.disabled = false;
        }
      };
    };
  });

  content.querySelectorAll(".js-u-del").forEach((b) => {
    b.onclick = () => {
      openModal(`
        <div class="modal-title">${escapeHtml(uiT("modal_del_user"))}</div>
        <div class="card-text">${uiT("modal_del_user_body", { name: escapeHtml(b.dataset.name), id: escapeHtml(b.dataset.id) })}</div>
        <div class="row-actions" style="margin-top:14px">
          <button id="confirmDelUserBtn" class="btn danger" style="flex:1">${escapeHtml(uiT("btn_delete"))}</button>
          <button id="cancelModalBtn" class="btn secondary">${escapeHtml(uiT("btn_cancel"))}</button>
        </div>
      `);
      document.getElementById("cancelModalBtn").onclick = closeModal;
      const confirmBtn = document.getElementById("confirmDelUserBtn");
      let submitting = false;
      confirmBtn.onclick = async () => {
        if (submitting) return;
        submitting = true;
        confirmBtn.disabled = true;
        try {
          await apiRequest(`/api/users/${b.dataset.id}`, { method: "DELETE" });
          closeModal();
          showToast(uiT("toast_user_deleted"));
          await renderCurrentTab();
        } catch (err) {
          showToast(err.message);
        } finally {
          submitting = false;
          if (document.body.contains(confirmBtn)) confirmBtn.disabled = false;
        }
      };
    };
  });
}

async function renderUsers(signal = undefined, token = undefined) {
  const data = await apiRequest("/api/users", signal ? { signal } : {});
  if (!isTokenActive(token)) return;
  state.usersData = data;
  renderUsersView(data);
}

async function renderSettings(signal = undefined, token = undefined) {
  const data = await apiRequest("/api/settings", signal ? { signal } : {});
  if (!isTokenActive(token)) return;

  const content = document.getElementById("content");
  const curLang = data.lang || currentUiLang;
  const effTf = curLang === "en" && data.time_format === "12h" ? "12h" : "24h";
  const is12h = effTf === "12h";
  const curFont = data.font_family || state.appearance.font_family || DEFAULT_FONT_FAMILY;
  const curSize = clampFontSize(data.font_size ?? state.appearance.font_size ?? DEFAULT_FONT_SIZE);
  const minSize = Number(data.font_size_min ?? MIN_FONT_SIZE);
  const maxSize = Number(data.font_size_max ?? MAX_FONT_SIZE);
  const defSize = Number(data.font_size_default ?? DEFAULT_FONT_SIZE);
  applyAppearance(curFont, curSize);

  const classicFontOpts = FONT_CATALOG.filter((f) => f.group === "classic").map((f) => {
    const lbl = f.labelKey ? uiT(f.labelKey) : f.label;
    return `<option value="${f.id}" ${f.id === curFont ? "selected" : ""}>${escapeHtml(lbl)}</option>`;
  }).join("");
  const modernFontOpts = FONT_CATALOG.filter((f) => f.group === "modern").map((f) => {
    return `<option value="${f.id}" ${f.id === curFont ? "selected" : ""}>${escapeHtml(f.label)}</option>`;
  }).join("");

  const localNow = new Date();
  const deviceNowHhmm = `${pad2(localNow.getHours())}:${pad2(localNow.getMinutes())}`;

  const chips = data.presets.map((p) => `
    <button class="chip js-tz-btn ${p.offset_minutes === data.offset_minutes ? "active" : ""}" data-mins="${p.offset_minutes}">
      ${escapeHtml(p.label)}
    </button>
  `).join("");

  const clockCardHtml = curLang === "en"
    ? `
      <div class="card">
        <div class="card-dt">${escapeHtml(uiT("settings_clock_format"))}</div>
        <div class="card-text">${escapeHtml(uiT("settings_clock_current", { mode: is12h ? uiT("clock_mode_12h") : uiT("clock_mode_24h") }))}</div>
        <div class="row-actions">
          <button id="toggleTimeFormatBtn" class="btn small" style="flex:1">${escapeHtml(uiT("btn_clock_toggle"))}</button>
        </div>
      </div>
    `
    : "";

  content.innerHTML = `
    <div class="card">
      <div class="card-dt">${escapeHtml(uiT("settings_language"))}</div>
      <div class="chips" style="margin-top:8px">
        <button class="chip js-lang-btn ${curLang === "ru" ? "active" : ""}" data-lang="ru">🇷🇺 RUS</button>
        <button class="chip js-lang-btn ${curLang === "en" ? "active" : ""}" data-lang="en">🇬🇧 ENG</button>
      </div>
    </div>
    ${clockCardHtml}
    <div class="card">
      <div class="card-dt">${escapeHtml(uiT("settings_appearance"))}</div>
      <label for="fontFamilySelect">${escapeHtml(uiT("lbl_font_family"))}</label>
      <select id="fontFamilySelect">
        <optgroup label="${escapeHtml(uiT("font_group_classic"))}">${classicFontOpts}</optgroup>
        <optgroup label="${escapeHtml(uiT("font_group_modern"))}">${modernFontOpts}</optgroup>
      </select>
      <label>${escapeHtml(uiT("lbl_font_size"))}</label>
      <div class="font-size-bar">
        <button type="button" id="fontSizeDecBtn" class="font-size-btn" title="${escapeHtml(uiT("btn_font_dec"))}" ${curSize <= minSize ? "disabled" : ""}>A−</button>
        <span id="fontSizeVal" class="font-size-val">${curSize} ${escapeHtml(uiT("font_unit"))}</span>
        <button type="button" id="fontSizeIncBtn" class="font-size-btn" title="${escapeHtml(uiT("btn_font_inc"))}" ${curSize >= maxSize ? "disabled" : ""}>A+</button>
        <button type="button" id="fontSizeResetBtn" class="font-reset-btn" title="${escapeHtml(uiT("btn_font_reset"))}" ${curSize === defSize ? "disabled" : ""}>↺</button>
      </div>
      <div class="font-preview">${escapeHtml(uiT("font_preview_sample"))}</div>
    </div>
    <div class="card">
      <div class="card-dt">${escapeHtml(uiT("settings_bot_time"))}</div>
      <div class="card-text">${escapeHtml(data.current_dt)} — ${escapeHtml(data.tz_label)}</div>
      <div class="row-actions">
        <button id="autoTzBtn" class="btn small" style="flex:1">${escapeHtml(uiT("btn_auto_tz"))}</button>
      </div>
    </div>
    <div class="card">
      <div class="card-dt">${escapeHtml(uiT("settings_sync_device"))}</div>
      <label>${escapeHtml(is12h ? uiT("lbl_enter_hhmm_12h") : uiT("lbl_enter_hhmm"))}</label>
      <div class="tz-manual-row ${is12h ? "tz-manual-row-12h" : ""}">
        ${buildTimePickerHtml("manualTime", deviceNowHhmm, effTf)}
        <button id="manualTimeBtn" class="btn">${escapeHtml(uiT("btn_apply"))}</button>
      </div>
    </div>
    <div class="card">
      <div class="card-dt">${escapeHtml(uiT("settings_timezones"))}</div>
      <div class="chips">${chips}</div>
    </div>
  `;

  let langUpdating = false;
  content.querySelectorAll(".js-lang-btn").forEach((b) => {
    b.onclick = async () => {
      const targetLang = b.dataset.lang;
      if (langUpdating || targetLang === curLang) return;
      langUpdating = true;
      b.disabled = true;
      try {
        await apiRequest("/api/settings/lang", {
          method: "POST",
          body: JSON.stringify({ lang: targetLang }),
        });
        setUiLang(targetLang);
        applyStaticTranslations();
        showToast(uiT("toast_lang_updated"));
        await renderCurrentTab();
      } catch (err) {
        showToast(err.message);
      } finally {
        langUpdating = false;
        if (document.body.contains(b)) b.disabled = false;
      }
    };
  });

  const toggleClockBtn = document.getElementById("toggleTimeFormatBtn");
  if (toggleClockBtn) {
    let tfUpdating = false;
    toggleClockBtn.onclick = async () => {
      if (tfUpdating) return;
      const nextFormat = is12h ? "24h" : "12h";
      tfUpdating = true;
      toggleClockBtn.disabled = true;
      try {
        await apiRequest("/api/settings/time-format", {
          method: "POST",
          body: JSON.stringify({ time_format: nextFormat }),
        });
        const modeLbl = nextFormat === "12h" ? uiT("clock_mode_12h") : uiT("clock_mode_24h");
        showToast(uiT("toast_clock_updated", { mode: modeLbl }));
        await renderCurrentTab();
      } catch (err) {
        showToast(err.message);
      } finally {
        tfUpdating = false;
        if (document.body.contains(toggleClockBtn)) toggleClockBtn.disabled = false;
      }
    };
  }

  const fontSelectEl = document.getElementById("fontFamilySelect");
  const fontDecBtn = document.getElementById("fontSizeDecBtn");
  const fontIncBtn = document.getElementById("fontSizeIncBtn");
  const fontResetBtn = document.getElementById("fontSizeResetBtn");
  const fontValEl = document.getElementById("fontSizeVal");

  function syncFontSizeControls() {
    const sz = state.appearance.font_size;
    if (fontValEl) fontValEl.textContent = `${sz} ${uiT("font_unit")}`;
    if (fontDecBtn) fontDecBtn.disabled = sz <= minSize;
    if (fontIncBtn) fontIncBtn.disabled = sz >= maxSize;
    if (fontResetBtn) fontResetBtn.disabled = sz === defSize;
  }

  function scheduleSaveAppearance(showToastKind = "") {
    clearTimeout(state.appearanceSaveTimer);
    state.appearanceSaveTimer = setTimeout(async () => {
      const payload = {
        font_family: state.appearance.font_family,
        font_size: state.appearance.font_size,
      };
      try {
        await apiRequest("/api/settings/appearance", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (state.bootstrap) {
          state.bootstrap.font_family = payload.font_family;
          state.bootstrap.font_size = payload.font_size;
        }
        if (showToastKind === "font") {
          showToast(uiT("toast_font_updated", { font: getFontDisplayName(payload.font_family) }));
        } else if (showToastKind === "size") {
          showToast(uiT("toast_font_size_updated", { size: payload.font_size, unit: uiT("font_unit") }));
        }
      } catch (err) {
        showToast(err.message);
      }
    }, showToastKind === "font" ? 0 : 250);
  }

  if (fontSelectEl) {
    fontSelectEl.onchange = () => {
      applyAppearance(fontSelectEl.value, state.appearance.font_size);
      scheduleSaveAppearance("font");
    };
  }
  if (fontDecBtn) {
    fontDecBtn.onclick = () => {
      const next = Math.max(minSize, state.appearance.font_size - 1);
      if (next === state.appearance.font_size) return;
      applyAppearance(state.appearance.font_family, next);
      syncFontSizeControls();
      scheduleSaveAppearance("size");
    };
  }
  if (fontIncBtn) {
    fontIncBtn.onclick = () => {
      const next = Math.min(maxSize, state.appearance.font_size + 1);
      if (next === state.appearance.font_size) return;
      applyAppearance(state.appearance.font_family, next);
      syncFontSizeControls();
      scheduleSaveAppearance("size");
    };
  }
  if (fontResetBtn) {
    fontResetBtn.onclick = () => {
      if (state.appearance.font_size === defSize) return;
      applyAppearance(state.appearance.font_family, defSize);
      syncFontSizeControls();
      scheduleSaveAppearance("size");
    };
  }

  let tzUpdating = false;
  async function submitTzUpdate(payload, successMsg, triggerBtn) {
    if (tzUpdating) return;
    tzUpdating = true;
    if (triggerBtn) triggerBtn.disabled = true;
    try {
      await apiRequest("/api/settings/tz", { method: "POST", body: JSON.stringify(payload) });
      showToast(successMsg);
      await renderCurrentTab();
    } catch (err) {
      showToast(err.message);
    } finally {
      tzUpdating = false;
      if (triggerBtn && document.body.contains(triggerBtn)) triggerBtn.disabled = false;
    }
  }

  const autoTzBtn = document.getElementById("autoTzBtn");
  autoTzBtn.onclick = () => {
    const offsetMinutes = -new Date().getTimezoneOffset();
    submitTzUpdate({ offset_minutes: offsetMinutes }, uiT("toast_tz_device"), autoTzBtn);
  };

  const manualTimePicker = bindTimePicker("manualTime", effTf);
  const manualTimeBtn = document.getElementById("manualTimeBtn");
  manualTimeBtn.onclick = () => {
    const val = manualTimePicker.getValue24();
    if (!val) return showToast(uiT("toast_enter_hhmm"));
    submitTzUpdate({ device_time: val }, uiT("toast_time_updated"), manualTimeBtn);
  };

  content.querySelectorAll(".js-tz-btn").forEach((b) => {
    b.onclick = () => {
      submitTzUpdate({ offset_minutes: Number(b.dataset.mins) }, uiT("toast_tz_updated"), b);
    };
  });
}

async function renderInfo(signal = undefined, token = undefined) {
  const data = await apiRequest("/api/info", signal ? { signal } : {});
  if (!isTokenActive(token)) return;

  const content = document.getElementById("content");
  content.innerHTML = data.cards.map((c) => `
    <div class="card">
      <div class="card-dt">${escapeHtml(c.title)}</div>
      <div class="card-text">${formatInfoBodyHtml(c.body)}</div>
    </div>
  `).join("");

  content.querySelectorAll(".info-link").forEach((link) => {
    link.onclick = (e) => {
      if (!tg) return;
      e.preventDefault();
      if (link.dataset.tgUrl && typeof tg.openTelegramLink === "function") {
        tg.openTelegramLink(link.dataset.tgUrl);
      } else if (link.dataset.extUrl && typeof tg.openLink === "function") {
        tg.openLink(link.dataset.extUrl);
      } else {
        window.open(link.href, "_blank", "noopener,noreferrer");
      }
    };
  });
}

function syncActiveTabUI() {
  document.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === state.tab);
  });
}

document.querySelectorAll(".tab").forEach((t) => {
  t.onclick = () => {
    state.tab = t.dataset.tab;
    syncActiveTabUI();
    renderCurrentTab();
  };
});

document.getElementById("refreshBtn").onclick = () => renderCurrentTab();

preloadCachedAppearance();
setUiLang(currentUiLang);
applyStaticTranslations();
renderCurrentTab();
