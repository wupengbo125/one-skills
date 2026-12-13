# ebbiii API 调用手册（v1）

统一鉴权 Header：
- `Authorization: Bearer $EBBIII_API_TOKEN`
- `Content-Type: application/json`

环境变量：
- `EBBIII_API_TOKEN`：个人设置页生成的长期 Token
- `EBBIII_BASE_URL`：默认 `https://jide.wupengbo.pages.dev`

```bash
BASE="${EBBIII_BASE_URL:-https://jide.wupengbo.pages.dev}"
[ -z "$EBBIII_API_TOKEN" ] && echo "请先 export EBBIII_API_TOKEN='...'"
```

---

## 一、笔记本（Decks）操作

### 1. 查看所有笔记本 `GET /api/v1/decks`

返回用户全部自有笔记本及已订阅笔记本（含 `id`、`name`、`total`、`due`、`new_count`、`learned_count`、`in_home`）。

```bash
curl -s -X GET "$BASE/api/v1/decks" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN"
```

### 2. 新建笔记本 `POST /api/v1/decks`

同名笔记本已存在时直接幂等返回已有笔记本（`created: false`），不会重复创建。

```bash
curl -s -X POST "$BASE/api/v1/decks" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "name": "英语生词", "in_home": true }'
```

### 3. 查看单个笔记本及全部知识 `GET /api/v1/decks/:id?include_cards=true`

```bash
curl -s -X GET "$BASE/api/v1/decks/1?include_cards=true" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN"
```

### 4. 修改笔记本（重命名 / 首页展示）`PATCH /api/v1/decks/:id`

```bash
curl -s -X PATCH "$BASE/api/v1/decks/1" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "name": "高频英语", "in_home": true }'
```

### 5. 删除笔记本 `DELETE /api/v1/decks/:id`

```bash
curl -s -X DELETE "$BASE/api/v1/decks/1" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN"
```

---

## 二、单张卡片（Cards）操作

### 1. 查询 / 搜索 / 拉取某笔记本全部卡片 `GET /api/v1/cards`

支持参数：
- `deck_id=<数字>` 或 `deck_name=<名称>`：按笔记本筛选
- `all=true`：一次性拉取该笔记本（或全部）卡片（最多 2000 条）
- `q=<关键词>`：全文检索（可与 `deck_id` / `deck_name` 组合，限定在本子内搜索）
- `limit`（默认 50，最大 500）、`page`、`offset`

```bash
# 拉取某个笔记本的全部知识
curl -s -G "$BASE/api/v1/cards" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  --data-urlencode "deck_name=英语生词" \
  --data-urlencode "all=true"

# 全库搜索关键词
curl -s -G "$BASE/api/v1/cards" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  --data-urlencode "q=事件循环"
```

### 2. 添加单张卡片 `POST /api/v1/cards`

支持 `deck_name`（推荐：存在则归入，不存在则自动新建）或 `deck_id`。`answer` 建议精简在 200 字以内（接口上限 4000 字）。

```bash
curl -s -X POST "$BASE/api/v1/cards" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "deck_name": "前端基础",
    "question": "什么是 JavaScript 事件循环中的微任务与宏任务？",
    "answer": "微任务（如 Promise.then）在当前宏任务结束后立即清空执行；宏任务（如 setTimeout、I/O）在下一轮事件循环依次执行。"
  }'
```

### 3. 查看单张卡片 `GET /api/v1/cards/:id`

```bash
curl -s -X GET "$BASE/api/v1/cards/01JFA9XYZ..." \
  -H "Authorization: Bearer $EBBIII_API_TOKEN"
```

### 4. 修改卡片内容或移动笔记本 `PATCH /api/v1/cards/:id`

可单独改 `question` / `answer`，也可通过 `deck_id` 或 `deck_name` 把卡片移到别的笔记本。

```bash
curl -s -X PATCH "$BASE/api/v1/cards/01JFA9XYZ..." \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "deck_name": "算法与底层", "answer": "更新后的精炼答案" }'
```

### 5. 删除单张卡片 `DELETE /api/v1/cards/:id`

```bash
curl -s -X DELETE "$BASE/api/v1/cards/01JFA9XYZ..." \
  -H "Authorization: Bearer $EBBIII_API_TOKEN"
```

---

## 三、批量整理 `POST /api/v1/cards/batch`

### 1. 批量新增（`action: "create"`，单次最多 100 张）

顶层可设默认 `deck_name` / `deck_id`，单张卡片也可各自覆盖。

```bash
curl -s -X POST "$BASE/api/v1/cards/batch" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "create",
    "deck_name": "英语生词",
    "cards": [
      { "question": "ubiquitous", "answer": "adj. 无处不在的、随处可见的" },
      { "question": "ephemeral", "answer": "adj. 短暂的、转瞬即逝的" }
    ]
  }'
```

### 2. 批量移动归类（`action: "move"`，单次最多 200 张）

```bash
curl -s -X POST "$BASE/api/v1/cards/batch" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "move",
    "deck_name": "英语生词",
    "card_ids": ["01JFA9XYZ1...", "01JFA9XYZ2..."]
  }'
```

### 3. 批量修改内容/重新分类（`action: "update"`，单次最多 100 张）

```bash
curl -s -X POST "$BASE/api/v1/cards/batch" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "update",
    "items": [
      { "id": "01JFA9XYZ1...", "answer": "精简后的答案", "deck_name": "新笔记本" }
    ]
  }'
```

### 4. 批量删除（`action: "delete"`，单次最多 200 张）

```bash
curl -s -X POST "$BASE/api/v1/cards/batch" \
  -H "Authorization: Bearer $EBBIII_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "delete",
    "card_ids": ["01JFA9XYZ1...", "01JFA9XYZ2..."]
  }'
```
