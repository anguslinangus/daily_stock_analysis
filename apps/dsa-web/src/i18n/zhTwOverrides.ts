/**
 * 台灣繁體（zh-TW）文案覆寫表，由 scripts/generate-zh-tw.mjs 讀取（執行期不使用）。
 *
 * - ZH_TW_PHRASE_OVERRIDES：「簡體片語 → 台灣用語」。腳本會在 OpenCC 轉換「之前」以佔位符
 *   保護這些片語，轉換後再換回右側的值，因此左側一律寫簡體原文，右側寫最終繁體結果，
 *   不會發生 OpenCC 先轉掉、覆寫表比對不到的情況。較長的片語優先比對。
 * - ZH_TW_UI_TEXT_KEY_OVERRIDES：針對 UI_TEXT 單一 key 的整句覆寫（例如語言選項的自稱名稱
 *   必須保持原樣，不可被轉換）。
 *
 * 修改後請執行 `npm run i18n:zh-tw` 重新產生 *.zhTW.generated.ts。
 */
export const ZH_TW_PHRASE_OVERRIDES: Readonly<Record<string, string>> = {
  // 金融 / 交易用語
  止损: '停損',
  止盈: '停利',
  市盈率: '本益比',
  市净率: '股價淨值比',
  筹码: '籌碼',
  做多: '作多',
  做空: '放空',
  空仓: '空手',
  持仓: '持股',
  仓位: '部位',
  加仓: '加碼',
  减仓: '減碼',
  金叉: '黃金交叉',
  死叉: '死亡交叉',
  换手率: '週轉率',
  利好: '利多',
  作战计划: '作戰計畫', // OpenCC twp 會轉成「作戰計劃」
  主力资金: '主力資金',
  复盘: '復盤', // OpenCC twp 會轉成「覆盤」
  实时: '即時', // OpenCC twp 會保留「實時」；台灣慣用「即時」
  // 一般台灣用語（OpenCC twp 未處理或處理不符台灣習慣者）
  账号: '帳號',
  账户: '帳戶',
  质量: '品質',
  代码: '代碼', // OpenCC twp 會轉成「程式碼」，股票代碼語境不符
  参数: '參數', // OpenCC twp 會轉成「引數」
  实例: '實例', // OpenCC twp 會轉成「例項」
  获取: '取得',
  当前: '目前',
  全局: '全域', // OpenCC twp 會轉成「全域性」
  讨论对象: '討論對象', // OpenCC twp 會把「对象」轉成「物件」
  自定义: '自訂',
  配置说明: '設定說明',
  高级: '進階',
  后台: '後台',
  台湾: '台灣', // OpenCC twp 會轉成「臺灣」
};

export const ZH_TW_UI_TEXT_KEY_OVERRIDES: Readonly<Record<string, string>> = {
  // 語言選項使用各語言自稱，不隨介面語言轉換
  'language.option.zh': '简体',
  'language.option.zhTW': '繁體',
  'language.option.en': 'EN',
  // 設定儲存列：規格寫「重設」「儲存設定」，OpenCC twp 會轉成「重置」「儲存配置」
  'settings.reset': '重設',
  'settings.saveConfig': '儲存設定',
  // 頂欄市場時鐘：規格寫「台北」，OpenCC twp 會轉成「臺北」
  'layout.marketClock.taipei': '台北',
  // 報告分頁：規格與稿子寫「消息」，OpenCC twp 會轉成「訊息」
  'report.tabs.news': '消息',
  // 首頁手機歷史清單：規格與稿子寫「查看全部」，OpenCC twp 會轉成「檢視全部」
  'home.viewAllHistory': '查看全部',
  // 作戰計畫分頁：台灣慣用「計畫」，OpenCC twp 會轉成「計劃」
  'report.plan.entryPlan': '進場計畫',
  // 台灣用語：告警 → 警示（只限導覽、頂欄與決策訊號來源；runFlow 的「告警」是嚴重度，不改）
  'layout.nav.alerts': '警示',
  'layout.route.alerts.title': '警示',
  'decisionSignals.sourceType.alert': '警示',
  // 導覽地標：台灣用語「導覽」，OpenCC twp 會轉成「導航」
  'layout.railNav': '主導覽',
  'layout.tabBarNav': '底部導覽',
};
