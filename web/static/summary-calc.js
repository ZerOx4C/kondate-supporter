// 集計の計算(画面の描画に関わらない部分)。集計の画面(pages/summary.js)と、集計と同じ求め方で在庫との差分を使う画面が import する ES module。
// 範囲の読み込み(loadRange)、献立の行の材料(planIngredients)、材料名ごとの合計(collectIngredients・computeAmounts)、在庫との差分(computeDiff)、余っている材料の名前(surplusNames)を置く。
// common.js のグローバル(api・parseIsoDate・conversionRatio・buildConversions)を使う

const amountCollator = new Intl.Collator("ja");

function compareText(a, b) {
  return amountCollator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
}

// 献立の行の材料。レシピの材料から削除状態の組(同じ名前の中で並び順の何番目か)を除き、追加した材料を後ろに足す。
// 番号は量・参考量に数の無い行も含めて数える(plan-edit.js の材料のダイアログと同じ数え方)。レシピに無い組は当たる行が無いので無視する
export function planIngredients(plan, recipe) {
  const changes = plan.ingredient_changes;
  const removed = new Set(changes.removed.map((r) => r.name + "\u0000" + r.occurrence));
  const seen = new Map();
  const result = [];
  for (const i of recipe.ingredients) {
    const occurrence = seen.get(i.name) ?? 0;
    seen.set(i.name, occurrence + 1);
    if (!removed.has(i.name + "\u0000" + occurrence)) result.push({ ingredient: i, added: false });
  }
  for (const i of changes.added) result.push({ ingredient: i, added: true });
  return result;
}

// 材料の変更を反映した後の材料が1つも無い献立の行(候補・メモを除く)を、献立APIの順のまま集める。「適量」だけの材料は行があるので入れない
export function collectUnsetPlans(plans, recipesById) {
  const entries = [];
  for (const plan of plans) {
    if (plan.recipe_id === null || plan.meal === "candidate") continue;
    const recipe = recipesById.get(plan.recipe_id);
    if (recipe && planIngredients(plan, recipe).length === 0) entries.push({ plan, recipe });
  }
  return entries;
}

// 表示順は保存した値の昇順、同じ値どうしは材料名の順
export function compareGroups(a, b) {
  return a.sortOrder - b.sortOrder || compareText(a.name, b.name);
}

// 範囲内の献立の材料を、名前(完全一致)ごとにまとめる。量にも参考量にも数が無い行は足せないので入れない。
// 単位は、行の量と参考量のうち数のある書式。書かれた数の多い順、同じなら量に書かれた数の多い順、それでも同じなら書式の順に並べる
// (同じ行の同じ単位は1回、毎日の行も1回と数える)
// settingsByName は DBに保存した設定 Map<材料名, { unit, sort_order, hidden }>
// メモの行は設定した材料だけを、追加した材料と同じく人数の倍率を掛けずに足す(recipe は null)
export function collectIngredients(plans, recipesById, days, conversions, settingsByName) {
  const groups = new Map();
  for (const plan of plans) {
    if (plan.meal === "candidate") continue;
    let recipe = null;
    let ingredients;
    if (plan.recipe_id !== null) {
      recipe = recipesById.get(plan.recipe_id);
      if (!recipe) continue;
      ingredients = planIngredients(plan, recipe);
    } else if (plan.memo !== null) {
      ingredients = plan.ingredient_changes.added.map((i) => ({ ingredient: i, added: true }));
    } else {
      continue;
    }
    const times = plan.date === null ? days : 1;
    const ratio = recipe && plan.servings !== null && recipe.servings > 0 ? plan.servings / recipe.servings : 1;
    for (const { ingredient: i, added } of ingredients) {
      if (i.quantity === null && i.reference_quantity === null) continue;
      // 追加した材料は書いたとおりの量なので、人数の倍率は掛けない(毎日の行の日数だけ掛ける)
      const factor = added ? times : ratio * times;
      let group = groups.get(i.name);
      if (!group) {
        const setting = settingsByName.get(i.name);
        group = { name: i.name, rows: [], counts: new Map(), units: [], unit: "", amounts: null, conversions: conversions.get(i.name), sortOrder: setting ? setting.sort_order : 0, hidden: setting ? setting.hidden === true : false, row: null };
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
  const result = [...groups.values()].sort(compareGroups);
  for (const group of result) {
    group.units = [...group.counts.values()]
      .sort((a, b) => b.all - a.all || b.quantity - a.quantity || compareText(a.format, b.format))
      .map((c) => c.format);
    const setting = settingsByName.get(group.name);
    const saved = setting && typeof setting.unit === "string" ? setting.unit : undefined;
    group.unit = group.units.includes(saved) ? saved : group.units[0];
    group.amounts = computeAmounts(group);
  }
  return result;
}

// 表示中の単位での合計。量がその単位ならそれ、そうでなく参考量がその単位なら参考量を使う。
// どちらでもない値は平均換算量で換算する(まず量の単位からの組、無ければ参考量の単位からの組)。どちらの組も無い値は除く。
// 合計は丸めずに返す(行ごとに丸めると誤差が積み重なる)。
// entries は内訳(献立の行ごと)。除いた値は元の量のまま書式ごとに持つ
export function computeAmounts(group) {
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

// 在庫との差分(在庫 - 合計)を表示中の単位で、丸める前の値で求める。在庫に無い材料は在庫0とみなす。
// 在庫に数が無いときと、在庫の書式を表示中の単位へ換算できないときは警告にする
export function computeDiff(group, inventoryByName) {
  const stock = inventoryByName.get(group.name);
  if (!stock) return { kind: "value", value: -group.amounts.total };
  if (stock.quantity === null) return { kind: "warn", label: "在庫の量に数がありません" };
  let amount = stock.quantity;
  if (stock.format !== group.unit) {
    const ratio = conversionRatio(group.conversions, stock.format, group.unit);
    if (ratio === null) return { kind: "warn", label: "在庫を表示中の単位へ換算できません" };
    amount *= ratio;
  }
  return { kind: "value", value: amount - group.amounts.total };
}

export const RANGE_MISSING = "「ここで在庫確認」と「ここまで買い物」を献立に置いてください";
export const RANGE_REVERSED = "「ここまで買い物」が「ここで在庫確認」より前にあります";

// 目印を読み、両方あれば在庫確認の日付から買い物の日付までの献立を読む。
// 返すのは { message } (範囲が決まらない)か { plans, days } (範囲内の行と毎日の日数)
export async function loadRange() {
  const markers = await api("GET", "/api/plan-markers");
  const inv = markers.inventory;
  const shop = markers.shopping;
  if (!inv || !shop) return { message: RANGE_MISSING };
  // 日付が逆なら献立を読むまでもない(from > to の要求も送らない)
  if (shop.date < inv.date) return { message: RANGE_REVERSED };
  const plans = await api("GET", "/api/plans?from=" + inv.date + "&to=" + shop.date);
  // 同じ帯の中の前後は並び順でしか決まらないので、献立APIの順(日付順→朝・昼・夜→並び順)の位置で比べる
  const invIndex = plans.findIndex((p) => p.id === inv.id);
  const shopIndex = plans.findIndex((p) => p.id === shop.id);
  // 目印を読んでから献立を読むまでに動かされたときは、置かれていないものとして扱う
  if (invIndex < 0 || shopIndex < 0) return { message: RANGE_MISSING };
  if (shopIndex < invIndex) return { message: RANGE_REVERSED };
  const inRange = plans.filter((p, i) => p.date === null ? p.meal !== "candidate" : i > invIndex && i < shopIndex);
  const days = Math.round((parseIsoDate(shop.date) - parseIsoDate(inv.date)) / 86400000) + 1;
  return { plans: inRange, days, inv, shop };
}

// 集計モードの表で「+」のバッジが付く材料(余っている材料)の名前の集合。renderDiff と同じ判定:
// 非表示でなく、差分が数値で、絶対値を小数2桁へ四捨五入して0より大きく、正のもの。範囲が決まらないときは空
// groups は collectIngredients の結果、inventoryByName は材料名から在庫の1件を引く Map
export function surplusNamesOf(groups, inventoryByName) {
  const names = new Set();
  for (const group of groups) {
    if (group.hidden) continue;
    const diff = computeDiff(group, inventoryByName);
    if (diff.kind === "value" && diff.value > 0 && Math.round(diff.value * 100) > 0) names.add(group.name);
  }
  return names;
}

// APIから範囲・レシピ・材料の設定・在庫を読み、余っている材料の名前の集合を返す。範囲が決まらないときは空
export async function loadSurplusNames() {
  const [recipes, range, settings, inventory] = await Promise.all([
    api("GET", "/api/recipes"),
    loadRange(),
    api("GET", "/api/ingredient-settings"),
    api("GET", "/api/inventory"),
  ]);
  if (range.message) return new Set();
  const settingsByName = new Map(settings.map((s) => [s.name, s]));
  const recipesById = new Map(recipes.map((r) => [r.id, r]));
  const groups = collectIngredients(range.plans, recipesById, range.days, buildConversions(recipes), settingsByName);
  return surplusNamesOf(groups, new Map(inventory.map((i) => [i.name, i])));
}
