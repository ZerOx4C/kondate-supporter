// レシピの詳細の画面(/recipe)

export const title = "レシピ";

export const css = `
.cooked { display: inline-flex; align-items: center; gap: 0.2rem; }
#cooked-button[aria-pressed="true"] { background: #ffe8c2; border-color: #e0a040; }
.title-row { display: flex; align-items: baseline; gap: 0.5rem; margin: 1rem 0 0.5rem; }
#view-name { flex: 1; min-width: 0; margin: 0; overflow-wrap: anywhere; }
.servings, .servings-field { flex: none; display: inline-flex; align-items: center; gap: 0.2rem; }
#view-servings.changed { color: #1e6b2e; background: #e3f4e3; padding: 0 0.3rem; border-radius: 4px; }
.name-row { display: flex; align-items: center; gap: 0.5rem; }
#edit-name { flex: 1; min-width: 0; }
#edit-servings { width: 4rem; text-align: center; }
#view-name, #view-ingredients, #view-bodies { -webkit-user-select: text; user-select: text; }
#view-ingredients del { color: #999; }
#view-ingredients ins { text-decoration: none; }
#view-ingredients tr.added td { background: #fff6bf; }
#view-bodies { margin: 1rem 0; }
.view-body { white-space: pre-wrap; }
.view-body + .view-body { margin-top: 1rem; }
.view-body a { overflow-wrap: anywhere; }
.view-body.has-image { display: flex; gap: 0.75rem; align-items: flex-start; }
.view-body-image { flex: none; width: calc(100% / 3); height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 8px; }
.view-body-text { flex: 1; min-width: 0; white-space: pre-wrap; }
.ingredient-row .body-text { flex: 1; min-width: 0; resize: none; overflow: hidden; }
.body-image { flex: 0 0 calc(100% / 3); padding: 0.25rem; box-sizing: border-box; }
.body-image-box { position: relative; width: 100%; aspect-ratio: 1; container-type: inline-size; }
.body-image-box .body-image-preview { position: absolute; inset: 0; }
.body-image-box .recipe-image { height: 100%; margin: 0; }
.body-image-box .paste-area { overflow: hidden; }
.body-image-box .paste-area span, .body-image-box .paste-area small { white-space: nowrap; }
.body-image-box .paste-area span, .body-image-box .paste-area small, .body-image-pick-text { display: none; }
.body-image-box button { position: absolute; background: rgba(255, 255, 255, 0.85); border: 1px solid #999; border-radius: 8px; }
.body-image-pick { left: 50%; top: 50%; transform: translate(-50%, -50%); }
.body-image-remove { right: 0.25rem; bottom: 0.25rem; }
@container (min-width: 10rem) {
  .body-image-box .paste-area span, .body-image-pick-text { display: inline; }
  .body-image-box .body-image-pick { top: auto; bottom: 1.5rem; transform: translateX(-50%); padding: 0 1rem; white-space: nowrap; }
}
@container (min-width: 11rem) {
  .body-image-box .paste-area small { display: inline; }
}
.recipe-image { display: block; width: 100%; height: 25vh; object-fit: cover; margin: 0.5rem 0; border-radius: 8px; }
#edit-mode { margin-top: 1rem; display: flex; flex-direction: column; gap: 1rem; }
#edit-error { margin: 0; }
.image-preview { position: relative; }
.image-preview .recipe-image { margin: 0; }
#remove-image-button { position: absolute; right: 0.5rem; bottom: 0.5rem; }
.no-image { position: relative; height: 10rem; }
.paste-area { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding-top: 1.5rem; box-sizing: border-box; border: 1px dashed #999; border-radius: 8px; color: #666; caret-color: transparent; cursor: text; }
.paste-area small { font-size: 0.8rem; }
.paste-area:focus { outline: 2px solid #4a90e2; outline-offset: 1px; }
.no-image-actions { position: absolute; left: 0; right: 0; bottom: 1.5rem; display: flex; justify-content: center; pointer-events: none; }
.no-image-actions button { pointer-events: auto; }
#view-tags { margin-bottom: 0.5rem; }
#view-tags a.tag { text-decoration: none; }
@media (hover: hover) { #view-tags a.tag:hover { background: #e0e0e0; } }
#view-tags a.tag:active { background: #e0e0e0; }
#edit-tags:not(:empty) { margin-top: 0.5rem; }
.tag-input-row { display: flex; gap: 0.5rem; }
.tag-input-row input { flex: 1; }
#collect-dialog-title { margin: 0 0 0.5rem; font-size: 1.1rem; }
.collect-candidates { list-style: none; margin: 0 0 1rem; padding: 0; max-height: 50vh; overflow-y: auto; }
.collect-candidates li + li { border-top: 1px solid #ddd; }
.collect-candidates label { display: flex; align-items: center; gap: 0.5rem; min-height: 44px; cursor: pointer; }
.collect-candidates input[type="checkbox"] { width: 1.25rem; height: 1.25rem; margin: 0; flex: none; }
.collect-name { flex: 1; overflow-wrap: anywhere; }
.collect-amount { text-align: right; overflow-wrap: break-word; }
`;

export const html = `
<header>
  <a id="back-link" class="button icon-only" href="/recipes" aria-label="一覧へ戻る" title="一覧へ戻る"><i class="ti ti-arrow-back" aria-hidden="true"></i></a>
  <button type="button" id="cancel-button" hidden><i class="ti ti-arrow-back-up" aria-hidden="true"></i>キャンセル</button>
  <div id="view-actions" class="actions" hidden>
    <button type="button" id="cooked-button" aria-pressed="false" aria-label="作った" title="作った"></button>
    <button type="button" id="candidate-button" class="icon-only"><i class="ti ti-calendar-plus" aria-hidden="true"></i></button>
    <button type="button" id="edit-button" class="icon-only" aria-label="編集" title="編集"><i class="ti ti-pencil" aria-hidden="true"></i></button>
    <button type="button" id="delete-button" class="danger"><i class="ti ti-trash" aria-hidden="true"></i>削除</button>
  </div>
  <div id="edit-actions" class="actions" hidden>
    <button type="submit" id="save-button" class="primary" form="edit-mode"><i class="ti ti-device-floppy" aria-hidden="true"></i>保存</button>
    <button type="button" id="extract-button" class="icon-only" aria-label="抽出" title="抽出"><i class="ti ti-text-scan-2" aria-hidden="true"></i></button>
  </div>
</header>
<main>
  <p class="error" id="load-error"></p>
  <section id="view-mode" hidden>
    <p class="error" id="view-error"></p>
    <div class="title-row">
      <h1 id="view-name"></h1>
      <span id="view-servings" class="servings" role="img" hidden><i class="ti ti-user" aria-hidden="true"></i><span></span></span>
    </div>
    <ul id="view-tags" class="tags" hidden></ul>
    <img id="view-image" class="recipe-image" alt="" hidden>
    <table id="view-ingredients" class="amount-table" aria-label="材料" hidden><tbody></tbody></table>
    <div id="view-bodies" hidden></div>
  </section>
  <form id="edit-mode" hidden>
    <p class="error" id="edit-error"></p>
    <div class="name-row">
      <input id="edit-name" type="text" placeholder="名前" aria-label="名前">
      <label class="servings-field" title="人数"><i class="ti ti-user" aria-hidden="true"></i><input id="edit-servings" type="text" inputmode="decimal" autocomplete="off" aria-label="人数"></label>
    </div>
    <div class="tag-field">
      <div class="tag-input-row">
        <input id="tag-input" type="text" list="tag-options" enterkeyhint="enter" autocomplete="off" placeholder="タグ" aria-label="追加するタグ">
        <button type="button" id="add-tag-button"><i class="ti ti-plus" aria-hidden="true"></i>追加</button>
      </div>
      <ul id="edit-tags" class="tags removable"></ul>
      <datalist id="tag-options"></datalist>
    </div>
    <div class="image-field">
      <div id="edit-preview" class="image-preview" hidden>
        <img id="edit-image" class="recipe-image" alt="">
        <button type="button" id="remove-image-button" class="icon-only" aria-label="画像を外す" title="画像を外す"><i class="ti ti-photo-off" aria-hidden="true"></i></button>
      </div>
      <div id="edit-no-image" class="no-image">
        <div id="paste-area" class="paste-area" contenteditable="true" inputmode="none" spellcheck="false" role="textbox" aria-label="画像をここに貼り付け"><span>画像なし</span><small>Ctrl+V・長押しで貼り付け</small></div>
        <div class="no-image-actions">
          <button type="button" id="pick-image-button"><i class="ti ti-photo" aria-hidden="true"></i>画像を選ぶ</button>
        </div>
      </div>
      <input type="file" id="image-input" accept="image/*" hidden>
    </div>
    <div class="ingredient-field" role="group" aria-label="材料">
      <ul id="edit-ingredients" class="ingredient-rows"></ul>
      <button type="button" id="add-ingredient-button" class="ingredient-add"><i class="ti ti-plus" aria-hidden="true"></i>材料を追加</button>
      <datalist id="ingredient-name-options"></datalist>
    </div>
    <div class="body-field" role="group" aria-label="本文">
      <ul id="edit-bodies" class="ingredient-rows"></ul>
      <button type="button" id="add-body-button" class="ingredient-add"><i class="ti ti-plus" aria-hidden="true"></i>本文を追加</button>
      <input type="file" id="body-image-input" accept="image/*" hidden>
    </div>
  </form>
</main>

<p id="toast" class="toast" role="status"></p>

<button type="button" id="scroll-top-button" class="icon-only scroll-top" aria-label="先頭へ戻る" title="先頭へ戻る" hidden><i class="ti ti-arrow-up" aria-hidden="true"></i></button>

<dialog id="extract-menu" class="menu" aria-label="抽出"><ul><li><button type="button" id="extract-servings-button">人数をタイトルから抽出する</button></li><li><button type="button" id="extract-ingredients-button">材料を本文から抽出する</button></li></ul></dialog>

<dialog id="confirm-dialog">
  <div class="dialog-inner">
    <p id="confirm-message"></p>
    <div class="actions">
      <button type="button" id="confirm-ok" class="danger"></button>
      <button type="button" id="confirm-cancel">キャンセル</button>
    </div>
  </div>
</dialog>

<dialog id="collect-dialog" aria-labelledby="collect-dialog-title">
  <div class="dialog-inner">
    <h2 id="collect-dialog-title">本文から抽出した材料</h2>
    <p id="collect-empty" hidden>本文に材料らしい行がありません</p>
    <ul id="collect-candidates" class="collect-candidates"></ul>
    <div class="actions">
      <button type="button" id="collect-ok"><i class="ti ti-plus" aria-hidden="true"></i>追加</button>
      <button type="button" id="collect-cancel">キャンセル</button>
    </div>
  </div>
</dialog>
`;

export function mount(ctx) {
  // 画面を離れた後に終わった通信・画像の変換は、続きの処理(画面への書き込み・URLの書き換え・移動)をしないよう、決着しないままにする。
  // 続きでは $() が次の画面の同じidの要素を拾ったり、次の画面のURLやタイトルを書き換えたりしてしまうため
  const pending = new Promise(() => {});
  const untilLeave = (promise) => promise.then(
    (value) => (ctx.signal.aborted ? pending : value),
    (err) => (ctx.signal.aborted ? pending : Promise.reject(err)),
  );
  const api = (...args) => untilLeave(window.api(...args));
  const toJpeg = (file) => untilLeave(window.toJpeg(file));

  const confirmDialog = $("confirm-dialog");
  const viewMode = $("view-mode");
  const editMode = $("edit-mode");

  let current = null; // 表示中のレシピ。新規作成中はnull
  let mode = "view";
  let snapshot = { name: "", bodies: [], servings: 0, tags: [], ingredients: [] };
  let editTags = []; // 編集中のタグ名
  let tagOptions = []; // タグ入力欄の候補(GET /api/tags)
  let busy = false;
  let cookedPressed = false; // このページで「作った」を押した状態。ページを読み込み直すと戻る
  let leaving = false; // 画面内で確認済みの遷移中。trueの間はbeforeunloadで確認しない
  let imageChange = null; // 編集中の画像の変更。null=変更なし / {blob,url}=新しい画像 / "remove"=外す

  // 献立の行から開いたときの、その行(?plan_id=)。それ以外はnull
  const planId = new URLSearchParams(location.search).get("plan_id");
  let plan = null;
  let conversionRecipes = []; // 平均換算量の元にする全レシピ(?plan_id= のときだけ読む)

  // 一覧・献立・集計・クイックサマリから来たときだけブラウザの戻るで戻る(一覧の絞り込み条件や集計の期間などをURLごと残すため)
  // ctx.from は、この履歴の項目へ最初に来たときの画面(タグの札で一覧へ移ってから戻ったとき・再読み込みでも変わらない)
  const cameFrom = { "/recipes": "list", "/plans.html": "plans", "/summary.html": "summary", "/quick-summary": "quick", "/": "quick" }[ctx.from] ?? null;

  // 戻り先。?plan_id= なら集計・クイックサマリから来たときはその画面、ほかは献立。?plan_id= が無ければ献立から来たときだけ献立、ほかは一覧
  const backTo = planId !== null
    ? (cameFrom === "summary" || cameFrom === "quick" ? cameFrom : "plans")
    : (cameFrom === "plans" ? "plans" : "list");
  const backHref = { list: "/recipes", plans: "/plans.html", summary: "/summary.html", quick: "/quick-summary" }[backTo];
  // 新しいタブで開いた詳細か(一覧・献立・集計・クイックサマリから来て、タブの履歴が1件のとき)。
  // タブの最初の履歴に印を残し、タグの札で一覧へ移ってから戻ったときや再読み込みでも同じに扱う
  const openedInTab = cameFrom !== null && (history.length === 1 || history.state?.openedInTab === true);
  // ルーターが履歴の項目に覚えた印(スクロール位置の鍵・来た画面)を消さないよう、今の state に足す
  if (openedInTab) history.replaceState({ ...history.state, openedInTab: true }, "");
  // 戻り先の画面から来たときだけ、ブラウザの戻ると同じに動かす(新しいタブには戻る先が無いので使わない)
  const backViaHistory = !openedInTab && backTo === cameFrom;

  if (openedInTab) {
    const link = $("back-link");
    link.href = backHref;
    link.setAttribute("aria-label", "閉じる");
    link.title = "閉じる";
    link.querySelector("i").className = "ti ti-x";
  } else if (backTo !== "list") {
    const label = { plans: "献立へ戻る", summary: "集計へ戻る", quick: "クイックサマリへ戻る" }[backTo];
    const link = $("back-link");
    link.href = backHref;
    link.setAttribute("aria-label", label);
    link.title = label;
  }

  function leaveBack(replace) {
    leaving = true;
    if (openedInTab) {
      window.close();
      if (window.closed) return;
      // タブを閉じられないブラウザでは、今の戻り先へ移る
    }
    if (backViaHistory) history.back();
    else ctx.navigate(backHref, { replace });
  }

  function clearErrors() {
    $("view-error").textContent = "";
    $("edit-error").textContent = "";
  }

  function setBusy(value) {
    busy = value;
    for (const button of document.querySelectorAll("header button, main button")) {
      button.disabled = value;
    }
    if (!value) renderEditImage();
  }

  function clearImageChange() {
    if (imageChange && imageChange !== "remove") URL.revokeObjectURL(imageChange.url);
    imageChange = null;
  }

  // 編集フォームの画像欄を状態に合わせる(プレビューと「画像を外す」、または「画像なし」枠と貼り付け・「画像を選ぶ」)
  function renderEditImage() {
    let src = "";
    if (imageChange && imageChange !== "remove") src = imageChange.url;
    else if (!imageChange && current && current.image_url) src = current.image_url;
    const img = $("edit-image");
    if (src) img.src = src;
    else img.removeAttribute("src");
    $("edit-preview").hidden = !src;
    $("edit-no-image").hidden = !!src;
  }

  async function setPendingImage(file) {
    if (busy) return;
    clearErrors();
    setBusy(true);
    try {
      const blob = await toJpeg(file);
      clearImageChange();
      imageChange = { blob, url: URL.createObjectURL(blob) };
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function removeImage() {
    clearImageChange();
    if (current && current.image_url) imageChange = "remove";
    renderEditImage();
  }

  const pasteArea = $("paste-area");
  // 欄の本来の中身(文言と案内)。中身が変えられたときに戻すため、また本文の画像欄にも同じ中身を入れるため控えておく
  const pasteAreaContent = Array.from(pasteArea.childNodes, (n) => n.cloneNode(true));

  function resetPasteArea(area) {
    area.replaceChildren(...pasteAreaContent.map((n) => n.cloneNode(true)));
  }

  // 貼り付けられたクリップボードから最初の画像ファイルを取り出す(レシピの画像欄と本文の画像欄で共用)。
  // 画像が無ければ知らせてnullを返す
  function clipboardImageFile(e) {
    e.preventDefault();
    if (busy) return null;
    const item = Array.from(e.clipboardData ? e.clipboardData.items : [])
      .find((i) => i.kind === "file" && i.type.startsWith("image/"));
    const file = item ? item.getAsFile() : null;
    if (!file) {
      clearErrors();
      showError("画像が見つかりませんでした");
      return null;
    }
    return file;
  }

  function onPaste(e) {
    const file = clipboardImageFile(e);
    if (file) setPendingImage(file);
  }

  // 本文の画像の状態。行(li)ごとに、saved=保存済みの画像URLかnull、change=null(変更なし)/{blob,url}(新しい画像)/"remove"(外す)
  const bodyImages = new WeakMap();

  function bodyRowList() {
    return Array.from($("edit-bodies").children);
  }

  function clearBodyChange(li) {
    const s = bodyImages.get(li);
    if (s.change && s.change !== "remove") URL.revokeObjectURL(s.change.url);
    s.change = null;
  }

  function clearBodyChanges() {
    for (const li of bodyRowList()) clearBodyChange(li);
  }

  function renderBodyImage(li) {
    const s = bodyImages.get(li);
    let src = "";
    if (s.change && s.change !== "remove") src = s.change.url;
    else if (!s.change && s.saved) src = s.saved;
    const img = li.querySelector(".body-image-box img");
    if (src) img.src = src;
    else img.removeAttribute("src");
    li.querySelector(".body-image-preview").hidden = !src;
    li.querySelector(".body-image-empty").hidden = !!src;
  }

  async function setPendingBodyImage(li, file) {
    if (busy || !li.isConnected) return;
    clearErrors();
    setBusy(true);
    try {
      const blob = await toJpeg(file);
      clearBodyChange(li);
      bodyImages.get(li).change = { blob, url: URL.createObjectURL(blob) };
      renderBodyImage(li);
      fitBodyHeight(li.querySelector(".body-text"));
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function removeBodyImage(li) {
    const s = bodyImages.get(li);
    clearBodyChange(li);
    if (s.saved) s.change = "remove";
    renderBodyImage(li);
    fitBodyHeight(li.querySelector(".body-text"));
  }

  let bodyImageTarget = null; // 「画像を選ぶ」を押した本文の行

  // 本文中のURL。http:// か https:// から、空白やASCII以外の文字の手前まで
  const URL_PATTERN = /https?:\/\/[!-~]+/g;
  // URLの末尾から外す句読点・閉じ括弧
  const URL_TRAILING = /[.,:;!?'")\]}>]+$/;

  // 本文をテキストノードとリンクに分けて入れる(書かれたHTMLを解釈させないためinnerHTMLは使わない)
  function renderBody(el, text) {
    const nodes = [];
    let last = 0;
    for (const m of text.matchAll(URL_PATTERN)) {
      const url = m[0].replace(URL_TRAILING, "");
      if (url.length <= url.indexOf("://") + 3) continue; // 中身が残らないものはリンクにしない
      if (m.index > last) nodes.push(text.slice(last, m.index));
      const a = document.createElement("a");
      a.href = url;
      a.textContent = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      nodes.push(a);
      last = m.index + url.length;
    }
    if (last < text.length) nodes.push(text.slice(last));
    el.replaceChildren(...nodes);
  }

  // 人数欄の値。全角の数字と小数点は半角に直し、空は0、数の形(「2」「1.5」)なら数にする。
  // それ以外は文字列のまま送り、正しいかどうか(小数第1位までか・範囲)はサーバーが決める
  function servingsValue() {
    const value = servingsInputValue($("edit-servings").value);
    return value === "" ? 0 : value;
  }

  // 献立の行から開いたときの人数の換算。献立の行が無いか、レシピの人数が0(未設定)で倍率が決まらないときはnull。
  // shownは出す人数、changedは献立の人数がレシピと違うか
  function planScale(recipe) {
    if (plan === null || recipe.servings === 0) return null;
    const shown = plan.servings ?? recipe.servings;
    return { shown, changed: shown !== recipe.servings };
  }

  // 量の数量を「献立の人数 ÷ レシピの人数」倍にする。丸めは表示のときに quantityText で行う。倍率が1のときと数の無い量(null)はそのまま
  function scaleQuantity(quantity, recipe, scale) {
    if (quantity === null || scale === null || !scale.changed) return quantity;
    return quantity * scale.shown / recipe.servings;
  }

  // 閲覧表示の人数。0は未設定なので出さない。献立の人数がレシピと違うときは献立のパネルと同じ印を付ける
  function renderViewServings(recipe, scale) {
    const el = $("view-servings");
    el.hidden = recipe.servings === 0;
    if (recipe.servings === 0) return;
    const shown = scale ? scale.shown : recipe.servings;
    const changed = scale !== null && scale.changed;
    el.querySelector("span").textContent = String(shown);
    el.classList.toggle("changed", changed);
    el.setAttribute("aria-label", changed ? shown + "人分、" + recipe.servings + "人分から変更" : shown + "人分");
    el.title = changed ? recipe.servings + "人分から変更" : shown + "人分";
  }

  // 閲覧表示の札は、そのタグ1つだけで絞り込んだ一覧へのリンクにする
  function renderViewTags(names) {
    $("view-tags").replaceChildren(...names.map((name) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "tag";
      a.href = "/recipes?" + new URLSearchParams({ tag: name });
      a.textContent = name;
      li.append(a);
      return li;
    }));
  }

  // 追加した材料と、同じ名前のレシピの材料の量の近さ(相対差 |a-b|/max(a,b)。小さいほど近い)。比べられなければnull。
  // 候補の量は献立の人数に換算した後の値、追加した材料は書いたままの値で比べる(丸めない)。
  // まず書式が完全に一致する組(追加の量→参考量の順に、候補の量→参考量)を探し、無ければ平均換算量で換算できる組を同じ順で探す
  function addedDistance(added, candidate, recipe, scale, pairs) {
    const sides = (i, convert) => [[i.format, i.quantity], [i.reference_format, i.reference_quantity]]
      .filter(([, quantity]) => quantity !== null)
      .map(([format, quantity]) => ({ format, quantity: convert(quantity) }));
    const addedSides = sides(added, (q) => q);
    const candidateSides = sides(candidate, (q) => scaleQuantity(q, recipe, scale));
    const relative = (a, b) => (a === b ? 0 : Math.abs(a - b) / Math.max(a, b));
    for (const a of addedSides) {
      for (const c of candidateSides) {
        if (a.format === c.format) return relative(a.quantity, c.quantity);
      }
    }
    for (const a of addedSides) {
      for (const c of candidateSides) {
        const ratio = conversionRatio(pairs, c.format, a.format);
        if (ratio !== null) return relative(a.quantity, c.quantity * ratio);
      }
    }
    return null;
  }

  // 追加した材料を置く先の、レシピの材料の行の番号(その行のすぐ下に置く)。同じ名前の行(削除状態も含む)のうち最も近い行、
  // 同じ近さなら前の行。どれとも比べられなければ同じ名前の最初の行。同じ名前が無ければ-1(末尾)
  function addedPlacement(added, recipe, scale, conversions) {
    let first = -1;
    let best = -1;
    let bestDistance = Infinity;
    recipe.ingredients.forEach((candidate, index) => {
      if (candidate.name !== added.name) return;
      if (first < 0) first = index;
      const distance = addedDistance(added, candidate, recipe, scale, conversions.get(added.name));
      if (distance !== null && distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return best >= 0 ? best : first;
  }

  // 閲覧表示に出す材料の行。献立の行から開いたときは、削除状態の材料(removed)を元の位置に残し、追加した材料(added)を同じ名前の材料の行のすぐ下に足す(同じ名前が無ければ末尾)。
  // 削除状態の組と照らす番号の数え方(レシピの材料の全行を並び順に、同じ名前の中で何番目か)は summary.js の planIngredients・plan-edit.js の材料のダイアログと同じ。quick-summary.js の材料の変更の印も同じ。変えるときは4か所を直す
  function planIngredientRows(recipe, scale) {
    if (plan === null) return recipe.ingredients.map((ingredient) => ({ ingredient, removed: false, added: false }));
    const changes = plan.ingredient_changes;
    const removed = new Set(changes.removed.map((r) => r.name + "\u0000" + r.occurrence));
    const seen = new Map();
    const base = recipe.ingredients.map((ingredient) => {
      const occurrence = seen.get(ingredient.name) ?? 0;
      seen.set(ingredient.name, occurrence + 1);
      return { ingredient, removed: removed.has(ingredient.name + "\u0000" + occurrence), added: false };
    });
    // 比べるための平均換算量。表示中のレシピは今の値に差し替える(編集して保存した後も古い値で並べないため)
    const conversions = buildConversions(conversionRecipes.filter((r) => r.id !== recipe.id).concat(recipe));
    const below = new Map(); // レシピの材料の行の番号 → その下に置く追加した材料
    const tail = [];
    for (const ingredient of changes.added) {
      const row = { ingredient, removed: false, added: true };
      const index = addedPlacement(ingredient, recipe, scale, conversions);
      if (index < 0) {
        tail.push(row);
      } else {
        below.set(index, (below.get(index) ?? []).concat(row));
      }
    }
    return base.flatMap((row, index) => [row, ...(below.get(index) ?? [])]).concat(tail);
  }

  // 閲覧表示の材料は名前と量(書式に数量を当てはめた文字列)の2列の表にする。参考量があれば量の後ろに括弧で添える。
  // 追加した材料は人数で換算せず丸めもしない。削除状態の材料は取り消し線で出す
  function renderViewIngredients(rows, recipe, scale) {
    const round = scale !== null && scale.changed;
    $("view-ingredients").tBodies[0].replaceChildren(...rows.map(({ ingredient: i, removed, added }) => {
      const amount = (format, quantity) => added
        ? formatAmount(format, quantityText(quantity, false))
        : formatAmount(format, quantityText(scaleQuantity(quantity, recipe, scale), round));
      const tr = document.createElement("tr");
      tr.classList.toggle("added", added);
      const reference = i.reference_format === "" ? "" : "(" + amount(i.reference_format, i.reference_quantity) + ")";
      for (const text of [i.name, amount(i.format, i.quantity) + reference]) {
        const td = document.createElement("td");
        if (removed || added) {
          const mark = document.createElement(removed ? "del" : "ins");
          mark.textContent = text;
          td.append(mark);
        } else {
          td.textContent = text;
        }
        tr.append(td);
      }
      return tr;
    }));
  }

  // 編集中の札と、まだ付けていないタグだけの候補を描き直す。札ごとに「外す」ボタンを付ける
  function renderEditTags() {
    $("edit-tags").replaceChildren(...editTags.map((name) => {
      const li = document.createElement("li");
      li.className = "tag";
      li.append(name);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "icon-only";
      button.setAttribute("aria-label", "「" + name + "」を外す");
      button.title = "「" + name + "」を外す";
      button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
      button.addEventListener("click", () => {
        editTags = editTags.filter((t) => t !== name);
        renderEditTags();
      });
      li.append(button);
      return li;
    }));
    $("tag-options").replaceChildren(...tagOptions
      .filter((name) => !editTags.includes(name))
      .map((name) => {
        const option = document.createElement("option");
        option.value = name;
        return option;
      }));
  }

  // 入力欄の文字をタグとして足す(サーバーの正規化と同じく、前後の空白を除き重複は足さない)
  function commitTagInput() {
    const name = $("tag-input").value.trim();
    if (name === "") return;
    if (!editTags.includes(name)) editTags.push(name);
    $("tag-input").value = "";
    renderEditTags();
  }

  // 候補は入力の補助なので、取れなくても手で打てばよく、失敗は無視する
  async function loadTagOptions() {
    try {
      tagOptions = await api("GET", "/api/tags");
      renderEditTags();
    } catch {}
  }

  // 材料名の候補も入力の補助なので、取れなくても手で打てばよく、失敗は無視する
  async function loadIngredientNameOptions() {
    try {
      const names = await api("GET", "/api/ingredient-names");
      $("ingredient-name-options").replaceChildren(...names.map((name) => {
        const option = document.createElement("option");
        option.value = name;
        return option;
      }));
    } catch {}
  }

  // 編集フォームの材料の行の値は入力欄を正とする(入力のたびに描き直すとフォーカスとIMEの変換が切れるため)
  function createIngredientRow(name, amount, reference) {
    const li = document.createElement("li");
    li.className = "ingredient-row";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "ingredient-name";
    nameInput.placeholder = "材料";
    nameInput.setAttribute("aria-label", "材料の名前");
    nameInput.autocomplete = "off";
    nameInput.setAttribute("list", "ingredient-name-options");
    nameInput.enterKeyHint = "next";
    nameInput.value = name;
    nameInput.addEventListener("input", updateIngredientLabels);
    nameInput.addEventListener("keydown", onIngredientEnter);
    const amountInput = document.createElement("input");
    amountInput.type = "text";
    amountInput.className = "ingredient-amount";
    amountInput.placeholder = "量";
    amountInput.setAttribute("aria-label", "量");
    amountInput.autocomplete = "off";
    amountInput.enterKeyHint = "next";
    amountInput.value = amount;
    amountInput.addEventListener("keydown", onIngredientEnter);
    const referenceInput = document.createElement("input");
    referenceInput.type = "text";
    referenceInput.className = "ingredient-reference";
    referenceInput.placeholder = "参考量";
    referenceInput.setAttribute("aria-label", "参考量");
    referenceInput.autocomplete = "off";
    referenceInput.enterKeyHint = "next";
    referenceInput.value = reference;
    referenceInput.addEventListener("keydown", onIngredientEnter);
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "icon-only ingredient-handle";
    handle.innerHTML = '<i class="ti ti-grip-vertical" aria-hidden="true"></i>';
    handle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown");
    handle.addEventListener("pointerdown", startRowDrag);
    handle.addEventListener("keydown", onRowHandleKey);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-only ingredient-remove";
    button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
    button.addEventListener("click", () => removeIngredientRow(li));
    li.append(handle, nameInput, amountInput, referenceInput, button);
    return li;
  }

  function renderEditIngredients(ingredients) {
    const rows = ingredients.map((i) => createIngredientRow(
      i.name, formatAmount(i.format, i.quantity), formatAmount(i.reference_format, i.reference_quantity)));
    if (rows.length === 0) rows.push(createIngredientRow("", "", ""));
    $("edit-ingredients").replaceChildren(...rows);
    updateIngredientLabels();
  }

  // 外すボタンと掴む部分の名前は、名前のある行は「「名前」を外す/動かす」、名前の無い行は区別のため「N行目の材料を外す/動かす」にする
  function updateIngredientLabels() {
    Array.from($("edit-ingredients").children).forEach((li, index) => {
      const name = li.querySelector(".ingredient-name").value.trim();
      for (const [selector, verb] of [[".ingredient-remove", "外す"], [".ingredient-handle", "動かす"]]) {
        const label = name === "" ? (index + 1) + "行目の材料を" + verb : "「" + name + "」を" + verb;
        const button = li.querySelector(selector);
        button.setAttribute("aria-label", label);
        button.title = label;
      }
    });
  }

  function addIngredientRow() {
    const li = createIngredientRow("", "", "");
    $("edit-ingredients").append(li);
    updateIngredientLabels();
    li.querySelector(".ingredient-name").focus();
  }

  // 外した行のあとはフォーカスを落とさず、詰めてきた同じ位置の行(末尾なら1つ前、無ければ「材料を追加」)へ移す
  function removeIngredientRow(li) {
    const list = $("edit-ingredients");
    const index = Array.from(list.children).indexOf(li);
    li.remove();
    updateIngredientLabels();
    const next = list.children[Math.min(index, list.children.length - 1)];
    (next ? next.querySelector(".ingredient-remove") : $("add-ingredient-button")).focus();
  }

  // 並べ替えた欄の外す・掴む部分の名前を付け直す(材料の欄と本文の欄で共用するドラッグ・矢印キーの処理から呼ぶ)
  function relabelRows(list) {
    if (list.id === "edit-bodies") updateBodyLabels();
    else updateIngredientLabels();
  }

  // 本文の画像欄。画像があればプレビューと「画像を外す」、無ければ貼り付け欄と「画像を選ぶ」(レシピの画像欄と同じ中身。枠の幅が足りないときは案内・「画像なし」・ボタンの文字の順に省き、最も狭いときはアイコンだけ。省くのはCSS)
  function createBodyImageCell(li) {
    const cell = document.createElement("div");
    cell.className = "body-image";
    const box = document.createElement("div");
    box.className = "body-image-box";
    const preview = document.createElement("div");
    preview.className = "body-image-preview";
    const img = document.createElement("img");
    img.className = "recipe-image";
    img.alt = "";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-only body-image-remove";
    remove.innerHTML = '<i class="ti ti-photo-off" aria-hidden="true"></i>';
    remove.addEventListener("click", () => removeBodyImage(li));
    preview.append(img, remove);
    const empty = document.createElement("div");
    empty.className = "body-image-empty";
    const paste = document.createElement("div");
    paste.className = "paste-area";
    paste.contentEditable = "true";
    paste.setAttribute("inputmode", "none");
    paste.spellcheck = false;
    paste.setAttribute("role", "textbox");
    paste.addEventListener("paste", (e) => {
      const file = clipboardImageFile(e);
      if (file) setPendingBodyImage(li, file);
    });
    paste.addEventListener("beforeinput", (e) => e.preventDefault());
    paste.addEventListener("input", () => resetPasteArea(paste));
    resetPasteArea(paste);
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "icon-only body-image-pick";
    pick.innerHTML = '<i class="ti ti-photo" aria-hidden="true"></i><span class="body-image-pick-text">画像を選ぶ</span>';
    pick.addEventListener("click", () => {
      bodyImageTarget = li;
      $("body-image-input").click();
    });
    empty.append(paste, pick);
    box.append(preview, empty);
    cell.append(box);
    return cell;
  }

  // 本文の行。掴む部分・画像欄・本文の欄・外すボタンを材料の行と同じパネルに並べる。bodyは{id,text,image_url}かnull
  function createBodyRow(body) {
    const text = body ? body.text : "";
    const li = document.createElement("li");
    li.className = "ingredient-row";
    if (body) li.dataset.bodyId = String(body.id);
    bodyImages.set(li, { saved: body ? body.image_url : null, change: null });
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "icon-only ingredient-handle";
    handle.innerHTML = '<i class="ti ti-grip-vertical" aria-hidden="true"></i>';
    handle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown");
    handle.addEventListener("pointerdown", startRowDrag);
    handle.addEventListener("keydown", onRowHandleKey);
    const textarea = document.createElement("textarea");
    textarea.className = "body-text";
    textarea.rows = 5;
    textarea.placeholder = "本文";
    textarea.value = text;
    textarea.addEventListener("input", () => fitBodyHeight(textarea));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-only ingredient-remove";
    button.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
    button.addEventListener("click", () => removeBodyRow(li));
    li.append(handle, createBodyImageCell(li), textarea, button);
    renderBodyImage(li);
    return li;
  }

  // 本文の欄を中身の高さまで伸ばす(最小はrows)。隠れている間は測れないので、表示した後に呼ぶ
  function fitBodyHeight(textarea) {
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
  }

  function fitAllBodyHeights() {
    for (const ta of $("edit-bodies").querySelectorAll(".body-text")) fitBodyHeight(ta);
  }

  function renderEditBodies(bodies) {
    clearBodyChanges();
    const rows = bodies.map(createBodyRow);
    if (rows.length === 0) rows.push(createBodyRow(null));
    $("edit-bodies").replaceChildren(...rows);
    updateBodyLabels();
  }

  // 本文には短い見出しが無いので、行の番号で区別する
  function updateBodyLabels() {
    Array.from($("edit-bodies").children).forEach((li, index) => {
      const n = index + 1;
      const fields = [
        [".ingredient-remove", n + "件目の本文を外す"], [".ingredient-handle", n + "件目の本文を動かす"], [".body-text", n + "件目の本文"],
        [".body-image-pick", n + "件目の本文の画像を選ぶ"], [".body-image-remove", n + "件目の本文の画像を外す"],
        [".paste-area", n + "件目の本文の画像をここに貼り付け"],
      ];
      for (const [selector, label] of fields) {
        const el = li.querySelector(selector);
        el.setAttribute("aria-label", label);
        if (selector !== ".body-text" && selector !== ".paste-area") el.title = label;
      }
    });
  }

  function addBodyRow() {
    const li = createBodyRow(null);
    $("edit-bodies").append(li);
    updateBodyLabels();
    const ta = li.querySelector(".body-text");
    fitBodyHeight(ta);
    ta.focus();
  }

  // 文か画像のある本文だけ確認する。外した行のあとのフォーカスは材料の行と同じ
  async function removeBodyRow(li) {
    if (busy) return;
    if (li.querySelector(".body-text").value.trim() !== "" || bodyHasImage(li)) {
      if (!(await confirmAction("この本文を外しますか？", "外す"))) return;
    }
    const list = $("edit-bodies");
    const index = Array.from(list.children).indexOf(li);
    if (index < 0) return;
    clearBodyChange(li);
    li.remove();
    updateBodyLabels();
    const next = list.children[Math.min(index, list.children.length - 1)];
    (next ? next.querySelector(".ingredient-remove") : $("add-body-button")).focus();
  }

  // 変更を反映した後の画像の有無(新しい画像があれば有り、外すなら無し、変更なしなら保存済みのとおり)
  function bodyHasImage(li) {
    const s = bodyImages.get(li);
    if (s.change === "remove") return false;
    return s.change ? true : s.saved !== null;
  }

  // 画面の順の本文。空の行も含める
  function readBodyRows() {
    return bodyRowList().map((li) => ({
      li,
      id: li.dataset.bodyId ? Number(li.dataset.bodyId) : null,
      text: li.querySelector(".body-text").value,
      hasImage: bodyHasImage(li),
    }));
  }

  // 送る本文。文も画像も無い行は送らない(サーバーでは行ごと消える)ので、未保存の変更の判定からも除く
  function sentBodies(rows) {
    return rows.filter((r) => r.text.trim() !== "" || r.hasImage).map((r) => ({ id: r.id, text: r.text }));
  }

  // 掴む部分のドラッグ。掴んだ行はtransformで指に付けて動かし、DOMの順は離したときに1回だけ入れ替える
  // (動かしている間に入れ替えると行の位置が変わり、入る位置の計算も見た目も跳ぶため)
  let rowDrag = null;

  function startRowDrag(e) {
    if (busy || rowDrag || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    const handle = e.currentTarget;
    const list = handle.closest("ul");
    const rows = Array.from(list.children);
    const row = handle.closest("li");
    const rects = rows.map((li) => {
      const rect = li.getBoundingClientRect();
      return { top: rect.top + window.scrollY, height: rect.height };
    });
    const index = rows.indexOf(row);
    handle.focus();
    handle.setPointerCapture(e.pointerId);
    rowDrag = {
      handle, list, rows, row, index, rects, target: index,
      pointerId: e.pointerId,
      shift: rects[index].height + (parseFloat(getComputedStyle(list).rowGap) || 0),
      startPageY: e.clientY + window.scrollY,
      clientY: e.clientY,
      frame: 0,
    };
    list.classList.add("sorting");
    row.classList.add("dragging");
    handle.addEventListener("pointermove", onRowDragMove);
    handle.addEventListener("pointerup", onRowDragUp);
    handle.addEventListener("pointercancel", onRowDragCancel);
    handle.addEventListener("lostpointercapture", onRowDragCancel);
    window.addEventListener("scroll", updateRowDrag, { signal: ctx.signal });
    rowDrag.frame = requestAnimationFrame(autoScrollRowDrag);
  }

  function onRowDragMove(e) {
    if (e.pointerId !== rowDrag.pointerId) return;
    rowDrag.clientY = e.clientY;
    updateRowDrag();
  }

  function onRowDragUp(e) {
    if (e.pointerId === rowDrag.pointerId) endRowDrag(true);
  }

  function onRowDragCancel(e) {
    if (e.pointerId === rowDrag.pointerId) endRowDrag(false);
  }

  function updateRowDrag() {
    const d = rowDrag;
    const offset = d.clientY + window.scrollY - d.startPageY;
    const center = d.rects[d.index].top + d.rects[d.index].height / 2 + offset;
    let target = 0;
    d.rows.forEach((li, j) => {
      if (j !== d.index && d.rects[j].top + d.rects[j].height / 2 < center) target++;
    });
    d.target = target;
    d.rows.forEach((li, j) => {
      if (j === d.index) {
        li.style.transform = "translateY(" + offset + "px)";
      } else if (j < d.index && j >= target) {
        li.style.transform = "translateY(" + d.shift + "px)";
      } else if (j > d.index && j <= target) {
        li.style.transform = "translateY(" + -d.shift + "px)";
      } else {
        li.style.transform = "";
      }
    });
  }

  // 表示領域の上端・下端に近づけている間、近いほど速くスクロールする
  function autoScrollRowDrag() {
    const d = rowDrag;
    const speed = autoScrollSpeed(d.clientY);
    if (speed !== 0) window.scrollBy(0, speed); // scrollイベントがupdateRowDragを呼ぶ
    d.frame = requestAnimationFrame(autoScrollRowDrag);
  }

  // 動きのアニメーションを止めてからtransformを外す(順が逆だと、外す瞬間に行が元の位置へ戻って見える)
  function endRowDrag(commit) {
    const d = rowDrag;
    cancelAnimationFrame(d.frame);
    window.removeEventListener("scroll", updateRowDrag);
    d.handle.removeEventListener("pointermove", onRowDragMove);
    d.handle.removeEventListener("pointerup", onRowDragUp);
    d.handle.removeEventListener("pointercancel", onRowDragCancel);
    d.handle.removeEventListener("lostpointercapture", onRowDragCancel);
    if (d.handle.hasPointerCapture(d.pointerId)) d.handle.releasePointerCapture(d.pointerId);
    d.list.classList.remove("sorting");
    for (const li of d.rows) li.style.transform = "";
    d.row.classList.remove("dragging");
    if (commit && d.target !== d.index) {
      const others = d.rows.filter((li) => li !== d.row);
      d.list.insertBefore(d.row, others[d.target] || null);
      relabelRows(d.list);
    }
    rowDrag = null;
    d.handle.focus();
  }

  function onRowHandleKey(e) {
    if ((e.key !== "ArrowUp" && e.key !== "ArrowDown") || busy || rowDrag) return;
    e.preventDefault(); // ページのスクロールを止める
    const row = e.currentTarget.closest("li");
    if (e.key === "ArrowUp") {
      if (row.previousElementSibling) row.parentElement.insertBefore(row, row.previousElementSibling);
      else return;
    } else {
      if (row.nextElementSibling) row.parentElement.insertBefore(row, row.nextElementSibling.nextElementSibling);
      else return;
    }
    relabelRows(row.parentElement);
    e.currentTarget.focus(); // DOMの中で動かすとフォーカスが外れるブラウザがある
  }

  // 日本語入力の変換を確定するEnterでは移らない。名前→同じ行の量→参考量→次の行の名前へ移り、最後の行なら行を足す
  function onIngredientEnter(e) {
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    e.preventDefault(); // フォームの送信を止める
    const li = e.target.closest("li");
    if (e.target.classList.contains("ingredient-name")) {
      li.querySelector(".ingredient-amount").focus();
      return;
    }
    if (e.target.classList.contains("ingredient-amount")) {
      li.querySelector(".ingredient-reference").focus();
      return;
    }
    const next = li.nextElementSibling;
    if (next) next.querySelector(".ingredient-name").focus();
    else addIngredientRow();
  }

  // 画面の順の材料。名前・量・参考量がどれも空の行も含める(サーバーの「材料N行目」を画面の行と合わせるため)
  function readIngredientRows() {
    return Array.from($("edit-ingredients").children, (li) => ({
      name: li.querySelector(".ingredient-name").value,
      amount: li.querySelector(".ingredient-amount").value,
      reference_amount: li.querySelector(".ingredient-reference").value,
    }));
  }

  // 名前・量・参考量がどれも空の行は保存で捨てられるので、未保存の変更の判定からは除く
  function meaningfulIngredients(rows) {
    return rows.filter((r) => r.name.trim() !== "" || r.amount.trim() !== "" || r.reference_amount.trim() !== "");
  }

  // 本文から材料を集める判定。量の数は半角・全角の整数・小数・分数と、それらの範囲(〜・～・~)を1つの数とする
  const AMOUNT_VALUE = "[0-9０-９]+(?:[/／][0-9０-９]+|[.．][0-9０-９]+)?";
  const AMOUNT_NUMBER = new RegExp(AMOUNT_VALUE + "(?:[〜～~]" + AMOUNT_VALUE + ")?", "g");
  const AMOUNT_PREFIX = /(大さじ|小さじ|大|小)\s*$/;
  const AMOUNT_WORD = /(適量|少々|適宜|少量)$/;
  const TRAILING_NOTE = /[（(][^（）()]*[）)]$/;
  const MAX_CANDIDATE_NAME = 20;

  // 量の中の分数を小数第2位までに四捨五入した小数に直す(分母が0のものはそのまま)
  function fractionsToDecimals(amount) {
    return amount.replace(/([0-9０-９]+)[/／]([0-9０-９]+)/g, (whole, a, b) => {
      const half = (s) => Number(s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)));
      const d = half(b);
      return d === 0 ? whole : String(Math.round(half(a) / d * 100) / 100);
    });
  }

  // 本文の行から材料らしい行を探し、[{name, amount}] を行の順で返す
  function collectIngredientCandidates(text) {
    const candidates = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim().replace(TRAILING_NOTE, "").trim();
      if (line === "" || !/^\p{L}/u.test(line) || /[、。：:]/.test(line)) continue;
      const numbers = Array.from(line.matchAll(AMOUNT_NUMBER));
      let start;
      if (numbers.length > 0) {
        start = numbers[numbers.length - 1].index;
        const prefix = AMOUNT_PREFIX.exec(line.slice(0, start));
        if (prefix) start = prefix.index;
      } else {
        // 数が無い行は、末尾が量を表す語のときだけ拾う
        const word = AMOUNT_WORD.exec(line);
        if (!word) continue;
        start = word.index;
      }
      const name = line.slice(0, start).trim();
      if (name === "" || Array.from(name).length > MAX_CANDIDATE_NAME) continue;
      candidates.push({ name, amount: fractionsToDecimals(line.slice(start)) });
    }
    return candidates;
  }

  // 名前も量も空の行を外してから、候補を材料の行の末尾に足す
  function appendIngredientRows(rows) {
    const list = $("edit-ingredients");
    for (const li of Array.from(list.children)) {
      if (["name", "amount", "reference"].every((k) => li.querySelector(".ingredient-" + k).value.trim() === "")) li.remove();
    }
    list.append(...rows.map((r) => createIngredientRow(r.name, r.amount, "")));
    updateIngredientLabels();
  }

  // タイトルから人数を探す判定。数は半角・全角の整数か小数(小数点は「.」「．」)で、範囲(〜・～・~)は大きい方の数にする
  const SERVINGS_IN_TITLE = /([0-9０-９]+(?:[.．][0-9０-９]+)?)(?:[〜～~]([0-9０-９]+(?:[.．][0-9０-９]+)?))?(?:人分|人前|名分)/;

  // 見つかれば { servings: 半角の数の文字列, name: 人数の部分を除いた名前 }、なければnull。最初の1件だけを使う
  function extractServingsFromTitle(name) {
    const m = SERVINGS_IN_TITLE.exec(name);
    if (!m) return null;
    const first = Number(toHalfWidthNumber(m[1]));
    const larger = m[2] === undefined ? first : Math.max(first, Number(toHalfWidthNumber(m[2])));
    let before = name.slice(0, m.index);
    let after = name.slice(m.index + m[0].length);
    // 括弧は、中身が人数の部分だけのときに限り括弧ごと消す
    if (/[（(]\s*$/.test(before) && /^\s*[）)]/.test(after)) {
      before = before.replace(/[（(]\s*$/, "");
      after = after.replace(/^\s*[）)]/, "");
    }
    before = before.trimEnd();
    after = after.trimStart();
    // 両側に文字が残るときは空白1つでつなぐ。ただし開き括弧の直後は詰める
    const joined = before !== "" && after !== "" && !/[（(]$/.test(before) ? before + " " + after : before + after;
    return { servings: String(larger), name: joined };
  }

  function applyServingsFromTitle() {
    if (busy) return;
    const found = extractServingsFromTitle($("edit-name").value);
    if (found === null) {
      showToast($("toast"), "タイトルに人数が見つかりません");
    } else {
      $("edit-name").value = found.name;
      $("edit-servings").value = found.servings;
      showToast($("toast"), "人数を" + found.servings + "人分にしました");
    }
    $("extract-button").focus();
  }

  const collectDialog = $("collect-dialog");
  let collectCandidates = [];

  function openCollectDialog() {
    if (busy) return;
    collectCandidates = collectIngredientCandidates(readBodyRows().map((r) => r.text).join("\n"));
    const empty = collectCandidates.length === 0;
    $("collect-empty").hidden = !empty;
    $("collect-candidates").hidden = empty;
    $("collect-ok").hidden = empty;
    $("collect-cancel").textContent = empty ? "閉じる" : "キャンセル";
    $("collect-candidates").replaceChildren(...collectCandidates.map((c) => {
      const li = document.createElement("li");
      const label = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = true;
      const name = document.createElement("span");
      name.className = "collect-name";
      name.textContent = c.name;
      const amount = document.createElement("span");
      amount.className = "collect-amount";
      amount.textContent = c.amount;
      label.append(check, name, amount);
      li.append(label);
      return li;
    }));
    updateCollectOk();
    collectDialog.showModal();
  }

  // チェックが1つも無い間は「追加」を押せなくする
  function updateCollectOk() {
    $("collect-ok").disabled = $("collect-candidates").querySelector("input:checked") === null;
  }

  function addCollectedIngredients() {
    const checks = Array.from($("collect-candidates").querySelectorAll("input"));
    appendIngredientRows(collectCandidates.filter((c, i) => checks[i].checked));
    collectDialog.close();
  }

  function showLoadError(message) {
    $("load-error").textContent = message;
  }

  function showView(recipe) {
    current = recipe;
    mode = "view";
    clearErrors();
    document.title = recipe.name + " - kondate-supporter";
    $("view-name").textContent = recipe.name;
    const scale = planScale(recipe);
    renderViewServings(recipe, scale);
    renderViewTags(recipe.tags);
    $("view-tags").hidden = recipe.tags.length === 0;
    const viewImage = $("view-image");
    if (recipe.image_url) viewImage.src = recipe.image_url;
    else viewImage.removeAttribute("src");
    viewImage.hidden = !recipe.image_url;
    const ingredientRows = planIngredientRows(recipe, scale);
    renderViewIngredients(ingredientRows, recipe, scale);
    $("view-ingredients").hidden = ingredientRows.length === 0;
    // 文も画像も無い本文は出さない。画像のある本文は左に本文の幅の3分の1の正方形の画像を出す
    const viewBodies = recipe.bodies.filter((b) => b.text.trim() !== "" || b.image_url).map((b) => {
      const div = document.createElement("div");
      div.className = "view-body";
      if (b.image_url) {
        div.classList.add("has-image");
        const img = document.createElement("img");
        img.className = "view-body-image";
        img.loading = "lazy";
        img.alt = "";
        img.src = b.image_url;
        const text = document.createElement("div");
        text.className = "view-body-text";
        renderBody(text, b.text);
        div.append(img, text);
      } else {
        renderBody(div, b.text);
      }
      return div;
    });
    $("view-bodies").replaceChildren(...viewBodies);
    $("view-bodies").hidden = viewBodies.length === 0;
    $("cooked-button").replaceChildren(cookedContent(recipe.cooked_count));
    $("cooked-button").setAttribute("aria-pressed", String(cookedPressed));
    const candidateLabel = "「" + recipe.name + "」を候補に追加";
    $("candidate-button").setAttribute("aria-label", candidateLabel);
    $("candidate-button").title = candidateLabel;
    $("back-link").hidden = false;
    $("cancel-button").hidden = true;
    $("view-actions").hidden = false;
    $("edit-actions").hidden = true;
    viewMode.hidden = false;
    editMode.hidden = true;
  }

  function showEdit(recipe) {
    current = recipe;
    mode = "edit";
    clearErrors();
    const name = recipe ? recipe.name : "";
    editTags = recipe ? recipe.tags.slice() : [];
    const servings = recipe ? recipe.servings : 0;
    $("edit-name").value = name;
    $("edit-servings").value = servings === 0 ? "" : String(servings);
    $("tag-input").value = "";
    renderEditTags();
    renderEditIngredients(recipe ? recipe.ingredients : []);
    renderEditBodies(recipe ? recipe.bodies : []);
    snapshot = { name, bodies: sentBodies(readBodyRows()), servings, tags: editTags.slice(), ingredients: meaningfulIngredients(readIngredientRows()) };
    loadTagOptions();
    loadIngredientNameOptions();
    clearImageChange();
    renderEditImage();
    $("back-link").hidden = true;
    $("cancel-button").hidden = false;
    $("view-actions").hidden = true;
    $("edit-actions").hidden = false;
    viewMode.hidden = true;
    editMode.hidden = false;
    fitAllBodyHeights();
    $("edit-name").focus();
  }

  function isDirty() {
    return (
      $("edit-name").value !== snapshot.name ||
      JSON.stringify(sentBodies(readBodyRows())) !== JSON.stringify(snapshot.bodies) ||
      bodyRowList().some((li) => bodyImages.get(li).change !== null) ||
      servingsValue() !== snapshot.servings ||
      editTags.join("\n") !== snapshot.tags.join("\n") ||
      $("tag-input").value.trim() !== "" ||
      JSON.stringify(meaningfulIngredients(readIngredientRows())) !== JSON.stringify(snapshot.ingredients) ||
      imageChange !== null
    );
  }

  // 編集のキャンセル。未保存の変更があれば確認し、既存なら閲覧表示へ、新規なら一覧へ戻る
  async function requestCancel() {
    if (busy) return;
    if (isDirty() && !(await confirmAction("変更を破棄しますか？", "破棄する"))) return;
    clearImageChange();
    clearBodyChanges();
    if (current) {
      showView(current);
    } else {
      leaveBack(false);
    }
  }

  function confirmAction(message, okLabel) {
    $("confirm-message").textContent = message;
    $("confirm-ok").textContent = okLabel;
    return new Promise((resolve) => {
      const finish = (result) => {
        confirmDialog.removeEventListener("close", onClose);
        resolve(result);
      };
      const onClose = () => finish(confirmDialog.returnValue === "ok");
      confirmDialog.returnValue = "";
      confirmDialog.addEventListener("close", onClose);
      confirmDialog.showModal();
    });
  }

  function showError(message) {
    (mode === "view" ? $("view-error") : $("edit-error")).textContent = message;
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    clearErrors();
    commitTagInput();
    // 文も画像も無い行は送らない。送った行と応答の本文は同じ順・同じ数なので、位置で行にidを結び付ける
    const rows = readBodyRows();
    const sent = rows.filter((r) => r.text.trim() !== "" || r.hasImage);
    const body = {
      name: $("edit-name").value, bodies: sent.map((r) => ({ id: r.id, text: r.text })),
      servings: servingsValue(), tags: editTags, ingredients: readIngredientRows(),
    };
    setBusy(true);
    let saved = null;
    let result = null;
    try {
      if (current) {
        saved = await api("PUT", "/api/recipes/" + current.id, body);
      } else {
        saved = await api("POST", "/api/recipes", body);
        // 画像の保存で失敗しても、再読み込みで同じレシピを開けるようにする
        history.replaceState(history.state, "", "/recipe?id=" + saved.id);
      }
      result = saved;
      sent.forEach((r, i) => {
        r.li.dataset.bodyId = String(saved.bodies[i].id);
        bodyImages.get(r.li).saved = saved.bodies[i].image_url;
      });
      // 本文の画像は画面の順に1件ずつ送る
      for (const r of sent) {
        const s = bodyImages.get(r.li);
        if (!s.change) continue;
        const url = "/api/recipes/" + saved.id + "/bodies/" + r.li.dataset.bodyId + "/image";
        result = s.change === "remove" ? await api("DELETE", url) : await api("PUT", url, s.change.blob);
        clearBodyChange(r.li);
        const done = result.bodies.find((b) => String(b.id) === r.li.dataset.bodyId);
        s.saved = done ? done.image_url : null;
      }
      if (imageChange === "remove") {
        result = await api("DELETE", "/api/recipes/" + saved.id + "/image");
      } else if (imageChange) {
        result = await api("PUT", "/api/recipes/" + saved.id + "/image", imageChange.blob);
      }
      clearImageChange();
      clearBodyChanges();
      showView(result);
    } catch (e) {
      if (saved) {
        // 名前と本文は保存済み。画像の変更を残したまま編集フォームにとどまる。
        // 残った本文の画像の変更は、描き直す間だけ本文のidで控える
        const latest = result ?? saved;
        const kept = new Map();
        for (const li of bodyRowList()) {
          const s = bodyImages.get(li);
          if (s.change && li.dataset.bodyId) {
            kept.set(li.dataset.bodyId, s.change);
            s.change = null;
          }
        }
        current = latest;
        editTags = latest.tags.slice();
        $("edit-name").value = latest.name;
        $("edit-servings").value = latest.servings === 0 ? "" : String(latest.servings);
        renderEditTags();
        renderEditIngredients(latest.ingredients);
        renderEditBodies(latest.bodies);
        for (const li of bodyRowList()) {
          const change = kept.get(li.dataset.bodyId);
          if (change) {
            bodyImages.get(li).change = change;
            renderBodyImage(li);
          }
        }
        fitAllBodyHeights();
        snapshot = { name: latest.name, bodies: sentBodies(readBodyRows()), servings: latest.servings, tags: latest.tags.slice(), ingredients: meaningfulIngredients(readIngredientRows()) };
      }
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    const ok = await confirmAction(
      "「" + current.name + "」を削除しますか？この操作は取り消せません。",
      "削除する",
    );
    if (!ok) return;
    clearErrors();
    setBusy(true);
    try {
      await api("DELETE", "/api/recipes/" + current.id);
      leaveBack(true);
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleCooked() {
    if (busy) return;
    clearErrors();
    setBusy(true);
    try {
      const updated = await api(cookedPressed ? "DELETE" : "POST", "/api/recipes/" + current.id + "/cooked");
      cookedPressed = !cookedPressed;
      showView(updated);
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // 候補の先頭に1件足す。献立の行から開いたときも献立の人数は送らず、候補はレシピの人数に従う
  async function addCandidate() {
    if (busy) return;
    const button = $("candidate-button");
    const hadFocus = document.activeElement === button;
    clearErrors();
    setBusy(true);
    try {
      await api("POST", "/api/plans", { date: null, meal: "candidate", recipe_id: current.id, index: 0 });
      showToast($("toast"), "「" + current.name + "」を候補に追加しました");
    } catch (e) {
      showError("候補に追加できませんでした: " + e.message);
    } finally {
      setBusy(false);
      if (hadFocus) button.focus();
    }
  }

  async function load() {
    if (planId !== null) {
      if (planId === "") {
        showLoadError("レシピを読み込めませんでした: IDが不正です");
        return;
      }
      try {
        const row = await api("GET", "/api/plans/" + encodeURIComponent(planId));
        // メモの行は開けるレシピが無いので、行が無いときと同じに扱う
        if (row.recipe_id === null) throw new Error("献立に置いたものが見つかりません");
        plan = row;
        // 一覧は追加した材料を置く位置を決める換算の元なので、取れなくても単位が同じ量どうしで比べて表示を続ける
        const [recipe, list] = await Promise.allSettled([api("GET", "/api/recipes/" + row.recipe_id), api("GET", "/api/recipes")]);
        if (recipe.status === "rejected") throw recipe.reason;
        if (list.status === "fulfilled") conversionRecipes = list.value;
        showView(recipe.value);
      } catch (e) {
        showLoadError("レシピを読み込めませんでした: " + e.message);
      }
      return;
    }
    const id = new URLSearchParams(location.search).get("id");
    if (id === null) {
      document.title = "新規作成 - kondate-supporter";
      showEdit(null);
      return;
    }
    if (id === "") {
      showLoadError("レシピを読み込めませんでした: IDが不正です");
      return;
    }
    try {
      showView(await api("GET", "/api/recipes/" + encodeURIComponent(id)));
    } catch (e) {
      showLoadError("レシピを読み込めませんでした: " + e.message);
    }
  }

  $("back-link").addEventListener("click", (e) => {
    if (busy) {
      e.preventDefault();
    } else if (openedInTab || backViaHistory) {
      e.preventDefault();
      leaveBack(false);
    }
  });
  $("cooked-button").addEventListener("click", toggleCooked);
  $("candidate-button").addEventListener("click", addCandidate);
  $("edit-button").addEventListener("click", () => showEdit(current));
  $("delete-button").addEventListener("click", remove);
  $("cancel-button").addEventListener("click", requestCancel);
  editMode.addEventListener("submit", save);
  $("pick-image-button").addEventListener("click", () => $("image-input").click());
  $("image-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) setPendingImage(file);
  });
  $("remove-image-button").addEventListener("click", removeImage);
  $("body-image-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file && bodyImageTarget) setPendingBodyImage(bodyImageTarget, file);
  });
  $("add-tag-button").addEventListener("click", () => {
    commitTagInput();
    $("tag-input").focus();
  });
  $("add-ingredient-button").addEventListener("click", addIngredientRow);
  $("add-body-button").addEventListener("click", addBodyRow);
  // 幅が変わると折り返しが変わるので、編集中は本文の高さを測り直す
  ctx.listen(window, "resize", () => {
    if (mode === "edit") fitAllBodyHeights();
  });
  setupMainMenu($("extract-button"), $("extract-menu"), "right", ctx.signal);
  $("extract-servings-button").addEventListener("click", () => {
    $("extract-menu").close();
    applyServingsFromTitle();
  });
  $("extract-ingredients-button").addEventListener("click", () => {
    $("extract-menu").close();
    openCollectDialog();
  });
  $("collect-candidates").addEventListener("change", updateCollectOk);
  $("collect-ok").addEventListener("click", addCollectedIngredients);
  $("collect-cancel").addEventListener("click", () => collectDialog.close());
  onOutsideTap(collectDialog, () => collectDialog.close());
  // 閉じたあとは、足した行の入力欄へ移さず押したボタンに戻す(スマホで画面キーボードが出るのを避ける)
  collectDialog.addEventListener("close", () => $("extract-button").focus());
  $("tag-input").addEventListener("keydown", (e) => {
    // 日本語入力の変換を確定するEnterではタグを足さない(keyCode 229はSafari向け)
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    e.preventDefault(); // フォームの送信を止める
    commitTagInput();
  });
  pasteArea.addEventListener("paste", onPaste);
  // キー入力・削除・ドロップなどで欄の中身を変えさせない
  pasteArea.addEventListener("beforeinput", (e) => e.preventDefault());
  // 止められない入力(IMEの変換など)で変わってしまったら元に戻す
  pasteArea.addEventListener("input", () => resetPasteArea(pasteArea));

  $("confirm-ok").addEventListener("click", () => confirmDialog.close("ok"));
  $("confirm-cancel").addEventListener("click", () => confirmDialog.close("cancel"));
  onOutsideTap(confirmDialog, () => confirmDialog.close("cancel"));

  // 編集中に未保存の変更があれば、戻る・再読み込み・タブを閉じるでの離脱を確認する。
  // 殻の中の画面への移動と戻る・進むは文書を離れないので beforeunload が起きず、ルーターが確認する
  const shouldConfirmLeave = () => !leaving && mode === "edit" && isDirty();
  ctx.guardLeave(shouldConfirmLeave);
  ctx.listen(window, "beforeunload", (e) => {
    if (!shouldConfirmLeave()) return;
    e.preventDefault();
    e.returnValue = ""; // preventDefaultだけでは確認を出さない古いブラウザ向け
  });
  // bfcacheから戻ったときは、離れる前の遷移中の印を消す
  ctx.listen(window, "pageshow", (e) => { if (e.persisted) leaving = false; });

  setupScrollTop($("scroll-top-button"), ctx.signal);

  load();
}
