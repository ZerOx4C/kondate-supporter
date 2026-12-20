"use strict";
// 画面によらない共通部品。画面ごとのJSより先に読み込む(SPAの殻 index.html では router.js より先に読み込む)

const $ = (id) => document.getElementById(id);

const MAX_IMAGE_SIDE = 800;

// アイコンと回数(0回は数字なし)。一覧タイルと「作った」ボタンで共用
// 全角の数字と小数点(．)を半角にする
function toHalfWidthNumber(text) {
  return text.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
}

// 人数の入力欄の文字。全角の数字と小数点は半角に直し、前後の空白を除く。
// 数の形(「2」「1.5」)なら数にし、それ以外は直した文字列のまま返す(空は空文字)。小数第何位までかと範囲はここでは見ない
function servingsInputValue(text) {
  const half = toHalfWidthNumber(text.trim());
  return /^[0-9]+(?:\.[0-9]+)?$/.test(half) ? Number(half) : half;
}

function cookedContent(count) {
  const span = document.createElement("span");
  span.className = "cooked";
  const icon = document.createElement("i");
  icon.className = "ti ti-chef-hat";
  icon.setAttribute("aria-hidden", "true");
  span.appendChild(icon);
  if (count > 0) span.append(String(count));
  return span;
}

// bodyはBlobならJPEG、文字列ならJSON文字列としてそのまま、それ以外はJSONにして送る
async function api(method, path, body) {
  let res;
  const isBlob = body instanceof Blob;
  const isRaw = typeof body === "string";
  try {
    res = await fetch(path, {
      method,
      headers: body ? { "Content-Type": isBlob ? "image/jpeg" : "application/json" } : {},
      body: body ? (isBlob || isRaw ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error("サーバーに接続できません");
  }
  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch {
    // 本文なし・JSONでない場合は下でステータスを使う
  }
  if (!res.ok) throw new Error((data && data.error) || "HTTP " + res.status);
  return data;
}

// 画像を長辺800px以下のJPEGにする。透過部分は白で塗る
async function toJpeg(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = url;
    await img.decode();
  } catch {
    throw new Error("画像を読み込めませんでした");
  } finally {
    URL.revokeObjectURL(url);
  }
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("画像を変換できませんでした");
  return blob;
}

// ページの先頭から下へスクロールしているときだけボタンを出し、押すと先頭へ戻す。
// signal(SPAの画面では ctx.signal)を渡すと、それが中断されたときに window に付けたリスナーを外す
function setupScrollTop(button, signal) {
  const update = () => { button.hidden = window.scrollY <= 0; };
  update();
  window.addEventListener("scroll", update, { passive: true, signal });
  window.addEventListener("pageshow", update, { signal });
  button.addEventListener("click", () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
}

// 画面の下端中央に文言を約3秒出す。続けて呼ぶと文言を差し替えて数え直す
const TOAST_MS = 3000;
let toastTimer = 0;
function showToast(element, message) {
  clearTimeout(toastTimer);
  element.textContent = message;
  toastTimer = setTimeout(() => { element.textContent = ""; }, TOAST_MS);
}

// 閲覧表示で出す数量の文字列。nullならnull。
// 1より小さく、1/2・1/3・1/4・1/8のどれかとの差が0.02以内なら半角の「1/3」の形にする(4つの分数は0.04以上離れているので、当たるのは高々1つ)。
// それ以外は、roundが数ならその小数桁(集計は2)に、trueなら小数第1位に四捨五入、falseなら値のまま。
// 分数かどうかは丸める前の値で決める(丸めると1/4が0.3で1/3と、1/8が0.1で見分けられないため)
const SHOWN_FRACTION_DENOMINATORS = [2, 3, 4, 8];
function quantityText(quantity, round) {
  if (quantity === null) return null;
  if (quantity < 1) {
    // 1e-9は浮動小数の誤差の分(0.27 - 0.25がわずかに0.02を超えるため)
    const d = SHOWN_FRACTION_DENOMINATORS.find((d) => Math.abs(quantity - 1 / d) <= 0.02 + 1e-9);
    if (d !== undefined) return "1/" + d;
  }
  if (!round) return String(quantity);
  const scale = round === true ? 10 : 10 ** round;
  return String(Math.round(quantity * scale) / scale);
}

// 書式に数量(数、または quantityText の文字列)を当てはめて量の文字列に戻す。数量がnullなら書式のまま
function formatAmount(format, quantity) {
  return quantity === null ? format : format.replace("{0}", () => String(quantity));
}

// ボタンの直下に置く。alignが"left"ならボタンの左端に、それ以外は右端にそろえる。文書の座標なのでページと一緒にスクロールする
function placeMenu(menu, anchor, align = "right") {
  const rect = anchor.getBoundingClientRect();
  const margin = parseFloat(getComputedStyle(document.documentElement).fontSize);
  menu.style.top = rect.bottom + window.scrollY + "px";
  const left = align === "left" ? rect.left : rect.right - menu.offsetWidth;
  menu.style.left = Math.max(margin, left + window.scrollX) + "px";
}

// 上部の行のメニューボタンと、その下に開くメニュー。一覧・献立・集計・クイックサマリ・在庫と詳細の抽出で共用。alignはplaceMenuと同じ。
// signal(SPAの画面では ctx.signal)を渡すと、それが中断されたときに window に付けたリスナーを外す
function setupMainMenu(button, menu, align = "right", signal) {
  button.addEventListener("click", () => {
    menu.showModal();
    placeMenu(menu, button, align);
    menu.querySelector("a, button").focus();
  });
  onOutsideTap(menu, () => menu.close());
  // 移る前に閉じる。開いたままだと、戻るでキャッシュから復元したときにメニューが開いて出る
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) menu.close();
  });
  window.addEventListener("resize", () => {
    if (menu.open) placeMenu(menu, button, align);
  }, { signal });
}

// 画面切り替えのリンク。今いる画面のリンクは押しても移らない(一覧の絞り込みを消さない)
function setupPageNav(nav) {
  nav.addEventListener("click", (e) => {
    if (e.target.closest('a[aria-current="page"]')) e.preventDefault();
  });
}

// 献立の期間。端末のlocalStorageに覚える
const PERIOD_KEY = "kondate.plans.period";
const DEFAULT_DAYS = 7;
const MIN_DAYS = 1;
const MAX_DAYS = 31;
const WEEKDAYS = "日月火水木金土";

function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function toIsoDate(date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + mm + "-" + dd;
}

function parseIsoDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

function formatDay(date) {
  return (date.getMonth() + 1) + "/" + date.getDate() + "(" + WEEKDAYS[date.getDay()] + ")";
}

function isValidDays(n) {
  return Number.isInteger(n) && n >= MIN_DAYS && n <= MAX_DAYS;
}

// 覚えた期間。読めないときは今日から既定の日数
function loadPeriod() {
  const today = new Date();
  let start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let days = DEFAULT_DAYS;
  try {
    const saved = JSON.parse(localStorage.getItem(PERIOD_KEY));
    const savedStart = saved && typeof saved.start === "string" ? parseIsoDate(saved.start) : null;
    if (savedStart && isValidDays(saved.days)) {
      start = savedStart;
      days = saved.days;
    }
  } catch {
    // 読めないときは既定の期間のまま
  }
  return { start, days };
}

function savePeriod(start, days) {
  try {
    localStorage.setItem(PERIOD_KEY, JSON.stringify({ start: toIsoDate(start), days }));
  } catch {
    // 保存できなくても画面は使える
  }
}

// 期間選択UI。groupは期間の枠で、中の部品はクラスで探す(common.jsは画面の要素IDを参照しない)。
// 利用者の操作で期間が変わったとき、保存と枠の表示の更新の後にonChangeを呼ぶ。
// 期間に端末の今日が無いときは今日に近付く方の矢印を、あるときは中央の部分を強調する(期間を変えたとき・画面に戻ったときに判定し直す)。
// period() は今の期間、reload() は覚えた期間の読み直し(変わったらtrue。onChangeは呼ばない)。
// signal(SPAの画面では ctx.signal)を渡すと、それが中断されたときに document・window に付けたリスナーを外す
function setupPeriodPicker(group, onChange, signal) {
  const prev = group.querySelector(".period-prev");
  const next = group.querySelector(".period-next");
  const startButton = group.querySelector(".period-start");
  const startInput = group.querySelector(".period-start-input");
  const daysButton = group.querySelector(".period-days");
  const daysInput = group.querySelector(".period-days-input");
  let { start, days } = loadPeriod();
  let editingDays = false;
  // 「(今日はこちら)」を足す前の名前。HTMLに書いた名前を元にする
  const prevLabel = prev.getAttribute("aria-label");
  const nextLabel = next.getAttribute("aria-label");
  const text = group.querySelector(".period-text");
  const groupLabel = group.getAttribute("aria-label");

  // 今日に近付く方の矢印なら強調し、読み上げ名とtitleに「(今日はこちら)」を足す。そうでなければ元に戻す
  function setTowardToday(button, label, on) {
    const name = on ? label + "(今日はこちら)" : label;
    button.classList.toggle("period-toward-today", on);
    button.setAttribute("aria-label", name);
    button.title = name;
  }

  // 期間に端末の今日が無いときは今日のある側の矢印を、あるときは中央の部分を強調する(日付はYYYY-MM-DDの文字列で比べる)
  function markToday() {
    const today = toIsoDate(new Date());
    const before = today < toIsoDate(start);
    const after = today > toIsoDate(addDays(start, days - 1));
    setTowardToday(prev, prevLabel, before);
    setTowardToday(next, nextLabel, after);
    const includes = !before && !after;
    text.classList.toggle("period-includes-today", includes);
    group.setAttribute("aria-label", includes ? groupLabel + "(今日を含む)" : groupLabel);
  }

  function render() {
    startButton.textContent = formatDay(start);
    startButton.setAttribute("aria-label", "開始日: " + formatDay(start));
    daysButton.textContent = String(days);
    daysButton.setAttribute("aria-label", "日数: " + days + "日間");
    // 欄を直接押されたときに今の開始日から選べるよう、表示のたびにそろえる
    startInput.value = toIsoDate(start);
    markToday();
  }

  function changed() {
    savePeriod(start, days);
    render();
    onChange();
  }

  function endDaysEdit(commit) {
    if (!editingDays) return;
    editingDays = false;
    let didChange = false;
    if (commit) {
      const n = Number(daysInput.value);
      if (daysInput.value.trim() !== "" && isValidDays(n) && n !== days) {
        days = n;
        didChange = true;
      }
    }
    daysInput.hidden = true;
    daysButton.hidden = false;
    if (didChange) changed();
  }

  prev.addEventListener("click", () => {
    start = addDays(start, -days);
    changed();
  });
  next.addEventListener("click", () => {
    start = addDays(start, days);
    changed();
  });

  // 欄が前面にあり、タップやマウスは欄が直接受ける。ボタンのclickはキーボード操作のとき
  startButton.addEventListener("click", () => {
    if (typeof startInput.showPicker === "function") {
      try {
        startInput.showPicker();
        return;
      } catch {
        // 開けないときはフォーカスだけ
      }
    }
    startInput.focus();
  });
  // PCのブラウザには、欄を押しても日付選択を開かないものがあるため
  startInput.addEventListener("click", () => {
    if (typeof startInput.showPicker !== "function") return;
    try {
      startInput.showPicker();
    } catch {
      // ブラウザが自分で開いた場合などは何もしない
    }
  });
  startInput.addEventListener("change", () => {
    const date = startInput.value ? parseIsoDate(startInput.value) : null;
    if (!date) {
      startInput.value = toIsoDate(start);
      return;
    }
    start = date;
    changed();
  });

  daysButton.addEventListener("click", () => {
    editingDays = true;
    daysButton.hidden = true;
    daysInput.hidden = false;
    daysInput.value = String(days);
    daysInput.focus();
    daysInput.select();
  });
  daysInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      endDaysEdit(true);
      daysButton.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      endDaysEdit(false);
      daysButton.focus();
    }
  });
  daysInput.addEventListener("blur", () => endDaysEdit(true));

  // 開いたまま日付をまたいでも今日の向きを合わせ直す(タブやアプリから戻ったとき・戻るでキャッシュから復元されたとき)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") markToday();
  }, { signal });
  window.addEventListener("pageshow", markToday, { signal });

  render();
  return {
    period: () => ({ start, days }),
    reload() {
      endDaysEdit(false);
      const saved = loadPeriod();
      if (toIsoDate(saved.start) === toIsoDate(start) && saved.days === days) return false;
      ({ start, days } = saved);
      render();
      return true;
    },
  };
}

// 画面中央のダイアログ(ボタンの下に開く .menu 以外の <dialog>)を開いているか。base.css の背後のスクロール止めと同じ条件
function centerDialogOpen() {
  return document.querySelector("dialog[open]:not(.menu)") !== null;
}

// ダイアログ自身(外側)で pointerdown と click の両方が起きたときだけ外側タップとみなす
function onOutsideTap(dialog, handler) {
  let downOnDialog = false;
  dialog.addEventListener("pointerdown", (e) => {
    downOnDialog = e.target === dialog;
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog && downOnDialog) handler();
    downOnDialog = false;
  });
}

// ドラッグ中に表示領域の上端・下端へ近づけたとき、近いほど速くスクロールさせるためのpx数(上は負)
const AUTO_SCROLL_EDGE = 48;
const AUTO_SCROLL_MAX = 12;

function autoScrollSpeed(clientY) {
  if (clientY < AUTO_SCROLL_EDGE) return -AUTO_SCROLL_MAX * Math.min(1, (AUTO_SCROLL_EDGE - clientY) / AUTO_SCROLL_EDGE);
  if (clientY > window.innerHeight - AUTO_SCROLL_EDGE) return AUTO_SCROLL_MAX * Math.min(1, (clientY - (window.innerHeight - AUTO_SCROLL_EDGE)) / AUTO_SCROLL_EDGE);
  return 0;
}

// 平均換算量の元(集計と、詳細の追加した材料を置く位置の判定で共用)。全レシピの材料のうち、同じ材料名(完全一致)で量と参考量の両方に0でない数があり、書式が違う行から、
// 単位の組(向きは問わない)ごとに行ごとの比を集める。比は「小さい方の書式1あたりの大きい方の書式の数」(人数の倍率は比に影響しないので掛けない)。
// 戻り値は Map<材料名, Map<組のキー, { sum, count }>>
function buildConversions(recipes) {
  const conversions = new Map();
  for (const recipe of recipes) {
    for (const i of recipe.ingredients) {
      if (!i.quantity || !i.reference_quantity || i.format === i.reference_format) continue;
      const aIsQuantity = i.format < i.reference_format;
      const a = aIsQuantity ? i.format : i.reference_format;
      const b = aIsQuantity ? i.reference_format : i.format;
      const ratio = aIsQuantity ? i.reference_quantity / i.quantity : i.quantity / i.reference_quantity;
      let pairs = conversions.get(i.name);
      if (!pairs) {
        pairs = new Map();
        conversions.set(i.name, pairs);
      }
      const key = a + "\u0000" + b;
      const pair = pairs.get(key) || { sum: 0, count: 0 };
      pair.sum += ratio;
      pair.count++;
      pairs.set(key, pair);
    }
  }
  return conversions;
}

// 1 from を to に換算したときの倍率。直接の組が無ければ null。逆向きは平均の逆数を使う
function conversionRatio(pairs, from, to) {
  if (!pairs) return null;
  const fromIsA = from < to;
  const pair = pairs.get(fromIsA ? from + "\u0000" + to : to + "\u0000" + from);
  if (!pair) return null;
  const avg = pair.sum / pair.count;
  return fromIsA ? avg : 1 / avg;
}
