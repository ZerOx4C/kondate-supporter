package model

// PrepTodo は毎日使い回す前日準備のTODOの文1件。並び順(position)はJSONに出さず、配列の順で表す。
type PrepTodo struct {
	ID   int64  `json:"id"`
	Text string `json:"text"`
	// LastCheckedAt は最後にチェックした時刻(RFC3339のUTC)。一度も付けていなければnil。
	LastCheckedAt *string `json:"last_checked_at"`
}

// PrepTodoInput は前日準備を置き換えるときの1件分。IDがnilなら新しく作る行。
type PrepTodoInput struct {
	ID   *int64
	Text string
}
