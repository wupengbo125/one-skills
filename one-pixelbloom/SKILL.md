---
name: one-pixelbloom
description: Pixel Bloom 音视频工作台的 AI 操作入口。通过 Bearer HTTP API 查询和触发所有已注册工具、管理预设、跟踪任务日志与产物、浏览与读写素材库、更新下载 Cookie 及配置远端节点。当用户提到 Pixel Bloom、音视频流水线、下载视频音频、加 BGM、移字幕、TTS 配音、查工作台任务或操作素材库时使用。
disable-model-invocation: true
---

# Pixel Bloom 工作台

通过远端 HTTP API 操作 Pixel Bloom 音视频工作台。所有非管理类接口均支持 `Authorization: Bearer <token>`。

## 凭证

- 地址读取顺序: 环境变量 `PIXELBLOOM_API_URL`（生产环境已写入 `dotfiles/rc/bash/exports`），其次 `~/.config/pixelbloom/api_url`，默认 `https://pb-wupengbo.pages.dev`（Cloudflare Pages 反代，HTTPS 直通本机工作台；切备用环境可用请求头 `X-PB-Env: alt` 或路径 `/alt/...`）
- 令牌读取顺序: 环境变量 `PIXELBLOOM_API_TOKEN`，其次 `~/.config/pixelbloom/api_token`
- 缺令牌时直接请用户提供，不要编造，也不要把令牌写进仓库或技能文件

## 核心流程

1. **先查工具清单再执行**: 调 `GET /api/tools` 获取每个工具的 `id`、参数 schema（含 `required` 和默认值）、以及本机依赖状态，不要凭记忆编造参数名。
2. **先看素材路径再传参**: 涉及输入/输出路径时，先调 `GET /api/assets/list?path=<相对路径>` 确认服务器 `Asset Root` 下的真实文件与目录。
3. **触发运行并盯到终态**: 调 `POST /api/tools/<tool_id>/runs` 传 `{"preset": "...", "params": {...}}`，拿到 `run.id` 后轮询 `GET /api/runs/<run_id>`（或读 `GET /api/runs/<run_id>/log`）直到状态变为 `succeeded`、`failed` 或 `cancelled`。
4. **回报具体产物**: 任务成功后，直接回报 `artifacts` 里的相对路径与可下载链接 `<base_url>/api/assets/raw/<rel_path>?download=1`；失败时读日志末尾给出真实报错原因。

## 接口速查

所有接口均带请求头 `Authorization: Bearer $PIXELBLOOM_API_TOKEN`，JSON 请求带 `Content-Type: application/json`。

### 工具与预设

- `GET /api/tools` 列出全部工具与参数定义
- `POST /api/tools/reload` 重新扫描仓库中的 `tool.yaml`
- `GET /api/tools/<id>/presets` 列出内置与用户预设
- `POST /api/tools/<id>/presets` 保存用户预设 `{"name": "名称", "params": {...}}`
- `DELETE /api/tools/<id>/presets/<name>` 删除用户预设（内置预设只读）

### 任务运行与日志

- `POST /api/tools/<id>/runs` 启动任务 `{"preset": null, "params": {...}}`
- `GET /api/runs?tool_id=<id>&limit=50` 查看历史任务
- `GET /api/runs/<run_id>` 查看单个任务状态与 `artifacts`
- `GET /api/runs/<run_id>/log` 读取纯文本运行日志（流式事件见 `/api/runs/<run_id>/stream`）
- `POST /api/runs/<run_id>/cancel` 取消运行中任务
- `POST /api/runs/<run_id>/rerun` 按原参数重跑

### 素材库（相对 `Asset Root`）

- `GET /api/assets/list?path=<dir>` 列出目录内容
- `GET /api/assets/file?path=<file>` 读取文本文件（如 `.lrc`、`.srt`、`.txt`、`.yaml`）
- `POST /api/assets/file` 写入文本文件 `{"path": "...", "content": "..."}`
- `POST /api/assets/mkdir` 新建目录 `{"path": "<父目录>", "name": "<目录名>"}`
- `POST /api/assets/rename` 重命名 `{"path": "...", "name": "..."}`
- `POST /api/assets/delete` 删除文件或目录 `{"path": "..."}`（高危，执行前向用户确认）
- `POST /api/assets/upload?path=<dir>&filename=<name>` 上传二进制文件（原始请求体，上限 500 MB）
- `GET /api/assets/raw/<rel_path>?download=1` 下载单个产物
- `GET /api/assets/zip?path=<dir>` 打包下载整个目录

### 下载器 Cookie 与远端节点

- `GET /api/pili/status` 查看各平台 Cookie 就绪状态
- `POST /api/pili/cookies` 更新平台 Cookie `{"platform": "youtube|bilibili|douyin|tiktok|netease|ytmusic", "content": "..."}`
- `GET /api/remote-targets` 列出远端 SSH/Kaggle 节点
- `PUT /api/remote-targets/<id>` 新增或更新节点 `{"name": "...", "host": "...", "port": 22, "user": "root", "password": "...", "remote_dir": "/kaggle/working"}`
- `POST /api/remote-targets/<id>/test` 测试节点 SSH 连通性与目录

## 边界

- 只使用 Bearer Token，不碰登录口令。`/api/auth/password` 与 `/api/tokens*` 仅限用户在浏览器或服务器 CLI 操作。
- 删除素材（`/api/assets/delete`）或覆盖已有重要产物前，先向用户列出路径确认后再执行。
