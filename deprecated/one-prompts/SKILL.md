---
name: one-prompts
display_name: "常用提示词"
description: |
  IMA「常用提示词」笔记本的入口。用户要写、改、看一篇提示词（提示词、prompt、常文、写文档这类模板）时使用：先去这个笔记本找有没有现成的，写新的也写进这个笔记本，写法照里面的《写文档》。
---

# 常用提示词

提示词都放在 IMA 笔记本「常用提示词」里。接口层由 `ima-skill` 提供，按 `one-ima` 的方式定位 `$IMA_DIR` 并调用。

## 1. 找到笔记本

```bash
node "$IMA_DIR/ima_api.cjs" "openapi/note/v1/list_notebook" '{"cursor":"0","limit":20}'
```

在 `data.note_folder_infos[]` 里找 `name` 等于「常用提示词」的那条，取 `folder_id`。`is_end` 为 false 时用 `next_cursor` 接着翻。`limit` 最大 20。

笔记本不存在就停下告诉用户：接口建不了笔记本，要他在 IMA 里建好再来。

## 2. 看有哪些提示词

```bash
node "$IMA_DIR/ima_api.cjs" "openapi/note/v1/list_note" '{"folder_id":"<folder_id>","cursor":"","limit":20}'
```

条目在 `data.note_book_list[]`，取 `note_id`、`title`、`modify_time`，同样按 `next_cursor` 翻页。

读某一篇正文：

```bash
node "$IMA_DIR/ima_api.cjs" "openapi/note/v1/get_doc_content" '{"note_id":"<note_id>","target_content_format":0}'
```

## 3. 写新的提示词

1. 从第 2 步的列表里找《写文档》。有多篇时取 `modify_time` 最新的，读它的正文，写法以它为准。找不到就停下告诉用户。
2. 按它的规则写好正文。第一行是 `# <中文名>`，接口没有单独的标题字段，列表里显示的就是这一行。
3. 确认正文是合法 UTF-8。
4. 写进笔记本：

```bash
node "$IMA_DIR/ima_api.cjs" "openapi/note/v1/import_doc" \
  '{"content_format":1,"content":"<markdown 正文>","folder_id":"<folder_id>"}'
```

5. 再跑一次第 2 步的 `list_note`，确认新标题出现在这个笔记本里。没出现就是没写对，查返回的 `code`、`msg`。

## 4. 改已有的提示词

接口只能新建和追加，改写不了正文。做法：按第 3 步新建一篇同名的新版，然后告诉用户旧的那篇要他手动移进「回收站」笔记本。

## 反馈

一句话：写到哪个笔记本、哪篇。
