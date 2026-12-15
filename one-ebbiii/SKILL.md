---
name: one-ebbiii
description: 记得（ebbiii）艾宾浩斯闪卡系统的 AI 全盘操作入口。支持查所有笔记本、查某笔记本全部知识、新建/重命名/删除笔记本、添加/搜索/修改/删除卡片，以及批量导入、归类移动、去重与整理。当用户提到「艾宾浩斯」「记得」「ebbiii」「闪卡」「卡组」「加到复习本」或要求整理知识卡片时触发。
disable-model-invocation: true
---

# 记得（ebbiii）闪卡全盘管理

线上地址：`https://jide.wupengbo.pages.dev`。所有接口细节与 curl 模板见 [references/api.md](references/api.md)。

## 凭证

- `EBBIII_API_TOKEN`：个人设置页生成的长期 Bearer Token
- `EBBIII_BASE_URL`：默认 `https://jide.wupengbo.pages.dev`
- 若环境缺少 `EBBIII_API_TOKEN`，直接请用户提供，不要编造。

## 核心规则

1. **先看本子再归类（严禁乱塞默认卡组）**：添加或整理卡片前，先调 `GET /api/v1/decks` 查看现有笔记本；优先归入已有对应主题的笔记本。无合适主题或用户指定新主题时，直接传 `deck_name`（不存在会自动新建）或先 `POST /api/v1/decks`。
2. **卡片精炼标准**：每张卡 = 1 个精准 `question` + 1 个精简 `answer`（建议精简在 200 字以内，需要例句/表格时最长支持 4000 字）。
3. **查重**：添加重要知识点前，先用 `GET /api/v1/cards?q=<关键词>` 查重，已有则优先更新而非重复创建。
4. **全量查询与批量整理**：
   - 查某笔记本全部知识：`GET /api/v1/cards?deck_name=<名称>&all=true` 或 `GET /api/v1/decks/:id?include_cards=true`。
   - 批量新增 / 批量移动归类 / 批量改写 / 批量删重：统一走 `POST /api/v1/cards/batch`（`action`: `create` / `move` / `update` / `delete`）。
5. **高危确认**：执行删除笔记本（`DELETE /api/v1/decks/:id`）或批量删除卡片（`action: "delete"`）前，先向用户列出清单并确认后再执行。

## 回复格式

- 单条添加成功：`✓ 已添加到【笔记本名】：[问题摘要]`
- 批量整理完成：简明汇报操作类型、条数及涉及的笔记本名（如 `✓ 已将 8 张卡片移入【英语】`）。
