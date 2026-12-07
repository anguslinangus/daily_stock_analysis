# 数据源稳定性与故障处理图示

本文面向用户、部署者和维护者，说明 DSA 已接入的数据源如何参与分析、选股和大盘复盘，以及当数据源失败时系统会怎么降级。

核心原则：先用项目已经接入并验证过的数据源，把失败路径讲清楚；新增外部数据源应放在第二阶段，避免先扩大维护面。

当前支持的市场为港股、美股、日股、韩股和台股；陆股（沪深京 A 股）及其专用数据源已移除，旧 `.env` 中遗留的 A 股数据源配置项会被忽略。

## 一句话答复用户

如果遇到“数据源失败”，通常不是系统只能用一个源，而是免费源被限流、上游接口临时变更、网络抖动或当前市场/标的不支持。DSA 已经内置多数据源 fallback，会按场景自动尝试下一个源；如果你希望更稳定，建议为常用市场配置一个凭证型数据源：

- 港股：配置 `FUTU_OPEND_HOST` 后，Futu 可作为港股实时与基本面主源；`FUTU_HK_REALTIME_SOURCE_PRIORITY`（默认 `futu,longbridge,yfinance`）控制港股实时行情顺序，Longbridge、YFinance 保留为 fallback；旧配置中的 `akshare` 条目会被忽略并记录一次警告。OpenD 未运行或 5 秒内未完成协议就绪时本次请求直接回退，并在 5 分钟内跳过 Futu，避免整轮分析阻塞。YFinance 港股行情可能有约 15 分钟延迟。
- 美股：配置 `LONGBRIDGE_*` 后可优先使用 Longbridge，YFinance 保留实时主链 fallback；Finnhub、AlphaVantage 只在已有主源报价后补充字段或参与日线链，不能在 Longbridge/YFinance 全部失败时独立返回实时报价。
- 日股 / 韩股 / 台股：通过 YFinance 获取行情与基本面（如 `7203.T`、`005930.KS`、`2330.TW`）；台股三大法人数据另由 TWSE / TPEx 公开接口提供。

## 已接入数据源矩阵

| 场景 | 已接入源 | 默认使用方式 | 失败处理 |
| --- | --- | --- | --- |
| 港股 | Futu、Longbridge、YFinance | 配置 `FUTU_OPEND_HOST` 后 Futu 作为实时与基本面主源，按 `FUTU_HK_REALTIME_SOURCE_PRIORITY`（默认 `futu,longbridge,yfinance`）顺序尝试 | Futu 失败时回退 Longbridge / YFinance；Longbridge 冷却或失败时继续回退 YFinance（可能有约 15 分钟延迟） |
| 美股 | Longbridge、YFinance、Finnhub、AlphaVantage、Stooq | 配置 Longbridge 凭证后参与美股日线/实时主链；YFinance 保持实时基础 fallback；Finnhub/AlphaVantage 可补充已有报价字段并参与日线链 | Longbridge 冷却或失败时实时主链回退 YFinance；两者都失败时不把补充源伪装成可独立返回报价的 fallback |
| 日股 / 韩股 / 台股 | YFinance；台股三大法人另用 TWSE T86 / TPEx OpenAPI | 行情、日线与基本面走 YFinance | 单源失败返回 fetch_failed 并记录诊断；TWSE / TPEx 按市场独立熔断 |
| 选股快照 | YFinance（美股 S&P 500 股票池） | 选股仅支持 `market=us` | 选股引擎维护 source health；状态接口透出 snapshot/daily health |
| 选股日线补特征 | `DataFetcherManager` | 选股引擎优先复用现有日线与缓存链路 | 现有链路失败后才回到引擎自身的日线源 |

Stooq 兜底报价使用报价日期之前最近一条日线的收盘价计算涨跌额、涨跌幅和振幅。如果报价日期缺失或无法取得有效昨收，Stooq 仍返回最新价格，其自身的衍生字段留空。行情管理器随后可能从已配置的其他美股行情源补充振幅。

## 统一数据能力只读契约

Web/API 提供 `GET /api/v1/data/overview` 和等价别名 `GET /api/v1/data/capabilities`，用于把数据源能力、数据集质量和场景优先级以同一个只读结构暴露给首页看板、数据中心、个股详情、自选和选股页面。

首版契约只读取配置和 `DataFetcherManager` 的 fetcher 快照，不触发外部行情请求，也不返回任何原始密钥。响应分三层：

- `providers`：每个 provider 的 `enabled`、`configured`、`status`、`markets`、`datasets`、精确的 `dataset_markets` 和非敏感 warning。`markets` 与 `datasets` 只是聚合索引，不能推断为笛卡尔积；例如 Futu 只声明港股的实时、日线与基本面，Longbridge 只声明港美股的实时与日线。Finnhub/AlphaVantage 的美股报价 handler 当前只在 Longbridge/YFinance 已返回主报价后补字段，因此不声明 `quote.realtime` 独立路由能力。
- `datasets`：`quote.realtime`、`kline.daily`、`index.daily`、`market.overview`、`financial.snapshot`、`news.events`、`strategy.screening`、`alert.monitor`、`portfolio.account` 的 `status/source/fallback_from/stale/warnings`；其中 `quote.realtime`、`kline.daily`、`market.overview` 和 `financial.snapshot` 都聚合市场级 coverage，避免把单市场健康度误报成全局可用。YFinance 的港股实时声明对应其实际 `.HK` 执行路径；未配置 OpenD 时 HK priority 与运行时一致地跳过 Futu；美股个股实时也按当前请求可用性跳过处于连接冷却的 Longbridge，使 YFinance 成为实际主源而不是伪 fallback。任何按运行时顺序尝试的数据集在首个优先源尚未探测且没有更具体的 open breaker 证据时保持 `unknown`，不会越过它宣称后续源已被选中。`alert.monitor` 只有在开关启用且当前 API 进程的 scheduler 已实际注册并运行 `agent_event_monitor` 时才为 `ok`；开关关闭返回 `agent_event_monitor_disabled`，scheduler 未运行则返回 `agent_event_monitor_not_running`。
- `priorities`：`hk.realtime`、`us.realtime`、`daily.generic`、`market.overview`、`screening.snapshot`、`news.events` 的当前 source order；`daily.generic` 与运行时一样先排除当前请求不可用或处于连接冷却的 fetcher，不把已跳过的数据源记录成 fallback。
- `index.daily` 只声明 `us` coverage：美股指数只声明当前能够接收指数 symbol 的 YFinance；Finnhub 当前 fetcher 会拒绝指数 symbol，因此不作为伪 fallback。

其中 `unknown` 表示尚未执行运行态探测，`unconfigured` 表示缺少必要配置，`degraded` 表示前置优先源不可用但后续源仍可消费。选股 source health 在冷启动、成功数和失败数都为 0 时保持 `unknown`，不会把尚未调用的数据源提前标成 `ok`。后续 Data Center 可以在同一结构上追加 last_success、coverage、cooldown 和运行历史，不需要各页面各自维护数据质量口径。

## 总体链路图

```mermaid
flowchart TD
    Q[用户触发分析/选股/大盘复盘] --> S{场景}

    S --> D[个股日线与技术面]
    S --> R[实时行情]
    S --> A[选股]
    S --> M[大盘复盘]

    D --> C[本地 stock_daily 缓存]
    C -->|命中且新鲜| COK[复用缓存]
    C -->|缺失或过期| DM{市场}
    DM -->|港股| HK[Futu if configured -> Longbridge -> YFinance]
    DM -->|美股| US[Longbridge/YFinance -> Finnhub/AlphaVantage -> Stooq]
    DM -->|日股/韩股/台股| JKT[YFinance]

    R --> RH[FUTU_HK_REALTIME_SOURCE_PRIORITY: futu -> longbridge -> yfinance]
    R --> RU[US: Longbridge -> YFinance]

    A --> AS[Snapshot: YFinance S&P 500 股票池]
    A --> AD[Daily features: DSA DataFetcherManager]

    M --> MR[MARKET_REVIEW_REGION: hk/us/jp/kr/tw 指数 via YFinance]

    HK --> QL[质量标记: source/fallback/stale/fetch_failed]
    US --> QL
    JKT --> QL
    RH --> QL
    RU --> QL
    AS --> QL
    AD --> QL
    MR --> QL
```

## 失败与降级图

```mermaid
flowchart LR
    A[请求某个数据块] --> B{当前源成功且数据有效?}
    B -->|是| OK[返回数据并记录 source]
    B -->|否| E[记录失败原因]
    E --> F{还有下一个可用源?}
    F -->|有| N[切换到下一源]
    N --> B
    F -->|没有| C{有 last-good cache?}
    C -->|有| STALE[返回 stale/fallback 数据并提示降级]
    C -->|没有| FAIL[返回 fetch_failed/稳定空态]

    E --> H{同源连续失败达到阈值?}
    H -->|是| CB[短期熔断该源]
    H -->|否| KEEP[保留在候选链中]
    CB --> SKIP[后续请求先跳过该源]
    SKIP --> RECOVER[冷却后半开探测恢复]
```

当前日线源熔断策略为连续失败 3 次后短期冷却约 5 分钟。它的目的不是永久禁用数据源，而是避免一个短时间不可用的源拖慢整批分析。

## 选股链路

选股仅支持美股（`market=us`），快照使用 YFinance 拉取 S&P 500 股票池；`market=cn` 返回 422。原热点题材接口 `/api/v1/screening/hotspots` 已移除。

```mermaid
flowchart TD
    UI[Web 选股入口] --> API[/api/v1/screening/]

    API --> SCREEN{screen}
    SCREEN --> ENV[注入 DSA LLM 与数据源运行环境]
    ENV --> CACHE{5 分钟内有成功快照?}
    CACHE -->|yes| RESULT
    CACHE -->|no| SNAP[YFinance 美股 snapshot]
    ENV --> DAILY[DSA provider context]
    DAILY --> DFM[DataFetcherManager: Longbridge/YFinance/Finnhub/AlphaVantage]
    SNAP --> RESULT[候选股 + source_errors/warnings/llm_parse_errors]
    DFM --> RESULT
```

## 推荐配置档

### 免费模式

适合个人试用，依赖 YFinance 等免费源自动 fallback。优点是不需要 token；缺点是更容易遇到上游限流，港股行情可能有约 15 分钟延迟。无需额外配置。

### 港股稳定模式

适合以港股为主的组合。本机运行 Futu OpenD 后配置：

```env
FUTU_OPEND_HOST=127.0.0.1
FUTU_HK_REALTIME_SOURCE_PRIORITY=futu,longbridge,yfinance
```

### 港股 / 美股稳定模式

适合港美股组合、持仓和个股分析。Longbridge 配置后优先参与港美股链路；YFinance、Finnhub、AlphaVantage 作为兜底。

```env
LONGBRIDGE_OAUTH_CLIENT_ID=your_client_id
LONGBRIDGE_OAUTH_TOKEN_CACHE_B64=your_token_cache_base64

FINNHUB_API_KEY=your_finnhub_key
ALPHAVANTAGE_API_KEY=your_alphavantage_key
```

如果仍使用 Legacy Longbridge 凭证，也可以继续配置：

```env
LONGBRIDGE_APP_KEY=your_app_key
LONGBRIDGE_APP_SECRET=your_app_secret
LONGBRIDGE_ACCESS_TOKEN=your_access_token
```

## 用户可见提示建议

对外沟通时建议区分三类情况：

| 情况 | 建议提示 |
| --- | --- |
| 单个源失败但 fallback 成功 | 本次使用了降级数据源，分析仍可继续；报告中会标记实际成功源。 |
| 多个源失败但有缓存 | 实时源不可用，本次使用上一次成功缓存；结论会降低置信度。 |
| 全部源失败且无缓存 | 当前数据不可用，请稍后重试。港股可检查 Futu OpenD 是否运行及 Longbridge 凭证；美股可检查 Longbridge；日韩台股可检查 YFinance 网络连通性。 |

### 新闻面证据缺失的报告标注（已实现）

报告会区分新闻检索**未执行**和**执行后零命中**，分别渲染对应提示：

> 未配置搜索渠道，本次分析未纳入新闻面证据。

> 本次未获取到可用的新闻面数据，以下结论未纳入新闻维度证据。

覆盖 dashboard、brief、个股与日报四个渲染路径，以及历史 Markdown、分享图片和 Web
报告详情；中文、英文、韩文报告使用各自的披露文案。该提示的判定独立于模型输出：
即使 LLM 按 schema 写出了 `market_sentiment` / `hot_topics`，只要检索零命中就照常提示，
避免出现「展示模型生成的情绪判断、却隐瞒无新闻证据」这一组合。

判定依据是 `AnalysisResult.news_result_count`：

| 取值 | 含义 | 是否提示 |
| --- | --- | --- |
| `None` | 未执行检索（未配置搜索渠道） | **是**——明确说明本次分析没有新闻面证据 |
| `0` | 执行了检索但零命中（搜索源限流、全部失败等） | **是** |
| `> 0` | 正常拿到新闻 | 否 |

新记录会把该三态值随分析结果持久化，保证实时报告和历史报告一致。旧记录若没有保存
`news_result_count`，其新闻检索状态只能视为未知，历史展示保持原样，不会倒推为“未配置搜索渠道”。

## 后续可做的产品化增强

1. 数据源 Doctor 页面：展示每个源最近成功时间、失败原因、熔断状态和下一次恢复探测时间。
2. 一键推荐配置：根据市场选择生成 `.env` 片段，例如“港股稳定模式”“港美股稳定模式”“免费模式”。
3. 选股状态面板：直接展示 snapshot/daily source health，让用户知道是哪个源出问题。
4. 批量任务限速策略：对免费源自动降低并发，优先复用本地日线缓存，减少触发上游限流。
5. 可选商业源接入：只有在现有 Futu / Longbridge / Finnhub / AlphaVantage 仍不能覆盖需求时，再考虑新增 Twelve Data、Massive/Polygon、Nasdaq Data Link 等源。

## 基本面耗时诊断

基本面调用的 `duration_ms` 表示本次调用实际等待的毫秒数，使用单调时钟计时，包括成功、异常、等待超时和线程池拒绝。它不表示配置的超时预算；线程池已满时通常会快速返回。超时只停止当前等待，不证明后台请求已退出，因此不能单凭耗时是否等于预算判断请求“挂死”。本次诊断修复不改变线程槽位和取消语义。本说明没有对应英文专题文档。

## 基本面超时与后台任务

基本面 fetch 超时只结束本轮等待，Python 线程中的第三方调用仍可能继续运行。每个管理器的 8 个后台槽位只在真实任务结束后释放，不能把“返回 timeout”当作取消成功。彻底回收永久挂起的第三方调用仍需底层网络 timeout 或单独设计进程隔离。本节为中文专题说明，没有对应英文文档。

## 官方资料

- Futu OpenAPI: https://openapi.futunn.com/
- Longbridge OpenAPI: https://open.longportapp.com/
- Finnhub API: https://finnhub.io/docs/api
- Alpha Vantage API: https://www.alphavantage.co/documentation/
