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

---
### Requirement: 多維度情報蒐集

The main analysis flow SHALL collect up to 5 dimensions through `search_comprehensive_intel`: latest news, market analysis, risk check, earnings, and industry; each dimension keeps 3 results and dimensions rotate providers. The A-share announcement dimension SHALL NOT be collected.

#### Scenario: No announcement dimension

- **WHEN** a US stock such as `AAPL` is analysed
- **THEN** the intel contains no announcement dimension and no query targets A-share announcement sites

#### Scenario: 美股社群情緒

- **WHEN** a US stock is analysed and the social sentiment API is configured
- **THEN** the system appends Reddit / X / Polymarket sentiment to the news context

---
### Requirement: 新鮮度與查詢語言

The system SHALL filter old news by `NEWS_MAX_AGE_DAYS` and the investment horizon (ultra-short 1 day, short 3 days, medium 7 days, long 30 days). Queries SHALL keep the existing per-market query rules for hk, us, jp, kr, and tw stocks (foreign stocks query by English name); the rule that A-shares query by Chinese name SHALL be removed and no query SHALL assume a mainland A-share.

#### Scenario: 過濾後無結果

- **WHEN** a provider succeeds but every result is filtered out
- **THEN** the search returns success with empty results and `provider="Filtered"`

#### Scenario: 全部失敗

- **WHEN** every provider fails
- **THEN** the search returns `success=False` and `provider="None"`

---
### Requirement: 情報持久化

系統 SHALL 將每個維度的搜尋結果存入 `news_intel` 表，並在分析結果標記 `news_result_count` 與 `news_evidence_present`。

#### Scenario: 情報可回查

- **WHEN** 一支股票完成分析
- **THEN** 其各維度新聞可透過 `/api/v1/history/{record_id}/news` 查詢
