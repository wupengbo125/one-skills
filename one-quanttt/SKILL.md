---
name: one-quanttt
description: 财神到·个人量化工作台（quanttt）的 HTTP API 控制入口。用于查今日选股、跑选股/回测/数据任务、推同花顺自选分组、管模拟盘、查/改 LightGBM 参数与因子库、管港股网格与到价提醒、切飞书通知和测接口连通。用户说“查今天选股”“跑一下某策略”“推同花顺”“看看模拟盘”“加个港股提醒”“查 quanttt”“连开发环境”时使用。
disable-model-invocation: true
---

# 财神到 · 个人量化工作台（quanttt）

通过工作台自带的 HTTP JSON API 远程查询与控制量化任务。

## 环境与鉴权

支持两套独立环境（均通过 Cloudflare Pages + KV Tunnel 固定 HTTPS 暴露，全球直连）：

- **生产环境（`prod`，默认，一直在线）**：`https://quanttt-wupengbo.pages.dev`（环境变量 `QUANTTT_URL` + `QUANTTT_API_TOKEN`，已写入 `dotfiles/rc/bash/exports`；国内直连备用 `http://210.16.182.140:8888`）
- **开发环境（`dev`，仅在用户明确指定「开发环境 / dev」时使用）**：`https://quanttt-dev-wupengbo.pages.dev`（环境变量 `QUANTTT_URL_DEV` + `QUANTTT_API_TOKEN_DEV`）
- 本机/开发机一键开启云端隧道：`./q tunnel prod` / `./q tunnel dev`（状态：`./q tunnel status`）

凭证读取顺序（未指定环境时默认用 `prod`）：

- 优先读对应环境变量：`prod` 用 `QUANTTT_URL` + `QUANTTT_API_TOKEN`，`dev` 用 `QUANTTT_URL_DEV` + `QUANTTT_API_TOKEN_DEV`
- 其次读本机私有配置：`~/.config/quanttt/envs.json`（键 `prod` / `dev`），或单文件 `~/.config/quanttt/token` 与 `~/.config/quanttt/dev_token`
- 本机若缺对应环境的令牌，直接向用户索取，不要编造，也不要把明文令牌写进技能或代码仓库
- 所有业务接口统一使用 `POST` + `Content-Type: application/json` + `Authorization: Bearer <TOKEN>`
- 成功返回 HTTP `200` 与原始 JSON 数据；失败返回 `4xx/5xx` 与 JSON 字符串错误信息

```bash
# 默认生产环境；切开发环境时改用 QUANTTT_URL_DEV / QUANTTT_API_TOKEN_DEV（或 ~/.config/quanttt/dev_token）
QUANTTT_URL="${QUANTTT_URL:-https://quanttt-wupengbo.pages.dev}"
QUANTTT_API_TOKEN="${QUANTTT_API_TOKEN:-$(cat ~/.config/quanttt/token 2>/dev/null)}"
curl -sS -X POST "$QUANTTT_URL/api/today" \
  -H "Authorization: Bearer $QUANTTT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

## 接口清单

### 1. 概览、选股与行情

- `/api/home` `{}`：一次性拉取全量状态（模块目录、任务列表、今日候选、最新信号、因子摘要、模拟盘、港股提醒、飞书开关、环境状态）
- `/api/today` `{"day": "YYYYMMDD"}`：查指定日期（留空为最新交易日）的选股候选与分组结果
- `/api/signals` `{}`：最新尾盘/盘后/模型信号摘要
- `/api/kline` `{"code": "000001.SZ", "days": 90}`：查单只股票日线 K 线数据
- `/api/data` `{"table": "", "page": 0}`：分页浏览本地数据表

### 2. 任务执行与调度

- `/api/run` `{"id": "<uuid>", "module": "<module_id>", "action": "run", "params": {}, "parent": ""}`：异步触发任意模块任务；`id` 必须为唯一字符串，提交后轮询 `/api/detail`
- `/api/jobs` `{}`：列出最近任务记录
- `/api/detail` `{"id": "<job_id>"}`：查单个任务状态、日志、产物与结果表
- `/api/toggle` `{"module": "<module_id>", "enabled": true}`：启停定时任务模块

常用 `module` ID：

- 自动选股：`smooth_bounce`（丝滑回踩·尾盘自动）、`swing_wave`（多头波段·盘后自动）、`momentum_pullback`（动量回调·盘后自动）、`limitup_copy`（涨停复制·盘后自动）
- 手动选股：`smooth_trend`（平滑上升）、`volume_surge`（量价突破）、`drop_sideways`（急跌横盘）、`pullback_surge`（缩量首阳）
- 板块与行业：`concept_rotation`（概念轮动）、`industry_rpp`（行业低位排名）
- 回测/模拟盘策略：`dual_ma`、`momentum_rotation`、`bollinger_reversion`、`rsi_oversold`
- 模型与运维：`lgbm`、`factor`、`factor_screen`、`day_sync`、`week_sync`、`verify`、`closing`、`postmarket`、`hk_grid`、`worship`

### 3. 同花顺自选推送

- `/api/ths/push` `{"codes": ["000001.SZ"], "group": "丝滑回踩", "job_id": "", "mode": "replace"}`
  - `mode="replace"`（默认）：整组覆盖推送，适合把某个策略的整批选股结果同步到同名分组
  - `mode="append"`：向目标分组追加单只或多只股票，不删除分组里已有股票，适合单股推入所属策略目录
  - 也可只传 `job_id` 与 `group`，直接从指定任务的结果表提取股票推送

### 4. 策略模拟盘

- `/api/papers` `{}`：列出所有模拟盘
- `/api/paper/start` `{"module": "dual_ma", "initial_cash": 100000, "benchmark": "000300.SH", "name": "双均线一号"}`：创建并启动模拟盘
- `/api/paper/step` `{"id": ""}`：推进指定模拟盘（留空则推进全部运行中模拟盘）一个交易日
- `/api/paper/status` `{"id": "<id>", "status": "running|paused|stopped"}`：修改状态
- `/api/paper/stop` `{"id": "<id>"}`：停止模拟盘
- `/api/paper/delete` `{"id": "<id>"}`：删除模拟盘

### 5. LightGBM 参数与因子库

- `/api/config/get` `{}`：读取当前 `lgbm/config.yaml` 参数与字段定义
- `/api/config/save` `{"params": {...}}`：保存 LightGBM 配置参数
- `/api/config/backup` `{}`：备份当前配置
- `/api/factors` `{}`：查看因子库摘要与自定义挖掘因子
- `/api/factors/save` `{"name": "my_fac", "formula": "...", "hypothesis": "..."}`：保存自定义因子
- `/api/factors/delete` `{"name": "my_fac"}`：删除自定义因子

### 6. 港股网格与到价提醒

- `/api/hk/refresh` `{}`：刷新港股实时行情
- `/api/hk/save` `{"symbol": "00700.HK", "name": "腾讯控股", "base_price": 400, "threshold": 0.05}`：新增或更新网格标的
- `/api/hk/delete` `{"symbol": "00700.HK"}`：删除网格标的
- `/api/hk/alerts` `{}`：列出所有港股到价提醒
- `/api/hk/alert/save` `{"id": "", "symbol": "00700.HK", "name": "腾讯控股", "direction": "below|above", "target_price": 380, "note": "", "enabled": true}`：新增或更新提醒（新增时留空 `id`）
- `/api/hk/alert/delete` `{"id": "<alert_id>"}`：删除提醒

### 7. 飞书通知、连通测试与财神殿

- `/api/notify/get` `{}`：查看飞书推送开关（`closing_feishu`、`postmarket_feishu`、`hk_feishu`）
- `/api/notify/save` `{"closing_feishu": true, "postmarket_feishu": true, "hk_feishu": true}`：更新飞书推送开关
- `/api/env/get` `{}`：查看已配置密钥状态（脱敏，不返回明文）
- `/api/env/test-ai` `{"values": {}}`：测试 AI 模型接口连通性
- `/api/env/test-source` `{"source": "tushare|fuyao", "values": {}}`：测试行情数据源连通性
- `/api/env/test-feishu` `{"values": {}}`：发送测试消息验证飞书 Webhook
- `/api/worship` `{}` / `/api/worship/offer` `{"deity": "", "note": ""}`：查看或记录上香

## 限制与约定

- `/api/token`、`/api/env/save` 仅限浏览器会话操作，Bearer 令牌调用会返回 `403`；`/api/logout`、`/api/revoke` 会返回 `400`。
- 手动运行任一选股策略后，后端会自动把结果合并进当日选股候选池，任务完成后直接调 `/api/today` 即可读取。
- 触发写操作或耗时任务前，先确认目标环境（`prod` 或 `dev`）与参数（如股票代码、分组名、策略 ID），避免误覆写同花顺分组或误删模拟盘。
