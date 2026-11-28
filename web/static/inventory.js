"use strict";

let loadSeq = 0;
let loading = false;
let inventoryLoaded = false; // 一度でも読み込めたか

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
  if (seq !== loadSeq) return;
  loading = false;
  $("inventory-skeleton").hidden = true;
  const table = $("inventory-table");
  if (error) {
    $("inventory-error").textContent = "在庫を読み込めませんでした: " + error.message;
    if (refresh && inventoryLoaded) return;
    inventoryLoaded = false;
    table.hidden = true;
    $("inventory-empty").hidden = true;
    return;
  }
  inventoryLoaded = true;
  $("inventory-error").textContent = "";
  table.querySelector("tbody").replaceChildren(...items.map(createRow));
  table.hidden = items.length === 0;
  $("inventory-empty").hidden = items.length > 0;
}

setupPageNav($("page-nav"));
setupMainMenu($("menu-button"), $("main-menu"), "left");
loadInventory();
// 戻るでキャッシュから復元されたとき、ほかの端末や画面での変更を反映する
window.addEventListener("pageshow", (e) => {
  if (e.persisted) loadInventory(true);
});
// タブやアプリから戻ったとき、ほかの端末での変更を反映する
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (loading || centerDialogOpen()) return;
  loadInventory(true);
});
