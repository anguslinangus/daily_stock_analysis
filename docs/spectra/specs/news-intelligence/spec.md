# news-intelligence Specification

## Purpose

定義新聞與情報的搜尋、過濾、排序與注入分析上下文的規則。實作位於 `src/search_service.py` 與情報來源相關服務。

## Requirements

### Requirement: 搜尋供應商順序與金鑰輪替

系統 SHALL 依 Bocha → Tavily → Brave → SerpAPI → Anspire → MiniMax → SearXNG 順序使用已設定的搜尋供應商；同一供應商多把金鑰 SHALL 輪替使用，錯誤 3 次以上的金鑰暫時跳過。

#### Scenario: 全部金鑰都壞

- **WHEN** 某供應商所有金鑰錯誤次數都達門檻
- **THEN** 系統重置錯誤計數

#### Scenario: 未設定搜尋供應商

- **WHEN** 沒有任何搜尋供應商可用
- **THEN** 系統跳過新聞步驟，分析繼續

### Requirement: 多維度情報蒐集

主分析流程 SHALL 透過 `search_comprehensive_intel` 蒐集最多 6 個維度：最新消息、市場分析、風險檢查、公告（僅 A 股）、財報、產業；每維度保留 3 筆，維度之間輪替供應商。

#### Scenario: A 股查公告

- **WHEN** 分析 A 股
- **THEN** 情報包含公告維度

#### Scenario: 美股社群情緒

- **WHEN** 分析美股且已設定社群情緒 API
- **THEN** 系統把 Reddit / X / Polymarket 情緒附加到新聞上下文

### Requirement: 新鮮度與查詢語言

系統 SHALL 依 `NEWS_MAX_AGE_DAYS` 與投資週期過濾舊新聞（超短線 1 天、短線 3 天、中線 7 天、長線 30 天）；A 股使用中文查詢，外股使用英文名查詢。

#### Scenario: 過濾後無結果

- **WHEN** 供應商成功回傳但結果全被過濾
- **THEN** 回傳成功、空結果，`provider="Filtered"`

#### Scenario: 全部失敗

- **WHEN** 所有供應商都失敗
- **THEN** 回傳 `success=False`，`provider="None"`

### Requirement: 情報持久化

系統 SHALL 將每個維度的搜尋結果存入 `news_intel` 表，並在分析結果標記 `news_result_count` 與 `news_evidence_present`。

#### Scenario: 情報可回查

- **WHEN** 一支股票完成分析
- **THEN** 其各維度新聞可透過 `/api/v1/history/{record_id}/news` 查詢
