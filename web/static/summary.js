"use strict";
// 集計。見出しの下に、献立と同じ期間選択UI(端末に覚えた期間を献立と共用)と、その期間の献立の材料の合計を置く。
// 材料名ごとに1行にまとめ、量と参考量の単位を切り替えて合計できる(切り替えた単位はDBに材料名ごとに保存する)。表示中の単位で書かれていない値は、全レシピの材料から求めた平均換算量で換算して合計に入れ、換算できない値は合計から除いて警告を出す

const amountCollator = new Intl.Collator("ja");
const MEAL_LABELS = { breakfast: "朝", lunch: "昼", dinner: "夜" };
let loadSeq = 0;
let periodDays = 1;
let adjusting = false;

function compareText(a, b) {
  return amountCollator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
}

let currentGroups = [];

// 単位はDBに保存するようにしたので、端末に残った古い単位の記憶を消す
try {
  localStorage.removeItem("kondate.summary.units");
} catch {
  // 消せなくても画面は使える
}

// 平均換算量の元。全レシピの材料のうち、同じ材料名(完全一致)で量と参考量の両方に0でない数があり、書式が違う行から、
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

// 期間内の献立の材料を、名前(完全一致)ごとにまとめる。量にも参考量にも数が無い行は足せないので入れない。
// 単位は、行の量と参考量のうち数のある書式。書かれた数の多い順、同じなら量に書かれた数の多い順、それでも同じなら書式の順に並べる
// (同じ行の同じ単位は1回、毎日の行も1回と数える)
// savedUnits は DBに保存した単位 Map<材料名, 書式>
function collectIngredients(plans, recipesById, days, conversions, savedUnits) {
  const groups = new Map();
  for (const plan of plans) {
    if (plan.recipe_id === null || plan.meal === "candidate") continue;
    const recipe = recipesById.get(plan.recipe_id);
    if (!recipe) continue;
    const times = plan.date === null ? days : 1;
    const ratio = plan.servings !== null && recipe.servings >= 1 ? plan.servings / recipe.servings : 1;
    const factor = ratio * times;
    for (const i of recipe.ingredients) {
      if (i.quantity === null && i.reference_quantity === null) continue;
      let group = groups.get(i.name);
      if (!group) {
        group = { name: i.name, rows: [], counts: new Map(), units: [], unit: "", amounts: null, conversions: conversions.get(i.name) };
        groups.set(i.name, group);
      }
      group.rows.push({ plan, recipe, factor, quantity: i.quantity, format: i.format, refQuantity: i.reference_quantity, refFormat: i.reference_format });
      if (i.quantity !== null) {
        const c = group.counts.get(i.format) || { all: 0, quantity: 0, format: i.format };
        c.all++;
        c.quantity++;
        group.counts.set(i.format, c);
      }
      if (i.reference_quantity !== null && !(i.quantity !== null && i.format === i.reference_format)) {
        const c = group.counts.get(i.reference_format) || { all: 0, quantity: 0, format: i.reference_format };
        c.all++;
        group.counts.set(i.reference_format, c);
      }
    }
  }
  const result = [...groups.values()].sort((a, b) => compareText(a.name, b.name));
  for (const group of result) {
    group.units = [...group.counts.values()]
      .sort((a, b) => b.all - a.all || b.quantity - a.quantity || compareText(a.format, b.format))
      .map((c) => c.format);
    const saved = savedUnits.get(group.name);
    group.unit = group.units.includes(saved) ? saved : group.units[0];
    group.amounts = computeAmounts(group);
  }
  return result;
}

// 表示中の単位での合計。量がその単位ならそれ、そうでなく参考量がその単位なら参考量を使う。
// どちらでもない値は平均換算量で換算する(まず量の単位からの組、無ければ参考量の単位からの組)。どちらの組も無い値は除く。
// 合計は丸めずに返す(行ごとに丸めると誤差が積み重なる)。
// entries は内訳(献立の行ごと)。除いた値は元の量のまま書式ごとに持つ
function computeAmounts(group) {
  let total = 0;
  let excluded = false;
  const entries = new Map();
  for (const row of group.rows) {
    const entry = entries.get(row.plan.id) || { plan: row.plan, recipe: row.recipe, included: 0, hasIncluded: false, excluded: new Map() };
    entries.set(row.plan.id, entry);
    if (row.quantity !== null && row.format === group.unit) {
      entry.included += row.quantity * row.factor;
      entry.hasIncluded = true;
    } else if (row.refQuantity !== null && row.refFormat === group.unit) {
      entry.included += row.refQuantity * row.factor;
      entry.hasIncluded = true;
    } else {
      const fromQuantity = row.quantity !== null ? conversionRatio(group.conversions, row.format, group.unit) : null;
      const fromRef = fromQuantity === null && row.refQuantity !== null ? conversionRatio(group.conversions, row.refFormat, group.unit) : null;
      if (fromQuantity !== null) {
        entry.included += row.quantity * fromQuantity * row.factor;
        entry.hasIncluded = true;
      } else if (fromRef !== null) {
        entry.included += row.refQuantity * fromRef * row.factor;
        entry.hasIncluded = true;
      } else {
        const [q, f] = row.quantity !== null ? [row.quantity, row.format] : [row.refQuantity, row.refFormat];
        entry.excluded.set(f, (entry.excluded.get(f) || 0) + q * row.factor);
        excluded = true;
      }
    }
  }
  for (const entry of entries.values()) total += entry.included;
  return { total, entries, excluded };
}

function createWarningIcon() {
  const icon = document.createElement("i");
  icon.className = "ti ti-alert-triangle amount-warning";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", "換算できない量を除いています");
  icon.title = "換算できない量を除いています";
  return icon;
}

function renderAmount(td, group) {
  const { total, excluded } = group.amounts;
  td.replaceChildren();
  if (excluded) td.appendChild(createWarningIcon());
  td.appendChild(document.createTextNode(formatAmount(group.unit, quantityText(total, true))));
}

function updateWarning() {
  $("summary-warning").hidden = !currentGroups.some((g) => g.amounts.excluded);
}

async function loadSummary() {
  const seq = ++loadSeq;
  const { start, days } = periodPicker.period();
  periodDays = days;
  const from = toIsoDate(start);
  const to = toIsoDate(addDays(start, days - 1));
  const [recipesRes, plansRes, settingsRes] = await Promise.allSettled([
    api("GET", "/api/recipes"),
    api("GET", "/api/plans?from=" + from + "&to=" + to),
    api("GET", "/api/ingredient-settings"),
  ]);
  if (seq !== loadSeq) return;

  const table = $("summary-table");
  const body = table.querySelector("tbody");
  body.replaceChildren();
  table.hidden = true;
  $("summary-empty").hidden = true;
  currentGroups = [];
  updateWarning();
  const failed = [plansRes, recipesRes, settingsRes].find((res) => res.status === "rejected");
  if (failed) {
    $("summary-error").textContent = "集計を読み込めませんでした: " + failed.reason.message;
    return;
  }
  $("summary-error").textContent = "";

  const savedUnits = new Map();
  for (const setting of settingsRes.value) {
    if (typeof setting.unit === "string") savedUnits.set(setting.name, setting.unit);
  }
  const recipesById = new Map(recipesRes.value.map((r) => [r.id, r]));
  const groups = collectIngredients(plansRes.value, recipesById, days, buildConversions(recipesRes.value), savedUnits);
  if (groups.length === 0) {
    $("summary-empty").hidden = false;
    return;
  }
  currentGroups = groups;
  updateWarning();
  renderTable();
  table.hidden = false;
}

// 調整モードのときだけ単位を切り替える列(セルごと)を出す
function renderTable() {
  const body = $("summary-table").querySelector("tbody");
  body.replaceChildren();
  for (const s of currentGroups) {
    const tr = document.createElement("tr");
    const nameCell = document.createElement("td");
    nameCell.textContent = s.name;
    const amountCell = document.createElement("td");
    renderAmount(amountCell, s);
    tr.append(nameCell, amountCell);

    if (adjusting) {
      const unitCell = document.createElement("td");
      unitCell.className = "unit-cell";
      if (s.units.length >= 2) {
        const unitButton = document.createElement("button");
        unitButton.type = "button";
        unitButton.className = "icon-only unit-button";
        const unitLabel = "「" + s.name + "」の単位を切り替える";
        unitButton.title = unitLabel;
        unitButton.setAttribute("aria-label", unitLabel);
        const unitIcon = document.createElement("i");
        unitIcon.className = "ti ti-repeat";
        unitIcon.setAttribute("aria-hidden", "true");
        unitButton.appendChild(unitIcon);
        unitButton.addEventListener("click", async () => {
          // 保存の応答を待つ間は押しても何もしない(続けて送った要求の届く順が入れ替わるのを防ぐ)
          if (s.savingUnit) return;
          $("summary-error").textContent = "";
          const prev = s.unit;
          const applyUnit = (unit) => {
            s.unit = unit;
            s.amounts = computeAmounts(s);
            renderAmount(amountCell, s);
            updateWarning();
          };
          applyUnit(s.units[(s.units.indexOf(prev) + 1) % s.units.length]);
          s.savingUnit = true;
          try {
            await api("PUT", "/api/ingredient-settings/unit", { name: s.name, unit: s.unit });
          } catch (err) {
            applyUnit(prev);
            $("summary-error").textContent = "単位を保存できませんでした: " + err.message;
          } finally {
            s.savingUnit = false;
          }
        });
        unitCell.appendChild(unitButton);
      }
      tr.appendChild(unitCell);
    }

    const cell = document.createElement("td");
    cell.className = "breakdown-cell";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-only breakdown-button";
    button.setAttribute("aria-haspopup", "dialog");
    const label = "「" + s.name + "」の内訳";
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.className = "ti ti-info-circle";
    icon.setAttribute("aria-hidden", "true");
    button.appendChild(icon);
    button.addEventListener("click", () => openBreakdown(s));
    cell.appendChild(button);
    tr.appendChild(cell);
    body.appendChild(tr);
  }
}

function createBreakdownItem(entry, amountText, warn) {
  const { plan, recipe } = entry;
  const li = document.createElement("li");
  const link = document.createElement("a");
  link.className = "breakdown-link";
  link.href = "recipe.html?plan_id=" + plan.id;
  link.title = recipe.name;
  if (recipe.image_url) {
    const img = document.createElement("img");
    img.className = "breakdown-thumb";
    img.src = recipe.image_url;
    img.alt = "";
    img.loading = "lazy";
    link.appendChild(img);
  } else {
    const placeholder = document.createElement("span");
    placeholder.className = "breakdown-thumb breakdown-thumb-placeholder";
    const icon = document.createElement("i");
    icon.className = "ti ti-bowl-spoon";
    icon.setAttribute("aria-hidden", "true");
    placeholder.appendChild(icon);
    link.appendChild(placeholder);
  }
  const text = document.createElement("span");
  text.className = "breakdown-text";
  const name = document.createElement("span");
  name.className = "breakdown-name";
  name.textContent = recipe.name;
  const when = document.createElement("span");
  when.className = "breakdown-when";
  when.textContent = plan.date === null ? "毎日 ×" + periodDays + "日" : formatDay(parseIsoDate(plan.date)) + " " + MEAL_LABELS[plan.meal];
  text.append(name, when);
  const amount = document.createElement("span");
  amount.className = "breakdown-amount";
  if (warn) amount.appendChild(createWarningIcon());
  amount.appendChild(document.createTextNode(amountText));
  link.append(text, amount);
  li.appendChild(link);
  return li;
}

// 合計に入れた分、除いた分(書式ごと)の順に「、」でつなぐ
function openBreakdown(group) {
  $("breakdown-dialog-title").textContent = "「" + group.name + "」の内訳";
  const items = [];
  for (const entry of group.amounts.entries.values()) {
    const parts = [];
    if (entry.hasIncluded) parts.push(formatAmount(group.unit, quantityText(entry.included, true)));
    for (const [format, quantity] of entry.excluded) parts.push(formatAmount(format, quantityText(quantity, true)));
    items.push(createBreakdownItem(entry, parts.join("、"), entry.excluded.size > 0));
  }
  $("breakdown-list").replaceChildren(...items);
  $("breakdown-dialog").showModal();
}

setupPageNav($("page-nav"));
setupMainMenu($("menu-button"), $("main-menu"));
const breakdownDialog = $("breakdown-dialog");
$("breakdown-dialog-close").addEventListener("click", () => breakdownDialog.close());
onOutsideTap(breakdownDialog, () => breakdownDialog.close());
// 詳細へ移る前に閉じる(戻るで復元されたとき、古い内訳が開いたまま出ないようにする)
breakdownDialog.addEventListener("click", (e) => {
  if (e.target.closest("a")) breakdownDialog.close();
});
const adjustButton = $("adjust-button");
function setAdjusting(on) {
  adjusting = on;
  adjustButton.setAttribute("aria-pressed", String(on));
  renderTable();
}
adjustButton.addEventListener("click", () => setAdjusting(!adjusting));
const periodPicker = setupPeriodPicker($("period-range"), loadSummary);
loadSummary();
// 戻るでキャッシュから復元されたとき、献立で変えた期間と、献立・詳細で変えた中身を反映する
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    setAdjusting(false);
    periodPicker.reload();
    loadSummary();
  }
});
