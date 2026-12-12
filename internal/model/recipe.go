package model

// Recipe はレシピ。Bodiesは材料・調味料・手順を含む自由テキストの配列(並び順どおり)で、本文が無ければ空配列。
// CookedCountは作った回数。
// Servingsは人数(0〜99、小数第1位まで)で、0は未設定。
// HasImageは画像の有無で、画像のバイト列そのものは持たない。
// ImageVersionは画像を保存した回数で、画像URLのキャッシュ切り替えに使う。
// Tagsはタグ名の配列(タグのid昇順)で、タグが無ければ空配列。
// Ingredientsは材料の配列(並び順どおり)で、材料が無ければ空配列。
type Recipe struct {
	ID           int64        `json:"id"`
	Name         string       `json:"name"`
	Bodies       []Body       `json:"bodies"`
	CookedCount  int64        `json:"cooked_count"`
	Servings     float64      `json:"servings"`
	Tags         []string     `json:"tags"`
	Ingredients  []Ingredient `json:"ingredients"`
	HasImage     bool         `json:"-"`
	ImageVersion int64        `json:"-"`
}

// Body は本文1件。HasImageは画像の有無、ImageVersionは画像を保存した回数で、Recipeの画像と同じ使い方をする。
type Body struct {
	ID           int64  `json:"id"`
	Text         string `json:"text"`
	HasImage     bool   `json:"-"`
	ImageVersion int64  `json:"-"`
}

// BodyInput は保存する本文1件。IDがあればその本文の行を残して文と並び順を書き換え、nilなら新しく作る。
type BodyInput struct {
	ID   *int64
	Text string
}

// Ingredient は材料1行。Formatは量の文字列のうち数の位置を{0}で表したもの。
// Quantityは量に数が無ければnilで、そのときFormatは{0}を含まない量の文字列そのもの。
// ReferenceQuantity・ReferenceFormatは書かなくてもよい参考量で、量と同じ形で持つ。
// 参考量が空ならReferenceQuantityはnil、ReferenceFormatは空文字。
type Ingredient struct {
	Name              string   `json:"name"`
	Quantity          *float64 `json:"quantity"`
	Format            string   `json:"format"`
	ReferenceQuantity *float64 `json:"reference_quantity"`
	ReferenceFormat   string   `json:"reference_format"`
}
