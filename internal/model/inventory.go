package model

// InventoryItem は在庫1行。並び順(position)はJSONに出さず、配列の順で表す。
// Quantity・Formatはレシピの材料の量と同じ形(数が無ければQuantityはnilで、Formatは量の文字列そのもの)。
// Memoはメモで、無ければ空文字。
type InventoryItem struct {
	Name     string   `json:"name"`
	Quantity *float64 `json:"quantity"`
	Format   string   `json:"format"`
	Memo     string   `json:"memo"`
}
