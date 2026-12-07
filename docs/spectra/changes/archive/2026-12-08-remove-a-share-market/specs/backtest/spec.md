## REMOVED Requirements

### Requirement: ETF 輪動

**Reason**: The ETF rotation pool, safe asset, and trading calendar are all mainland A-share ETFs and the `cn` calendar, which are no longer supported.
**Migration**: `--etf-rotation` and the `ETF_ROTATION_*` keys are removed. Existing `reports/etf_rotation_*.md` files stay on disk untouched. A US ETF rotation, if wanted, is a new change.
