// 在庫の画面

export const title = "在庫";

export const css = `
  #page-title { margin: 1rem 0 0; }
  #inventory-table { -webkit-user-select: text; user-select: text; }
  /* メモの列。量の列(2列目)は base.css の右寄せのまま */
  #inventory-table td:nth-child(3) { padding-left: 1rem; white-space: pre-wrap; overflow-wrap: anywhere; text-align: left; }
  /* スケルトンの行。在庫の表の行(高さ・区切り線)に合わせる */
  .inventory-skeleton-rows { margin: 1rem 0; }
  .inventory-skeleton-row { display: flex; align-items: center; gap: 1rem; height: 44px; }
  .inventory-skeleton-row + .inventory-skeleton-row { border-top: 1px solid #ddd; }
  .inventory-skeleton-name { width: 6em; height: 1rem; margin-right: auto; }
  .inventory-skeleton-amount { width: 3em; height: 1rem; }
  .inventory-skeleton-memo { width: 5em; height: 1rem; }
  .inventory-options { margin-top: 0.5rem; }
  #mode-toggle { padding: 0 0.6rem; gap: 0.1rem; }
  #inventory-edit { margin-top: 1rem; }
  /* 名前とメモで、量を除いた残りの幅を半分ずつ分ける */
  .ingredient-row .ingredient-name, .ingredient-row .inventory-memo { flex: 1 1 0; min-width: 0; }
  .ingredient-row .inventory-memo { resize: none; overflow: hidden; min-height: 44px; box-sizing: border-box; }
`;

export const html = `
<header>
  <button type="button" id="menu-button" class="icon-only" aria-label="メニュー" title="メニュー"><i class="ti ti-menu-2" aria-hidden="true"></i></button>
  <nav id="page-nav" class="button-group page-nav" aria-label="画面の切り替え">
    <a class="button icon-only" href="/quick-summary" aria-label="クイックサマリ" title="クイックサマリ"><i class="ti ti-bolt" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/plans.html" aria-label="献立" title="献立"><i class="ti ti-calendar-week" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/recipes.html" aria-label="レシピ" title="レシピ"><i class="ti ti-book-2" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/inventory" aria-current="page" aria-label="在庫" title="在庫"><i class="ti ti-fridge" aria-hidden="true"></i></a>
    <a class="button icon-only" href="/summary.html" aria-label="集計" title="集計"><i class="ti ti-receipt" aria-hidden="true"></i></a>
  </nav>
</header>

<dialog id="main-menu" class="menu" aria-label="メニュー"><ul><li><a class="button" id="import-link" href="/import">レシピを取り込む</a></li><li><a class="button" id="stats-link" href="/stats">統計を表示する</a></li></ul></dialog>

<main>
  <h1 id="page-title" class="page-title"><i class="ti ti-fridge page-title-icon" aria-hidden="true"></i>在庫</h1>
  <div class="inventory-options"><button type="button" id="mode-toggle" aria-label="表示モード: 閲覧" title="表示モード: 閲覧" disabled><i id="mode-icon" class="ti ti-eye" aria-hidden="true"></i><i class="ti ti-repeat" aria-hidden="true"></i></button></div>
  <p class="error" id="inventory-error"></p>
  <div id="inventory-skeleton" role="status">
    <span class="skeleton-label">読み込み中</span>
    <div class="inventory-skeleton-rows" aria-hidden="true">
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
      <div class="inventory-skeleton-row"><span class="skeleton inventory-skeleton-name"></span><span class="skeleton inventory-skeleton-amount"></span><span class="skeleton inventory-skeleton-memo"></span></div>
    </div>
  </div>
  <table id="inventory-table" class="amount-table" aria-label="在庫" hidden><tbody></tbody></table>
  <p id="inventory-empty" hidden>在庫はありません</p>
  <div id="inventory-edit" role="group" aria-label="在庫" hidden>
    <ul id="edit-inventory" class="ingredient-rows"></ul>
    <button type="button" id="add-inventory-button" class="ingredient-add"><i class="ti ti-plus" aria-hidden="true"></i>在庫を追加</button>
    <datalist id="ingredient-name-options"></datalist>
  </div>
</main>

<p id="toast" class="toast" role="status"></p>
`;

export function mount(ctx) {

  let loadSeq = 0;
  let loading = false;
  let inventoryLoaded = false; // 一度でも読み込めたか

  // 表示モード。切り替えボタンを押すたびに閲覧と編集を行き来する。開くたびに閲覧から始め、覚えない
  const MODES = [
    { key: "view", label: "閲覧", icon: "ti-eye" },
    { key: "edit", label: "編集", icon: "ti-pencil" },
  ];
  let mode = MODES[0];
  let switching = false; // 閲覧へ切り替える途中(待っている保存を送っている間)

  // 自動保存の状態。閲覧の表は最後に読めた、または保存できたときの応答(savedItems)で描く
  const SAVE_DELAY_MS = 1000;
  let savedItems = [];
  let savedKey = ""; // 最後に保存できた内容の比較用キー(送った値で持つ)
  let saveTimer = 0;
  let saving = null; // 送信中のPromise

  // 材料名・量・メモの1行。量は丸めず、数の無い量は書式のまま出す
  function createRow(item) {
    const row = document.createElement("tr");
    const name = document.createElement("td");
    name.textContent = item.name;
    const amount = document.createElement("td");
    amount.textContent = formatAmount(item.format, quantityText(item.quantity, false));
    const memo = document.createElement("td");
    memo.textContent = item.memo;
    row.append(name, amount, memo);
    return row;
  }

  // 量の数が0の行は使い切った材料なので閲覧では出さない(編集では量を入れ直せるよう残す)
  function renderView() {
    const items = savedItems.filter((i) => i.quantity !== 0);
    const table = $("inventory-table");
    table.querySelector("tbody").replaceChildren(...items.map(createRow));
    table.hidden = items.length === 0;
    $("inventory-empty").hidden = items.length > 0;
  }

  // refresh=true は画面を移っていない読み直し。読み込めていれば、失敗しても前の表示を残す
  async function loadInventory(refresh = false) {
    const seq = ++loadSeq;
    loading = true;
    let items;
    let error = null;
    try {
      items = await api("GET", "/api/inventory");
    } catch (e) {
      error = e;
    }
    if (seq !== loadSeq || ctx.signal.aborted) return;
    loading = false;
    $("inventory-skeleton").hidden = true;
    if (error) {
      $("inventory-error").textContent = "在庫を読み込めませんでした: " + error.message;
      // 読めていない一覧や古い一覧を編集して保存すると在庫が消えるので、切り替えは読み込みに成功するまで押せなくする
      $("mode-toggle").disabled = true;
      if (refresh && inventoryLoaded) return;
      inventoryLoaded = false;
      $("inventory-table").hidden = true;
      $("inventory-empty").hidden = true;
      return;
    }
    inventoryLoaded = true;
    savedItems = items;
    $("inventory-error").textContent = "";
    $("mode-toggle").disabled = false;
    renderView();
  }

  function applyMode() {
    const button = $("mode-toggle");
    button.setAttribute("aria-label", "表示モード: " + mode.label);
    button.title = "表示モード: " + mode.label;
    $("mode-icon").className = "ti " + mode.icon;
  }

  function enterEdit() {
    mode = MODES[1];
    applyMode();
    $("inventory-table").hidden = true;
    $("inventory-empty").hidden = true;
    $("inventory-error").textContent = "";
    const rows = savedItems.map((i) => createInventoryRow(i.name, formatAmount(i.format, i.quantity), i.memo));
    if (rows.length === 0) rows.push(createInventoryRow("", "", ""));
    $("edit-inventory").replaceChildren(...rows);
    updateInventoryLabels();
    $("inventory-edit").hidden = false;
    savedKey = currentKey();
    fitAllMemoHeights();
    loadIngredientNameOptions();
  }

  // 待っている保存をすぐ送り、失敗したら編集モードにとどまる(保存されていない内容を保存済みの表のように見せないため)
  async function leaveEdit() {
    switching = true;
    try {
      if (!(await flushSave()) || ctx.signal.aborted) return;
      $("inventory-edit").hidden = true;
      mode = MODES[0];
      applyMode();
      renderView();
    } finally {
      switching = false;
    }
  }

  // ドラッグ中は掴んだ行が消えるので切り替えない
  function setupModeToggle() {
    $("mode-toggle").addEventListener("click", () => {
      if (rowDrag || switching || $("mode-toggle").disabled) return;
      if (mode.key === "view") enterEdit();
      else leaveEdit();
    });
  }

  // 材料名の候補は入力の補助なので、取れなくても手で打てばよく、失敗は無視する
  async function loadIngredientNameOptions() {
    try {
      const names = await api("GET", "/api/ingredient-names");
      if (ctx.signal.aborted) return;
      $("ingredient-name-options").replaceChildren(...names.map((name) => {
        const option = document.createElement("option");
        option.value = name;
        return option;
      }));
    } catch {}
  }

  // 編集パネルの行の値は入力欄を正とする(入力のたびに描き直すとフォーカスとIMEの変換が切れるため)
  function createInventoryRow(name, amount, memo) {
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
    nameInput.addEventListener("input", updateInventoryLabels);
    nameInput.addEventListener("keydown", onInventoryEnter);
    const amountInput = document.createElement("input");
    amountInput.type = "text";
    amountInput.className = "ingredient-amount";
    amountInput.placeholder = "量";
    amountInput.setAttribute("aria-label", "量");
    amountInput.autocomplete = "off";
    amountInput.enterKeyHint = "next";
    amountInput.value = amount;
    amountInput.addEventListener("keydown", onInventoryEnter);
    const memoInput = document.createElement("textarea");
    memoInput.className = "inventory-memo";
    memoInput.placeholder = "メモ";
    memoInput.setAttribute("aria-label", "メモ");
    memoInput.rows = 1;
    memoInput.value = memo;
    memoInput.addEventListener("input", () => fitMemoHeight(memoInput));
    for (const input of [nameInput, amountInput, memoInput]) {
      input.addEventListener("input", onInventoryInput);
      input.addEventListener("compositionend", scheduleSave);
    }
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
    button.addEventListener("click", () => removeInventoryRow(li));
    li.append(handle, nameInput, amountInput, memoInput, button);
    return li;
  }

  // IMEの変換中は数えない(確定前の読みを保存しないため。確定のcompositionendで数え直す)
  function onInventoryInput(e) {
    if (e.isComposing) return;
    scheduleSave();
  }

  // メモ欄を中身の高さまで伸ばす(最小は1行)。隠れている間は測れないので、表示した後に呼ぶ
  function fitMemoHeight(textarea) {
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
  }

  function fitAllMemoHeights() {
    for (const ta of $("edit-inventory").querySelectorAll(".inventory-memo")) fitMemoHeight(ta);
  }

  // 外すボタンと掴む部分の名前は、名前のある行は「「名前」を外す/動かす」、名前の無い行は区別のため「N行目の在庫を外す/動かす」にする
  function updateInventoryLabels() {
    Array.from($("edit-inventory").children).forEach((li, index) => {
      const name = li.querySelector(".ingredient-name").value.trim();
      for (const [selector, verb] of [[".ingredient-remove", "外す"], [".ingredient-handle", "動かす"]]) {
        const label = name === "" ? (index + 1) + "行目の在庫を" + verb : "「" + name + "」を" + verb;
        const button = li.querySelector(selector);
        button.setAttribute("aria-label", label);
        button.title = label;
      }
    });
  }

  function addInventoryRow() {
    const li = createInventoryRow("", "", "");
    $("edit-inventory").append(li);
    updateInventoryLabels();
    fitMemoHeight(li.querySelector(".inventory-memo"));
    li.querySelector(".ingredient-name").focus();
    scheduleSave();
  }

  // 外した行のあとはフォーカスを落とさず、詰めてきた同じ位置の行(末尾なら1つ前、無ければ「在庫を追加」)へ移す
  function removeInventoryRow(li) {
    const list = $("edit-inventory");
    const index = Array.from(list.children).indexOf(li);
    if (index < 0) return;
    li.remove();
    updateInventoryLabels();
    const next = list.children[Math.min(index, list.children.length - 1)];
    (next ? next.querySelector(".ingredient-remove") : $("add-inventory-button")).focus();
    scheduleSave();
  }

  // 日本語入力の変換を確定するEnterでは移らない。名前→同じ行の量→メモへ移る(メモではふつうの改行)
  function onInventoryEnter(e) {
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    const li = e.target.closest("li");
    if (e.target.classList.contains("ingredient-name")) li.querySelector(".ingredient-amount").focus();
    else li.querySelector(".inventory-memo").focus();
  }

  // 掴む部分のドラッグ。recipe.js の材料のドラッグを写したもの(直すときは見比べる)。
  // 保存は裏で行うので、送信中も並べ替えを止めない
  let rowDrag = null;

  function startRowDrag(e) {
    if (rowDrag || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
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
    ctx.listen(window, "scroll", updateRowDrag);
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
      updateInventoryLabels();
      scheduleSave();
    }
    rowDrag = null;
    d.handle.focus();
  }

  function onRowHandleKey(e) {
    if ((e.key !== "ArrowUp" && e.key !== "ArrowDown") || rowDrag) return;
    e.preventDefault(); // ページのスクロールを止める
    const row = e.currentTarget.closest("li");
    if (e.key === "ArrowUp") {
      if (row.previousElementSibling) row.parentElement.insertBefore(row, row.previousElementSibling);
      else return;
    } else {
      if (row.nextElementSibling) row.parentElement.insertBefore(row, row.nextElementSibling.nextElementSibling);
      else return;
    }
    updateInventoryLabels();
    e.currentTarget.focus(); // DOMの中で動かすとフォーカスが外れるブラウザがある
    scheduleSave();
  }

  // 画面の順の在庫。どれも空の行も含める(サーバーの「在庫N行目」を画面の行と合わせるため)
  function readRows() {
    return Array.from($("edit-inventory").children, (li) => ({
      name: li.querySelector(".ingredient-name").value,
      amount: li.querySelector(".ingredient-amount").value,
      memo: li.querySelector(".inventory-memo").value,
    }));
  }

  // 保存したかを比べるキー。どれも空の行はサーバーが捨てるので除き、前後の空白も除く
  function currentKey() {
    return JSON.stringify(readRows()
      .map((r) => [r.name.trim(), r.amount.trim(), r.memo.trim()])
      .filter((r) => r.some((v) => v !== "")));
  }

  function scheduleSave() {
    ctx.clearTimer(saveTimer);
    saveTimer = ctx.setTimeout(() => { flushSave(); }, SAVE_DELAY_MS);
  }

  // 待っている保存をすぐ送る。保存は同時に1件だけにし、送信中に変わった分は応答の後に送り直す
  // (全体の置き換えなので、応答の順が入れ替わると古い内容で上書きされるため)。保存できたか、送るものが無ければtrue
  async function flushSave() {
    ctx.clearTimer(saveTimer);
    saveTimer = 0;
    for (;;) {
      if (saving) {
        await saving;
        continue;
      }
      if (ctx.signal.aborted) return true; // 画面を離れた。待っていた保存は離れるときに送っている
      const rows = readRows();
      const key = currentKey();
      if (key === savedKey) return true;
      saving = sendSave(rows, key);
      const ok = await saving;
      saving = null;
      if (!ok) return false;
    }
  }

  // 成功しても入力欄は応答で書き換えない(フォーカスとIMEの変換が切れるため)。失敗したら入力を残し、次の変更で送り直す
  async function sendSave(rows, key) {
    try {
      savedItems = await api("PUT", "/api/inventory", rows);
    } catch (e) {
      if (ctx.signal.aborted) return false;
      $("inventory-error").textContent = "在庫を保存できませんでした: " + e.message;
      return false;
    }
    if (ctx.signal.aborted) return true;
    savedKey = key;
    $("inventory-error").textContent = "";
    showToast($("toast"), "保存しました");
    return true;
  }

  function hasPendingSave() {
    return mode.key === "edit" && (saveTimer !== 0 || saving !== null || currentKey() !== savedKey);
  }

  setupPageNav($("page-nav"));
  setupMainMenu($("menu-button"), $("main-menu"), "left", ctx.signal);
  setupModeToggle();
  $("add-inventory-button").addEventListener("click", addInventoryRow);
  ctx.listen(window, "resize", () => {
    if (mode.key === "edit") fitAllMemoHeights();
  });
  // 保存を待っている変更があるときだけ、ページを離れる前に確認する
  ctx.listen(window, "beforeunload", (e) => {
    if (!hasPendingSave()) return;
    e.preventDefault();
    e.returnValue = "";
  });
  loadInventory();
  // 戻るでキャッシュから復元されたとき、ほかの端末や画面での変更を反映する。
  // 編集モードでは、入力中の欄やIMEの変換を書き換えないよう読み直さない
  ctx.listen(window, "pageshow", (e) => {
    if (e.persisted && mode.key !== "edit") loadInventory(true);
  });
  // タブやアプリから戻ったとき、ほかの端末での変更を反映する
  ctx.listen(document, "visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (loading || centerDialogOpen() || mode.key === "edit" || switching) return;
    loadInventory(true);
  });
  // SPAの移動ではbeforeunloadが出ないので、保存を待っている変更は画面を離れるときに送る(取り除く前の欄から読む)
  ctx.onCleanup(() => {
    loadSeq++;
    if (!hasPendingSave()) return;
    const rows = readRows();
    const inFlight = saving;
    (async () => {
      if (inFlight) await inFlight;
      try {
        await api("PUT", "/api/inventory", rows);
      } catch {
        // 画面を離れたあとは知らせる場所が無い
      }
    })();
  });
}
