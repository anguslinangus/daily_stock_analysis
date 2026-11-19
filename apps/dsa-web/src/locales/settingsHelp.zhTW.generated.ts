// 此檔案由 scripts/generate-zh-tw.mjs 自動產生，勿手改，執行 npm run i18n:zh-tw 重新產生。
// 來源：zh 文案經 OpenCC s2twp 轉換並套用 src/i18n/zhTwOverrides.ts。

import type { SettingsHelpContent } from './settingsHelp';

export const SETTINGS_HELP_ZH_TW: { help: Record<string, SettingsHelpContent>; fallbackTitle: string } = {
  "help": {
    "settings.base.STOCK_LIST": {
      "title": "自選股列表",
      "summary": "設定需要分析的股票代碼列表，是手動分析、定時任務和通知報告的基礎輸入。",
      "usage": "多個股票代碼推薦使用英文逗號分隔；從表格或聊天中貼上時，也會識別中文逗號、頓號、分號、空格和換行，並在儲存後規範為英文逗號。",
      "valueNotes": [
        "定時模式每次觸發前會重新讀取目前儲存的 STOCK_LIST。",
        "如果命令列臨時傳入 --stocks，只影響本次手動執行，不會鎖定後續計畫任務。",
        "郵件分組裡的 STOCK_GROUP_N 應寫成 STOCK_LIST 的子集，只影響郵件收件人，不改變分析範圍。"
      ],
      "impact": [
        "影響主分析任務、市場報告中的個股範圍、通知推播內容和歷史報告記錄。"
      ],
      "notes": [
        "儲存後的 STOCK_LIST 會統一寫成英文逗號分隔。",
        "修改後儲存設定即可供後續任務讀取。"
      ]
    },
    "settings.ai_model.GENERATION_BACKEND": {
      "title": "分析生成方式",
      "showFieldKey": false,
      "summary": "決定系統用哪種方式生成個股分析、大盤復盤和普通文字回覆。",
      "usage": "通常保持「預設模型設定」。只有在本機已安裝並登入對應 CLI，且你信任它處理分析內容時，才選擇本地 CLI 生成方式（實驗）。",
      "valueNotes": [
        "本地 CLI 生成方式是本機啟動的命令列程式，不等於離線模型；背後的服務可能處理股票代碼、新聞、持股上下文、分析請求和報告草稿。",
        "Docker、雲伺服器、CI 不天然擁有你本機的登入狀態；DSA 不讀取 Codex/Claude/OpenCode 登入憑據檔案，但對應 CLI 自己可能使用它的登入狀態。"
      ],
      "impact": [
        "影響普通分析、大盤復盤和文字生成入口，不改變問股助手的工具執行規則。"
      ],
      "notes": [
        "想恢復預設行為，選擇「預設模型設定」並儲存設定。",
        "本地 CLI 生成方式目前仍是實驗能力；如果輸出不穩定或經常失敗，請設回預設模型設定。",
        "預設模型設定會繼續使用現有 API Key、模型通道和備用模型設定。"
      ],
      "examples": []
    },
    "settings.ai_model.GENERATION_FALLBACK_BACKEND": {
      "title": "備用生成方式",
      "showFieldKey": false,
      "summary": "決定本地 CLI 生成失敗後，是直接報錯，還是再嘗試預設模型設定。",
      "usage": "選擇「停用」表示失敗就報錯；選擇「預設模型設定」表示再嘗試你已經設定好的普通模型。",
      "valueNotes": [
        "如果只是想設定主模型失敗後的備用模型，請使用「備選模型」，不是這個欄位。",
        "主生成方式本身就是預設模型設定時，這個欄位不會額外生效。"
      ],
      "impact": [
        "不改變現有備用模型順序，也不會影響通道編輯器裡的模型設定。"
      ],
      "notes": [
        "希望本地 CLI 失敗後立刻暴露錯誤時選擇「停用」；希望繼續嘗試雲端模型時選擇「預設模型設定」。"
      ],
      "examples": []
    },
    "settings.ai_model.OPENCODE_CLI_MODEL": {
      "title": "OpenCode CLI 模型",
      "showFieldKey": true,
      "summary": "可選：指定 DSA 呼叫 OpenCode run 時傳給 --model 的模型名。",
      "usage": "僅在「分析生成方式」選擇 OpenCode CLI 時生效。留空時 DSA 不傳 --model，使用你本機 OpenCode 的預設模型設定。",
      "valueNotes": [
        "模型是否可用、如何認證由你本機的 OpenCode 設定負責。",
        "設定時該值會作為單個 argv 參數傳給 OpenCode，不能包含空白或 shell 元字元。"
      ],
      "impact": [
        "影響普通分析、大盤復盤和文字生成的 OpenCode CLI 呼叫，不影響問股助手。"
      ],
      "examples": [
        "OPENCODE_CLI_MODEL=provider/model"
      ]
    },
    "settings.ai_model.GENERATION_BACKEND_TIMEOUT_SECONDS": {
      "title": "生成逾時（秒）",
      "summary": "限制一次模型生成最多等待多久。",
      "usage": "預設 300 秒，主要用於本地 CLI 這類命令列生成方式。",
      "valueNotes": [
        "逾時後會停止本次生成，並在日誌裡記錄明確的逾時錯誤。"
      ]
    },
    "settings.ai_model.GENERATION_BACKEND_MAX_OUTPUT_BYTES": {
      "title": "最大輸出大小（位元組）",
      "summary": "限制一次本地命令列生成可讀取的輸出大小。",
      "usage": "預設 1048576 位元組。超過限制時會停止解析，並記錄「輸出過大」錯誤。",
      "valueNotes": [
        "日誌只展示脫敏後的片段，不展示完整分析內容、環境變數、金鑰或本機路徑。"
      ]
    },
    "settings.ai_model.GENERATION_BACKEND_MAX_CONCURRENCY": {
      "title": "模型生成最大並行",
      "summary": "限制同時進行的模型生成任務數量。",
      "usage": "預設 1。使用本地 CLI 生成方式時，實際並行還會受「本地命令列最大並行」限制。",
      "valueNotes": [
        "使用預設模型設定時，這個欄位不會改變分析任務執行緒數。"
      ]
    },
    "settings.ai_model.LOCAL_CLI_BACKEND_MAX_CONCURRENCY": {
      "title": "本地命令列最大並行",
      "summary": "限制同時啟動多少個本地命令列生成程式。",
      "usage": "預設 1，避免同時啟動多個本地 CLI 程式導致機器變慢或輸出互相干擾。",
      "valueNotes": [
        "最終並行不會超過「模型生成最大並行」。"
      ]
    },
    "settings.ai_model.LITELLM_MODEL": {
      "title": "主模型",
      "summary": "指定普通分析流程預設使用的 LLM 模型。",
      "usage": "推薦使用 provider/model 格式，例如 deepseek/deepseek-v4-flash、gemini/gemini-3.6-flash 或 ollama/qwen3:8b。",
      "valueNotes": [
        "系統設定優先順序為 LITELLM_CONFIG > LLM_CHANNELS > legacy provider keys。",
        "如果留空，系統會嘗試根據已設定的 API Key 或通道宣告自動推斷。",
        "Agent 可通過 AGENT_LITELLM_MODEL 單獨指定模型；留空時繼承主模型。"
      ],
      "impact": [
        "影響普通個股分析、大盤復盤、報告生成，以及未單獨覆蓋模型的 Agent 呼叫。"
      ],
      "notes": [
        "無 provider 前綴時，LiteLLM 可能無法判斷應該使用哪組 API Key。",
        "Ollama 本地模型應配合 OLLAMA_API_BASE 或 Ollama 通道使用，不要誤用 OPENAI_BASE_URL。"
      ]
    },
    "settings.ai_model.LLM_CHANNELS": {
      "title": "LLM 通道列表",
      "summary": "宣告多個模型通道，用於多 provider、多 Key、備用模型和視覺化通道管理。",
      "usage": "填寫逗號分隔的通道名，例如 deepseek,aihubmix；每個通道再設定 LLM_<NAME>_BASE_URL、LLM_<NAME>_API_KEY(S)、LLM_<NAME>_MODELS 等欄位。",
      "valueNotes": [
        "啟用通道模式後，同層執行時優先讀取通道設定。",
        "在 Docker 或 GitHub Actions 中顯式注入的環境變數會覆蓋 Web 設定頁寫入的 .env。",
        "通道編輯器儲存時只更新本次提交的 key，不會靜默遷移整個舊設定。"
      ],
      "impact": [
        "影響主模型、Agent 模型、fallback 模型和 Vision 模型的可選來源。"
      ],
      "notes": [
        "不要把極簡 legacy key 和 Channels 混用後期待兩邊同時生效。",
        "自訂通道名在 GitHub Actions 中通常還需要 workflow 顯式對映對應環境變數。"
      ]
    },
    "settings.ai_model.AGENT_LITELLM_MODEL": {
      "title": "Agent 主模型",
      "summary": "為問股、策略 Agent 等 Agent 流程單獨指定模型。",
      "usage": "使用 provider/model 格式。留空時繼承普通分析主模型；裸模型名會按相容邏輯歸一到 openai/<model>。",
      "valueNotes": [
        "適合給 Agent 使用推理能力更強或上下文更長的模型。",
        "該欄位只影響 Agent 流程，不會改變普通個股分析的主模型。"
      ],
      "impact": [
        "影響預設模型問股、策略選擇和相關工具呼叫。"
      ],
      "notes": [
        "請確認該模型存在於已啟用通道、YAML 路由或 legacy provider key 可達範圍內。"
      ]
    },
    "settings.ai_model.LITELLM_FALLBACK_MODELS": {
      "title": "備用模型",
      "summary": "主模型失敗時按順序嘗試的備用模型列表。",
      "usage": "多個模型使用英文逗號分隔，推薦仍使用 provider/model 格式。",
      "valueNotes": [
        "備用模型只在主模型失敗、逾時或回應不可用時使用。",
        "通道編輯器儲存時會清理已不可達的託管 provider 模型引用。"
      ],
      "impact": [
        "提升 LLM 呼叫失敗時的可用性，但可能增加跨 provider 成本和回應差異。"
      ],
      "notes": [
        "不要把主模型重複加入備用模型列表。"
      ]
    },
    "settings.ai_model.LITELLM_CONFIG": {
      "title": "進階模型路由 YAML",
      "summary": "指定 LiteLLM 原生 YAML 路由檔案，適合複雜路由、限流和專家設定。",
      "usage": "填寫專案可存取的 YAML 檔案路徑，例如 ./litellm_config.yaml。",
      "valueNotes": [
        "可解析且包含 model_list 時，優先順序高於 LLM_CHANNELS 和 legacy provider keys。",
        "Web 通道編輯器不會修改 YAML 檔案本身。"
      ],
      "impact": [
        "影響模型選擇、路由、fallback 和可用模型宣告。"
      ],
      "notes": [
        "如果 YAML 設定失效，系統會回退到通道或 legacy 設定路徑。"
      ]
    },
    "settings.ai_model.LLM_TEMPERATURE": {
      "title": "Temperature",
      "summary": "控制模型輸出隨機性。",
      "usage": "取值範圍 0.0 到 2.0；越低越穩定，越高越發散。",
      "valueNotes": [
        "0 更適合穩定結構化輸出。",
        "0.7 是通用預設值，兼顧穩定性和表達彈性。"
      ],
      "impact": [
        "影響分析文字、報告語氣和結構化輸出穩定性。"
      ],
      "notes": [
        "不同 provider 對 temperature 的實際支援範圍可能不同。"
      ]
    },
    "settings.ai_model.LLM_PROMPT_CACHE_TELEMETRY_ENABLED": {
      "title": "Prompt Cache 遙測",
      "summary": "記錄 provider 回傳的 prompt cache usage 與歸一化診斷。",
      "usage": "預設開啟。關閉後不持久化 provider raw usage JSON、normalized cache fields 和 cache decision diagnostics，基礎 token usage 仍保持相容。",
      "valueNotes": [
        "該開關不控制 provider implicit cache，也不會改變請求參數。"
      ],
      "impact": [
        "影響 llm_usage 中 provider/cache telemetry 的完整性。"
      ],
      "notes": [
        "如果需要排查 cache hit/miss 或 provider usage shape，保持開啟。"
      ]
    },
    "settings.ai_model.LLM_PROMPT_CACHE_HINTS_ENABLED": {
      "title": "Prompt Cache Hints",
      "summary": "允許主分析路徑主動傳送已驗證 provider-specific cache hint。",
      "usage": "預設關閉。開啟後仍只會對 registry 中 verified 或 smoke-tested 的 provider/route 傳送 prompt_cache_key、cache_control 或 user_id 等 hint。",
      "valueNotes": [
        "未知 OpenAI-compatible gateway 預設 telemetry only，不會自動傳送 cache 參數。"
      ],
      "impact": [
        "可能改變主分析路徑的 provider 請求 shape；Agent 路徑目前只記錄 diagnostics，不主動傳送 hints。"
      ],
      "notes": [
        "開啟前應確認目前 LiteLLM 版本和 provider route 已通過 request-shape 測試。"
      ]
    },
    "settings.ai_model.LLM_PROMPT_CACHE_DIAGNOSTICS_LEVEL": {
      "title": "Prompt Cache 診斷級別",
      "summary": "控制 prompt cache capability 與 hint 決策診斷細節。",
      "usage": "可選 off、basic 或 debug。非法值會回退為 off。",
      "valueNotes": [
        "basic 只包含 provider、api surface、verification status、hint applied 和 disabled reason 等列舉。",
        "debug 可增加 HMAC-derived route/cache diagnostics 和 matched caps id，但仍不包含 raw prompt、request body、message content、webhook 或 API key。"
      ],
      "impact": [
        "影響維護者排查 cache 能力匹配和 hint lowering 的可見度。"
      ],
      "notes": [
        "debug 診斷只用於脫敏日誌和測試可觀察物件，不寫入 provider_usage_json。"
      ]
    },
    "settings.ai_model.LLM_USAGE_HMAC_SECRET": {
      "title": "LLM 用量 HMAC 金鑰",
      "summary": "用於 LLM usage telemetry 的 message-level HMAC 指紋。",
      "usage": "通常留空即可，系統會在資料目錄生成本地金鑰檔案；只有需要跨部署比較 HMAC 時才手動設定同一個高熵隨機金鑰，例如 openssl rand -hex 32。",
      "valueNotes": [
        "該金鑰不會發送給 provider，也不會改變 prompt、模型參數或報告內容。",
        "修改後新舊 HMAC 不再可比較，應同步更新 LLM_USAGE_HMAC_KEY_VERSION。"
      ],
      "impact": [
        "影響 llm_usage 表中 messages_hmac、system_message_hmac 和 user_message_hmac 的可比性。"
      ],
      "notes": [
        "不要使用登入 session secret，也不要把真實金鑰提交到版本控制、issue、日誌或截圖裡。"
      ]
    },
    "settings.ai_model.LLM_USAGE_HMAC_KEY_VERSION": {
      "title": "LLM 用量 HMAC 版本",
      "summary": "標記目前 LLM usage HMAC 金鑰版本。",
      "usage": "輪換 LLM_USAGE_HMAC_SECRET 時同步更新，例如 prod-2026-06。",
      "valueNotes": [
        "留空時使用 local-v1。"
      ],
      "impact": [
        "幫助區分不同金鑰生成的 HMAC，避免錯誤比較不同部署或不同版本的指紋。"
      ],
      "notes": [
        "該欄位只是版本標籤，不是金鑰。"
      ]
    },
    "settings.ai_model.provider_keys": {
      "title": "模型服務 API Key",
      "summary": "設定模型服務商或聚合閘道的存取金鑰。",
      "usage": "在對應服務商控制台建立 API Key 後填入；如需輪換或負載均衡，對應的多 Key 變體欄位使用英文逗號分隔。",
      "valueNotes": [
        "金鑰欄位會在 Web 設定頁以密碼控制元件展示，儲存後通常只顯示掩碼。",
        "通道模式優先讀取 LLM_<NAME>_API_KEY(S)，legacy key 主要用於相容舊設定。"
      ],
      "impact": [
        "影響對應 provider 的模型呼叫、連線測試和可用模型發現。"
      ],
      "notes": [
        "不要在 issue、日誌或截圖裡暴露真實 Key。"
      ]
    },
    "settings.ai_model.anspire_llm": {
      "title": "Anspire LLM 閘道",
      "summary": "使用 Anspire API Key 作為 OpenAI-compatible 模型閘道的相容入口。",
      "usage": "ANSPIRE_LLM_ENABLED 控制是否啟用該相容路徑；ANSPIRE_LLM_BASE_URL 指定閘道地址；ANSPIRE_LLM_MODEL 指定未顯式選擇主模型時的預設模型。",
      "valueNotes": [
        "該路徑主要用於相容未設定 LLM_CHANNELS 或 LITELLM_MODEL 的簡化場景。",
        "如果已設定 LITELLM_CONFIG、LLM_CHANNELS 或明確的 LITELLM_MODEL，執行時會按既有優先順序選擇模型來源。"
      ],
      "impact": [
        "影響 Anspire API Key 參與 LLM 呼叫時的預設模型和閘道地址。"
      ],
      "notes": [
        "不要把 Base URL 改成其他 provider 的地址後繼續複用 Anspire Key。"
      ]
    },
    "settings.ai_model.legacy_provider_params": {
      "title": "Legacy Provider 參數",
      "summary": "為舊版 provider 專用設定路徑設定模型名、溫度或 token 上限。",
      "usage": "這些欄位用於相容歷史設定；新設定優先使用 LITELLM_MODEL、LITELLM_FALLBACK_MODELS、VISION_MODEL、LLM_TEMPERATURE 或 LLM Channels。",
      "valueNotes": [
        "啟用 LLM Channels 後，相關 legacy 欄位通常會從通用表單隱藏。",
        "欄位只影響對應 provider 的 legacy 路徑，不會自動遷移到通道設定。"
      ],
      "impact": [
        "影響未使用通道/YAML 路由時的 legacy provider 模型選擇和取樣參數。"
      ],
      "notes": [
        "如果同時維護 legacy 欄位和 Channels，請以設定頁實際顯示的執行時模型來源為準。"
      ]
    },
    "settings.ai_model.OPENAI_BASE_URL": {
      "title": "OpenAI 相容 Base URL",
      "summary": "指定 OpenAI-compatible 服務的介面根地址。",
      "usage": "通常以 /v1 結尾；官方介面、中轉閘道和本地相容服務的地址各不相同。",
      "valueNotes": [
        "Base URL 必須與 API Key 所屬服務匹配。",
        "Gemini、Anthropic 等官方 SDK 路徑通常不需要填 OPENAI_BASE_URL。"
      ],
      "impact": [
        "影響 OpenAI-compatible legacy 設定路徑下的模型請求。"
      ],
      "notes": [
        "通道模式下優先維護各通道自己的 LLM_<NAME>_BASE_URL。"
      ]
    },
    "settings.data_source.TUSHARE_TOKEN": {
      "title": "Tushare Token",
      "summary": "用於存取 Tushare Pro 資料介面。",
      "usage": "在 Tushare 帳戶中取得 token 後填入。",
      "valueNotes": [
        "不同 Tushare 權限會影響可用介面和資料完整度。"
      ],
      "impact": [
        "影響部分 A 股基礎資料、股票列表和相關增強資料取得。"
      ],
      "notes": [
        "不要把 token 提交到倉庫或公開日誌。"
      ]
    },
    "settings.data_source.TICKPLUS_API_KEY": {
      "title": "TickPlus API Key（推薦）",
      "summary": "首選推薦 A 股 / ETF 日 K、即時指標、名稱查詢；ETF 輪動使用前復權實例。",
      "usage": "在 TickPlus 控制台取得自己的 Key；未設定即時優先順序時自動首選 tickplus。",
      "valueNotes": [
        "可選增強項，未設定時繼續使用其他行情源。",
        "套餐額度、頻率和 Key 有效期以平台確認為準。"
      ],
      "impact": [
        "影響普通 A 股 / ETF 日 K、即時指標及 ETF 輪動，不改變已登記指數和海外市場路由。"
      ],
      "notes": [
        "失敗自動回退；不要公開測試 Key。已登記指數與海外市場保持原路由。"
      ]
    },
    "settings.data_source.TICKPLUS_PRIORITY": {
      "title": "TickPlus 日 K 優先順序",
      "summary": "數字越小越優先，預設 0，同值先於內建源。",
      "usage": "僅影響普通 A 股 / ETF 日 K；即時行情由 REALTIME_SOURCE_PRIORITY 控制。",
      "valueNotes": [
        "填寫非負整數；未設定 Key 時不啟用 TickPlus。"
      ],
      "impact": [
        "調整普通日 K 資料來源的嘗試順序。"
      ],
      "notes": [
        "顯式設定的即時行情順序會保留。"
      ]
    },
    "settings.data_source.TICKFLOW_API_KEY": {
      "title": "TickFlow API Key",
      "summary": "用於啟用 TickFlow A 股日 K、即時行情、股票列表/名稱與大盤復盤增強資料。",
      "usage": "在 TickFlow 取得 API Key 後填入；未設定時系統會繼續使用其他可用資料來源和降級路徑。",
      "valueNotes": [
        "該 Key 是可選增強項，不是執行主分析流程的必填項。",
        "不同 TickFlow 套餐的批次日 K、即時行情、除權因子和深度權限可能不同。"
      ],
      "impact": [
        "影響 A 股日線回退鏈、即時行情、股票名稱/列表與大盤復盤資料覆蓋度。"
      ],
      "notes": [
        "不要在 issue、日誌或截圖中暴露真實 Key。"
      ]
    },
    "settings.data_source.MX_APIKEY": {
      "title": "妙想（MX_API）API Key",
      "summary": "用於啟用妙想補充資料來源：東財公開介面失敗或被限流時，兜底取得籌碼分佈與個股資金流。",
      "usage": "在妙想 Skills 頁面取得 API Key 後填入；未設定時系統行為完全不變。",
      "valueNotes": [
        "該 Key 是可選補充項，不參與日 K 主流程。"
      ],
      "impact": [
        "影響籌碼分佈與個股資金流在東財介面異常時的可用性。"
      ],
      "notes": [
        "不要在 issue、日誌或截圖中暴露真實 Key。"
      ]
    },
    "settings.data_source.MX_PRIORITY": {
      "title": "妙想資料來源優先順序",
      "summary": "控制妙想補充資料來源在資料來源回退鏈中的位置。",
      "usage": "填寫整數；數字越小越早嘗試，預設 6。未設定 MX_APIKEY 時該優先順序不會生效。",
      "valueNotes": [
        "該資料來源不提供日 K 行情，優先順序僅影響籌碼分佈/資金流的兜底順序。"
      ],
      "impact": [
        "影響補充資料塊的兜底順序。"
      ],
      "notes": [
        "一般無需調整預設值。"
      ]
    },
    "settings.data_source.TICKFLOW_PRIORITY": {
      "title": "TickFlow 日 K 優先順序",
      "summary": "控制 TickFlow 在普通 A 股日 K 資料來源回退鏈中的位置。",
      "usage": "填寫整數；數字越小越早嘗試，預設 2。未設定 TICKFLOW_API_KEY 時該優先順序不會生效；已登記指數固定按 Tencent → AkShare → TickFlow → YFinance 降級，不讀取本設定。",
      "valueNotes": [
        "該設定只影響普通 A 股日 K 等通用資料來源回退鏈，不控制已登記指數或即時行情源順序。"
      ],
      "impact": [
        "影響普通 A 股日 K 取得的資料來源嘗試順序；已登記指數和即時行情均使用各自獨立順序。"
      ],
      "notes": [
        "如果希望優先使用 TickFlow 日 K，可以適當調低該值；如果希望即時行情優先使用 TickFlow，請在 REALTIME_SOURCE_PRIORITY 中顯式加入 tickflow。"
      ]
    },
    "settings.data_source.TICKFLOW_KLINE_ADJUST": {
      "title": "TickFlow 日 K 復權模式",
      "summary": "控制 TickFlow 日 K 線的復權口徑。",
      "usage": "可選 none、forward、backward、forward_additive 或 backward_additive。預設 none。",
      "valueNotes": [
        "none 保持與現有未復權技術指標口徑一致。"
      ],
      "impact": [
        "影響基於 TickFlow 日 K 計算的均線、漲跌幅和其他技術指標口徑。"
      ],
      "notes": [
        "在沒有統一全部資料來源復權口徑前，建議保持預設 none。"
      ]
    },
    "settings.data_source.TICKFLOW_BATCH_DAILY_ENABLED": {
      "title": "TickFlow 批次日 K 預取",
      "summary": "控制批次分析時是否先用 TickFlow 批次介面預熱日 K 快取。",
      "usage": "預設開啟。如果目前套餐沒有批次日 K 權限，系統會短期記住失敗狀態並繼續回退。",
      "valueNotes": [
        "該開關不改變 get_daily_data 的對外呼叫方式，只是提前填充程式內快取。"
      ],
      "impact": [
        "有批次權限時可減少多檔 A 股分析的重複日 K 請求。"
      ],
      "notes": [
        "權限不足時會 fail-open，不會阻斷原有資料來源流程。"
      ]
    },
    "settings.data_source.TICKFLOW_BATCH_SIZE": {
      "title": "TickFlow 批次大小",
      "summary": "控制 TickFlow 日 K 和即時行情批次請求的單批最大標的數。",
      "usage": "填寫正整數，預設 100。標的數超過該值時系統會拆分多批請求。",
      "valueNotes": [
        "過大的批次可能受套餐或伺服器限制影響，通常保持預設值即可。"
      ],
      "impact": [
        "影響 TickFlow 批次預取的請求次數和單次請求壓力。"
      ],
      "notes": [
        "該設定僅影響 TickFlow 批次路徑。"
      ]
    },
    "settings.data_source.stock_index_remote": {
      "title": "股票索引遠端更新",
      "summary": "從 GitHub main 分支取得最新股票自動補全索引，並快取到本地。",
      "usage": "預設開啟；如執行環境無法連線 GitHub raw，可關閉開關。遠端 URL、檢查頻率和逾時時間均為系統內建值。",
      "valueNotes": [
        "系統預設 48 小時檢查一次更新，避免頻繁連線 GitHub。",
        "遠端檢查失敗不會阻斷 WebUI 或分析流程。"
      ],
      "impact": [
        "影響 Web 自動補全和後端股票名稱解析使用的股票簡稱新鮮度。"
      ],
      "notes": [
        "遠端下載失敗時會繼續使用已有快取或隨應用打包的內建索引。"
      ]
    },
    "settings.base.BASE_CURRENCY": {
      "title": "基準幣別",
      "summary": "決定持股總額、風險與各處約當值使用的幣別。",
      "usage": "預設 CNY，與上游行為一致；以美元為基準時選擇 USD。修改後需重啟服務。",
      "valueNotes": [
        "可選 USD、CNY、HKD、TWD、JPY、KRW。",
        "個股價格仍以市場原生幣別顯示，非基準幣別時在旁附約當值。"
      ],
      "impact": [
        "影響持股彙總與風險、報告與推播的約當值、選股門檻顯示與大盤成交額約當值。"
      ],
      "notes": [
        "匯率來自 yfinance 並快取；取不到匯率時會標示「匯率缺失」，不會按 1:1 假裝換算。"
      ]
    },
    "settings.base.SCREENING_ENABLED": {
      "title": "選股",
      "summary": "控制是否啟用選股策略；實現參考 AlphaSift。",
      "usage": "預設關閉。導航始終保留選股入口；設為 true 後可執行選股策略。",
      "valueNotes": [
        "選股結果僅用於研究輔助，不構成投資建議。"
      ],
      "impact": [
        "影響策略讀取和選股 API，不隱藏導航入口。"
      ],
      "notes": [
        "關閉時不影響原有分析、報告和通知流程。"
      ]
    },
    "settings.data_source.REALTIME_SOURCE_PRIORITY": {
      "title": "即時行情源優先順序",
      "summary": "設定多個即時行情源的嘗試順序。",
      "usage": "優先順序使用英文逗號分隔；系統會按順序嘗試可用資料來源。",
      "valueNotes": [
        "前面的資料來源優先使用，失敗後再降級到後續資料來源。"
      ],
      "impact": [
        "影響現價、盤中分析和依賴即時價格的報告欄位。"
      ],
      "notes": [
        "單一資料來源失敗應降級到後續資料來源，不應拖垮主流程。"
      ]
    },
    "settings.data_source.realtime_quotes": {
      "title": "即時行情設定",
      "summary": "控制即時行情和盤中技術指標是否啟用。",
      "usage": "開關欄位使用 true/false；行情源順序由 REALTIME_SOURCE_PRIORITY 單獨設定。",
      "valueNotes": [
        "關閉即時行情後，分析會更依賴歷史收盤價。",
        "即時技術指標會把盤中價格納入均線和趨勢判斷。"
      ],
      "impact": [
        "影響現價、技術指標、盤中分析和部分報告欄位。"
      ],
      "notes": [
        "單一資料來源失敗應降級到後續資料來源，不應拖垮主流程。"
      ]
    },
    "settings.data_source.FUTU_OPEND_HOST": {
      "title": "Futu OpenD 地址",
      "summary": "設定 Futu OpenD 服務地址。留空時不啟用 Futu 資料來源。",
      "usage": "填寫 IPv4 地址或可解析到 IPv4 的主機名。",
      "valueNotes": [
        "OpenD 必須允許 DSA 容器連線。"
      ],
      "impact": [
        "影響港股 Futu 即時行情、歷史行情和基本面資料存取。"
      ],
      "notes": [
        "這是服務地址，不是 Futu 帳號密碼。"
      ]
    },
    "settings.data_source.FUTU_OPEND_PORT": {
      "title": "Futu OpenD 連接埠",
      "summary": "設定 Futu OpenD TCP 連接埠。",
      "usage": "填寫 1 到 65535 之間的連接埠，預設 11111。",
      "valueNotes": [
        "連接埠必須與 OpenD 實際監聽連接埠一致。"
      ],
      "impact": [
        "影響 DSA 與 Futu OpenD 的連線。"
      ],
      "notes": [
        "修改後通常需要重啟 DSA 服務以重新建立連線。"
      ]
    },
    "settings.data_source.FUTU_HK_REALTIME_SOURCE_PRIORITY": {
      "title": "Futu 港股即時資料來源優先順序",
      "summary": "設定港股即時行情的 Futu/Longbridge/AkShare/Yfinance 嘗試順序。",
      "usage": "使用英文逗號分隔，可選 futu、longbridge、akshare、yfinance。",
      "valueNotes": [
        "前面的資料來源優先嚐試；失敗後自動回退。"
      ],
      "impact": [
        "只影響港股即時行情，不改變 A 股即時資料來源優先順序。"
      ],
      "notes": [
        "未設定 Futu OpenD 時會自動跳過 futu。"
      ]
    },
    "settings.data_source.search_api_keys": {
      "title": "搜尋服務 API Key",
      "summary": "設定新聞與搜尋增強所需的第三方搜尋服務金鑰。",
      "usage": "多 Key 欄位使用英文逗號分隔；系統會按現有搜尋優先順序和可用性選擇服務。",
      "valueNotes": [
        "搜尋結果用於補充新聞、公告和市場資訊上下文。"
      ],
      "impact": [
        "影響新聞檢索覆蓋度、時效性和 Agent/報告中的外部資訊。"
      ],
      "notes": [
        "搜尋服務可能有額度、限流和地區可用性差異。"
      ]
    },
    "settings.data_source.SEARXNG_BASE_URLS": {
      "title": "SearXNG 實例地址",
      "summary": "設定自建或可信 SearXNG 搜尋實例。",
      "usage": "多個實例使用英文逗號分隔；自建實例需要啟用 JSON 輸出格式。",
      "valueNotes": [
        "停用公開實例自動發現後，只會使用這裡設定的實例。"
      ],
      "impact": [
        "影響無商業搜尋 Key 時的新聞和網頁搜尋兜底能力。"
      ],
      "notes": [
        "公共實例穩定性不可控，生產環境建議使用自建或可信實例。"
      ]
    },
    "settings.data_source.ENABLE_CHIP_DISTRIBUTION": {
      "title": "籌碼分佈分析",
      "summary": "控制是否啟用籌碼分佈相關分析。",
      "usage": "雲部署或資料來源不穩定時可設為 false。",
      "valueNotes": [
        "關閉後會減少相關資料請求和失敗噪音。"
      ],
      "impact": [
        "影響報告中的籌碼分佈、成本區間等相關判斷。"
      ],
      "notes": [
        "該能力依賴外部資料來源穩定性。"
      ]
    },
    "settings.data_source.BIAS_THRESHOLD": {
      "title": "乖離率閾值",
      "summary": "設定股價偏離 MA5 的風險提示閾值。",
      "usage": "填寫百分比數值；當價格偏離 MA5 超過閾值時，報告會提示避免追高或注意迴歸風險。",
      "valueNotes": [
        "強趨勢股票可能按執行時規則適當放寬閾值。"
      ],
      "impact": [
        "影響技術分析中追高風險、均線偏離和操作建議的提示強度。"
      ],
      "notes": [
        "閾值過低會增加風險提示噪聲，過高可能弱化追高提醒。"
      ]
    },
    "settings.data_source.pytdx": {
      "title": "Pytdx 通達信伺服器",
      "summary": "設定通達信行情伺服器地址，覆蓋內建預設伺服器。",
      "usage": "可分別填寫 PYTDX_HOST/PYTDX_PORT，也可使用 PYTDX_SERVERS 填寫多個 ip:port；PYTDX_SERVERS 優先順序更高。",
      "valueNotes": [
        "多個伺服器使用英文逗號分隔，系統會按既有資料來源邏輯嘗試連線。"
      ],
      "impact": [
        "影響使用 Pytdx 資料來源時的行情連線目標和可用性。"
      ],
      "notes": [
        "伺服器不可達時應依賴資料來源 fallback，不建議只設定單個不穩定地址。"
      ]
    },
    "settings.data_source.news_window": {
      "title": "新聞時間視窗",
      "summary": "控制納入分析上下文的新聞時效範圍。",
      "usage": "NEWS_MAX_AGE_DAYS 設最大天數，NEWS_STRATEGY_PROFILE 設視窗策略。",
      "valueNotes": [
        "實際視窗會受 profile 與最大天數共同約束。"
      ],
      "impact": [
        "影響新聞上下文數量、時效性和報告長度。"
      ],
      "notes": [
        "視窗過長可能引入陳舊資訊，過短可能遺漏慢發酵事件。"
      ]
    },
    "settings.notification.FEISHU_WEBHOOK_URL": {
      "title": "飛書群機器人 Webhook",
      "summary": "設定飛書自訂群機器人，用於把分析報告推播到指定飛書群。",
      "usage": "在飛書群中新增自訂機器人後，複製 open-apis/bot/v2/hook 開頭的 Webhook URL 到這裡。",
      "valueNotes": [
        "如果機器人開啟「簽名校驗」，還需要填寫 FEISHU_WEBHOOK_SECRET。",
        "如果機器人開啟「關鍵詞」，還需要填寫 FEISHU_WEBHOOK_KEYWORD，系統會自動補到訊息前。",
        "FEISHU_APP_ID / FEISHU_APP_SECRET 用於飛書應用、雲文件或 Stream Bot，不會直接啟用群 Webhook 推播。"
      ],
      "impact": [
        "影響飛書通知通道；失敗時不應拖垮主分析流程，只影響該通道送達。"
      ],
      "notes": [
        "不要把 FEISHU_APP_SECRET 當作 FEISHU_WEBHOOK_SECRET 使用。",
        "如果飛書側設定 IP 白名單，需要確認目前執行環境出口 IP 已加入白名單。"
      ]
    },
    "settings.notification.FEISHU_STREAM_ENABLED": {
      "title": "飛書 Stream 模式",
      "summary": "啟用飛書應用機器人 / Stream Bot 長連線模式，不是飛書群 Webhook 推播開關。",
      "usage": "只有在已建立飛書應用、完成應用釋出、權限和事件訂閱設定後才開啟；同時需要 FEISHU_APP_ID 和 FEISHU_APP_SECRET。",
      "valueNotes": [
        "true 表示允許執行時使用應用機器人 Stream 模式。",
        "false 表示不啟用 Stream 模式；群訊息推播仍應使用 FEISHU_WEBHOOK_URL。",
        "只填寫 App ID/Secret 或只開啟 Stream，不等於啟用群 Webhook 推播。"
      ],
      "impact": [
        "影響飛書應用機器人互動或 Stream Bot 流程。",
        "不會改變 FEISHU_WEBHOOK_URL 的群機器人 Webhook 推播語義。"
      ],
      "notes": [
        "儲存後通常需要重啟相關 bot/服務程式，已執行的長連線不會自動重建。",
        "失敗只應影響飛書應用機器人流程，不應拖垮主分析流程。"
      ]
    },
    "settings.notification.FEISHU_CHAT_ID": {
      "title": "飛書 App Bot 推播目標",
      "summary": "設定飛書應用機器人主動推播的目標 chat_id（群組模式）或 open_id（私訊模式）。",
      "usage": "需要同時填寫 FEISHU_APP_ID 和 FEISHU_APP_SECRET。群組模式填寫 oc_ 開頭的 chat_id；私訊模式填寫 ou_ 開頭的 open_id 並將 FEISHU_RECEIVE_ID_TYPE 設為 open_id。",
      "valueNotes": [
        "僅憑 FEISHU_APP_ID / FEISHU_APP_SECRET 不會自動啟用群 Webhook 推播。",
        "App Bot 模式與 Webhook 模式互斥：Webhook URL 優先，未設定 Webhook 時才走 App Bot。"
      ],
      "impact": [
        "影響飛書 App Bot 通知通道的送達目標。",
        "失敗時不應拖垮主分析流程，只影響該通道送達。"
      ],
      "notes": [
        "App Bot 需要應用擁有 im:message:send_as_bot 權限。",
        "私訊需要使用者在飛書端主動開啟過與應用機器人的對話方塊。"
      ]
    },
    "settings.notification.FEISHU_RECEIVE_ID_TYPE": {
      "title": "飛書接收方 ID 類型",
      "summary": "指定 FEISHU_CHAT_ID 的類型：chat_id 表示群組，open_id 表示私訊。",
      "usage": "群組選擇 chat_id；私訊（給指定使用者發 P2P 訊息）選擇 open_id。",
      "valueNotes": [
        "僅當 FEISHU_CHAT_ID 已填寫時生效。",
        "填錯類型會導致訊息傳送失敗；如果收到 invalid receive_id 錯誤，需要確認該值與前端的實際 ID 類型一致。"
      ],
      "impact": [
        "影響飛書 App Bot 訊息的路由方式。"
      ],
      "notes": [
        "大多數場景使用 chat_id 即可；如果值不是 chat_id 或 open_id，執行時會自動回退到 chat_id。"
      ]
    },
    "settings.notification.FEISHU_DOMAIN": {
      "title": "飛書 API 網域",
      "summary": "選擇飛書 API 的區域：feishu 對應飛書國內版（feishu.cn），lark 對應 Lark 國際版（larksuite.com）。",
      "usage": "國內使用者選擇 feishu；海外 / Lark 使用者選擇 lark。",
      "valueNotes": [
        "僅影響 App Bot 主動推播的 API 呼叫網域，不影響 Webhook URL。",
        "選錯會導致 API 呼叫失敗（SDK 連錯伺服器）。"
      ],
      "impact": [
        "影響飛書 App Bot 主動推播的 API 連通性。"
      ],
      "notes": [
        "如果值不是 feishu 或 lark，執行時會自動回退到 feishu。"
      ]
    },
    "settings.notification.DINGTALK_STREAM_ENABLED": {
      "title": "釘釘 Stream 模式",
      "summary": "啟用釘釘應用機器人長連線模式，不是普通釘釘群機器人 Webhook 開關。",
      "usage": "需要先在釘釘開放平台設定應用機器人，並填寫 DINGTALK_APP_KEY 和 DINGTALK_APP_SECRET。",
      "valueNotes": [
        "true 表示允許執行時使用釘釘應用機器人 Stream/長連線模式。",
        "false 表示不啟用該長連線模式；自訂 Webhook 中的釘釘群機器人地址仍走 CUSTOM_WEBHOOK_URLS。"
      ],
      "impact": [
        "影響釘釘應用機器人互動或長連線流程。",
        "不會改變自訂 Webhook 通知的傳送路徑。"
      ],
      "notes": [
        "儲存後通常需要重啟相關 bot/服務程式，已執行的長連線不會自動重建。",
        "不要把 Stream 模式和群機器人 Webhook 混為一條設定路徑。"
      ]
    },
    "settings.notification.DINGTALK_WEBHOOK_URL": {
      "title": "釘釘群機器人 Webhook",
      "summary": "通過普通釘釘群機器人 Webhook 推播通知，與 App/Stream 模式相互獨立。",
      "usage": "在釘釘群安全設定中新增自訂機器人，複製以 oapi.dingtalk.com/robot/send 開頭的 Webhook 地址。",
      "valueNotes": [
        "Webhook 包含 access_token，必須按金鑰保護。",
        "若機器人啟用了關鍵詞安全模式，通知內容必須包含設定的關鍵詞。"
      ],
      "impact": [
        "影響釘釘群機器人通知的送達目標。"
      ],
      "notes": [
        "不要填寫釘釘應用 App Key；App/Stream 模式使用獨立設定。"
      ]
    },
    "settings.notification.DINGTALK_SECRET": {
      "title": "釘釘群機器人加簽金鑰",
      "summary": "設定釘釘群機器人安全設定中的 SEC 開頭加簽金鑰。",
      "usage": "僅在機器人啟用「加簽」安全設定時填寫；未啟用加簽時保持為空。",
      "valueNotes": [
        "該值屬於敏感憑證，Web 設定頁僅顯示遮罩。"
      ],
      "impact": [
        "填寫後，傳送器會為每次 Webhook 請求追加 timestamp 和 sign 參數。"
      ],
      "notes": [
        "關鍵詞和加簽可由釘釘同時要求，需分別滿足。"
      ]
    },
    "settings.notification.webhooks": {
      "title": "企業微信 Webhook",
      "summary": "設定企業微信群機器人 Webhook，用於把分析報告推播到指定群。",
      "usage": "在企業微信群中建立機器人後，複製 qyapi.weixin.qq.com/cgi-bin/webhook/send 開頭的 Webhook URL。",
      "valueNotes": [
        "Webhook URL 通常包含敏感 token，應按金鑰處理。",
        "不同平台對訊息長度、格式和頻率限制不同。"
      ],
      "impact": [
        "影響對應 Webhook 通知通道的報告送達。"
      ],
      "notes": [
        "單個通知通道失敗不應阻斷主分析流程。"
      ]
    },
    "settings.notification.CUSTOM_WEBHOOK_URLS": {
      "title": "自訂 Webhook",
      "summary": "向任意支援 POST JSON 的服務推播報告。",
      "usage": "多個 URL 使用英文逗號分隔；如需自訂 body，可設定 CUSTOM_WEBHOOK_BODY_TEMPLATE。",
      "valueNotes": [
        "模板必須渲染為 JSON object。",
        "推薦使用 $content_json、$title_json 避免換行和引號破壞 JSON。",
        "Docker 部署中儲存到 .env 時會自動寫成 $$content_json、$$title_json；執行時仍會還原為單個 $ 佔位符。",
        "本欄位僅影響自訂 Webhook 的 payload 行為，不會改寫 LLM provider、模型名、Base URL 或遷移優先順序。"
      ],
      "impact": [
        "影響 AstrBot、NapCat、自建服務等自訂推播。"
      ],
      "notes": [
        "先用一個 Webhook 驗證成功，再擴充套件到多個目標。"
      ]
    },
    "settings.notification.WEBHOOK_VERIFY_SSL": {
      "title": "Webhook SSL 校驗",
      "summary": "控制傳送 HTTPS Webhook 時是否校驗證書。",
      "usage": "預設保持 true；只有可信內網自簽證書場景才考慮 false。",
      "valueNotes": [
        "關閉校驗會降低中間人攻擊防護。"
      ],
      "impact": [
        "影響所有自訂 Webhook HTTPS 請求的 TLS 校驗行為。"
      ],
      "notes": [
        "公網環境不要關閉 SSL 校驗。"
      ]
    },
    "settings.notification.telegram": {
      "title": "Telegram 推播",
      "summary": "通過 Telegram Bot 向個人、群組或 Topic 推播報告。",
      "usage": "使用 @BotFather 建立 Bot，填寫 Bot Token 和目標 Chat ID；群組 Topic 可額外填寫 Thread ID。",
      "valueNotes": [
        "Bot 需要被加入目標群組並具備發言權限。"
      ],
      "impact": [
        "影響 Telegram 通知通道。"
      ],
      "notes": [
        "群組 Chat ID 通常是負數或 -100 開頭。"
      ]
    },
    "settings.notification.email": {
      "title": "郵件通知",
      "summary": "通過 SMTP 郵箱傳送分析報告。",
      "usage": "填寫發件郵箱、SMTP 授權碼和收件人列表；多個收件人使用英文逗號分隔。",
      "valueNotes": [
        "EMAIL_PASSWORD 通常是郵箱授權碼，不是網頁登入密碼。",
        "可用 STOCK_GROUP_N / EMAIL_GROUP_N 設定分組收件人。"
      ],
      "impact": [
        "影響郵件報告發送、分組收件和大盤復盤郵件送達。"
      ],
      "notes": [
        "不同郵箱服務商需要先開啟 SMTP 服務。"
      ]
    },
    "settings.notification.chat_bots": {
      "title": "聊天平台 Bot",
      "summary": "設定 Discord、Slack、Pushover、ServerChan 等聊天或推播平台。",
      "usage": "按平台選擇 Webhook 或 Bot Token 模式；Bot 模式通常還需要頻道 ID。",
      "valueNotes": [
        "同一平台同時設定 Bot 與 Webhook 時，代碼可能按既定優先順序選擇其中一種。"
      ],
      "impact": [
        "影響對應聊天平台通知通道。"
      ],
      "notes": [
        "Bot Token、Webhook URL、SendKey 都應按金鑰處理。"
      ]
    },
    "settings.notification.report_output": {
      "title": "報告輸出設定",
      "summary": "控制通知報告的詳細程度、預設輸出語言和模板輸出。",
      "usage": "REPORT_TYPE 可選 simple/full/brief，REPORT_LANGUAGE 可選 zh/zh-TW/en/ko；Agent Chat 只有在未顯式傳入 context.report_language 時才繼承這裡的預設語言。",
      "valueNotes": [
        "報告語言會影響預設模板、通知文案，以及未單獨指定語言的 Agent Chat 回覆；它不等同於前端介面語言。"
      ],
      "impact": [
        "影響通知正文長度、語言和未顯式指定語言的 Agent Chat 閱讀體驗。"
      ],
      "notes": [
        "full 報告可能更長，部分平台可能觸發分段傳送。"
      ]
    },
    "settings.system.WEBUI_HOST": {
      "title": "WebUI 監聽地址",
      "summary": "控制 WebUI 服務繫結在哪個網路地址上。",
      "usage": "本機存取通常使用 127.0.0.1；雲伺服器、Docker 或需要外部存取時通常使用 0.0.0.0。",
      "valueNotes": [
        "啟動時顯式傳入的 --host 會優先生效；若未傳 --host，則會使用執行時設定中的 WEBUI_HOST（或其預設值）。",
        "在設定頁儲存後，只會寫入 .env 並重載執行時設定物件，不會讓目前 WebUI/API 程式重新繫結監聽地址。",
        "Docker Compose 中通常會在容器內使用 0.0.0.0，宿主機存取還取決於連接埠對映。"
      ],
      "impact": [
        "影響重啟後瀏覽器能否從本機、區域網或公網存取 WebUI。"
      ],
      "notes": [
        "修改 WEBUI_HOST 後需要重啟目前程式、Docker 容器或服務管理器才會生效。",
        "直連公網時建議同時啟用 ADMIN_AUTH_ENABLED。",
        "如果部署在反向代理後面，登入限流與真實 IP 識別還需要評估 TRUST_X_FORWARDED_FOR。"
      ]
    },
    "settings.system.WEBUI_PORT": {
      "title": "WebUI 連接埠",
      "summary": "控制 WebUI 服務監聽的連接埠。",
      "usage": "本地預設 8000；如連接埠衝突可改為其他 1-65535 範圍內連接埠。",
      "valueNotes": [
        "啟動時顯式傳入的 --port 會優先生效；若未傳 --port，則會使用執行時設定中的 WEBUI_PORT（或其預設值）。",
        "Docker 或雲伺服器存取還取決於宿主機連接埠對映和安全組。",
        "設定頁儲存只會寫入 .env，不會讓目前 WebUI/API 程式重新繫結連接埠。"
      ],
      "impact": [
        "影響重啟後瀏覽器存取 WebUI 的 URL 連接埠。"
      ],
      "notes": [
        "修改 WEBUI_PORT 後需要重啟目前程式、Docker 容器或服務管理器才會生效。"
      ]
    },
    "settings.system.LOG_DIR": {
      "title": "日誌目錄",
      "summary": "設定應用日誌輸出目錄。",
      "usage": "填寫執行使用者或容器可寫的目錄路徑；本地預設 ./logs，容器內常見路徑為 /app/logs。",
      "valueNotes": [
        "相對路徑按執行程式的工作目錄解析。",
        "Longbridge SDK 等元件也可能在該目錄下寫入日誌檔案。"
      ],
      "impact": [
        "影響應用日誌、部分 SDK 日誌和排障檔案的落盤位置。"
      ],
      "notes": [
        "修改後通常需要重啟程式，已初始化的 logger 不一定會立即切換目錄。",
        "Docker、桌面端和本地原始碼執行的可寫路徑不同，儲存前需確認權限。"
      ]
    },
    "settings.system.WEBUI_ENABLED": {
      "title": "預設啟動 WebUI",
      "summary": "控制啟動期是否預設進入 WebUI/API 服務模式。",
      "usage": "這是相容舊啟動入口的啟動期設定；儲存後不會讓目前頁面立即啟動或關閉 WebUI。",
      "valueNotes": [
        "true 表示後續按預設入口啟動時傾向進入 WebUI/API 服務模式。",
        "false 表示保持非 WebUI 預設啟動行為；顯式 CLI 參數仍可能覆蓋該設定。"
      ],
      "impact": [
        "影響 main.py 或相關服務入口下一次啟動時的預設模式。"
      ],
      "notes": [
        "儲存後需要重啟相關程式才會生效。",
        "不要把該開關理解為目前 Web 設定頁的即時啟停按鈕。"
      ]
    },
    "settings.system.WEBUI_AUTO_BUILD": {
      "title": "啟動前自動構建前端",
      "summary": "控制後端啟動 WebUI 前是否自動檢查並構建前端靜態產出。",
      "usage": "原始碼部署通常保持 true；已預構建映象、離線環境或受限環境可設為 false。",
      "valueNotes": [
        "true 時啟動流程會嘗試準備 apps/dsa-web 靜態產出。",
        "false 時只檢查已有構建產出；如果產出缺失，WebUI 可能不可用或只看到後端警告。"
      ],
      "impact": [
        "影響 WebUI 下一次啟動時前端靜態資源是否自動準備。"
      ],
      "notes": [
        "儲存後不會立即觸發構建，需要重啟相關後端程式。",
        "在 Docker 或釋出包中關閉前，請確認構建產出已經隨映象或安裝包提供。"
      ]
    },
    "settings.system.ADMIN_AUTH_ENABLED": {
      "title": "Web 登入保護",
      "summary": "啟用 WebUI 管理員密碼保護。",
      "usage": "請通過 WebUI 的認證設定入口啟用或關閉；忘記密碼可執行 python -m src.auth reset_password。",
      "valueNotes": [
        "直連公網、區域網共享或反向代理部署時建議啟用。",
        "該欄位在通用設定頁僅作說明展示，避免繞過認證設定流程。"
      ],
      "impact": [
        "影響 WebUI 登入、設定頁存取和管理操作保護。"
      ],
      "notes": [
        "啟用前請確認部署環境可以持久化認證資料；手動改 .env 後需要重啟程式或使用認證設定流程重新整理狀態。"
      ]
    },
    "settings.system.TRUST_X_FORWARDED_FOR": {
      "title": "信任 X-Forwarded-For",
      "summary": "在可信反向代理後使用 X-Forwarded-For 識別真實客戶端 IP。",
      "usage": "僅單層可信反向代理場景設為 true；直連公網保持 false。",
      "valueNotes": [
        "多級代理或 CDN 場景下限流 key 可能退化為邊緣代理 IP。"
      ],
      "impact": [
        "影響登入限流、審計和真實 IP 識別。"
      ],
      "notes": [
        "不可信代理鏈上開啟會允許客戶端偽造來源 IP。"
      ]
    },
    "settings.system.schedule": {
      "title": "定時任務",
      "summary": "控制是否啟用每日定時分析以及啟動時是否立即執行一次。",
      "usage": "SCHEDULE_TIME 使用 HH:MM 24 小時格式；SCHEDULE_TIMES 可設定逗號分隔的多個 HH:MM 時間點；SCHEDULE_ENABLED 控制 runtime scheduler 是否啟用；DSA_RUNTIME_SCHEDULER_TIMEOUT_SECONDS 控制單次 Web/API 定時分析的硬逾時，預設 2700 秒、最小 60 秒。",
      "valueNotes": [
        "已執行的 schedule 模式會在下一輪排程檢查中讀取新的 SCHEDULE_TIME / SCHEDULE_TIMES 並重建 daily jobs。",
        "WebUI/API/Desktop 長執行程式儲存 SCHEDULE_ENABLED、SCHEDULE_TIME 或 SCHEDULE_TIMES 後會按新設定啟停或重建 runtime scheduler。",
        "修改 DSA_RUNTIME_SCHEDULER_TIMEOUT_SECONDS 後，下一次分析會使用新值，無需重建 daily jobs；逾時會終止獨立分析程式。",
        "定時任務觸發時會讀取目前儲存的 STOCK_LIST。"
      ],
      "impact": [
        "影響 schedule 模式下自動分析頻率、啟動行為和通知推播時間。"
      ],
      "notes": [
        "注意執行環境時區，容器和伺服器時區可能與本地不同。",
        "SCHEDULE_RUN_IMMEDIATELY 仍是啟動期行為；儲存後不會立即觸發一次分析。"
      ]
    },
    "settings.system.RUN_IMMEDIATELY": {
      "title": "啟動後立即執行",
      "summary": "控制非定時模式啟動時是否立即執行一次分析。",
      "usage": "需要只啟動服務、不立即分析時設為 false。",
      "valueNotes": [
        "與 SCHEDULE_RUN_IMMEDIATELY 分別控制非定時和定時模式。"
      ],
      "impact": [
        "影響服務啟動後的首次分析行為。"
      ],
      "notes": [
        "這是非 schedule 模式的啟動期單次執行設定，儲存後不會讓目前 WebUI/API 程式立即觸發分析。",
        "CLI 參數和執行模式也會影響最終行為；修改後需重啟非 schedule 程式後生效。"
      ]
    },
    "settings.system.TRADING_DAY_CHECK_ENABLED": {
      "title": "交易日檢查",
      "summary": "控制非交易日是否跳過分析。",
      "usage": "預設 true；需要強制執行可設為 false 或使用 --force-run。",
      "valueNotes": [
        "會結合市場日曆判斷 A 股、港股、美股等市場是否開市。"
      ],
      "impact": [
        "影響定時任務、CLI 和 GitHub Actions 手動執行是否在休市日執行；Web/API 大盤復盤按鈕會直接提交任務。"
      ],
      "notes": [
        "關閉後休市日可能生成缺少即時行情的報告。"
      ]
    },
    "settings.system.HTTP_PROXY": {
      "title": "網路代理",
      "summary": "為外部 API、模型服務或搜尋請求設定代理地址。",
      "usage": "填寫 http://host:port 形式；HTTPS_PROXY 可用於 HTTPS 請求代理。",
      "valueNotes": [
        "代理是否生效取決於底層庫和執行環境變數讀取方式。"
      ],
      "impact": [
        "影響資料來源、LLM、搜尋和通知等外部網路請求。"
      ],
      "notes": [
        "不要把代理地址寫成只在本機可見但容器不可達的 127.0.0.1。"
      ]
    },
    "settings.llm_channel.channel_name": {
      "title": "通道名稱",
      "summary": "通道名稱用於生成 LLM_<NAME>_* 環境變數。",
      "usage": "只能使用小寫字母、數字和底線；儲存後會寫入 LLM_CHANNELS。",
      "valueNotes": [
        "例如 deepseek 會對應 LLM_DEEPSEEK_BASE_URL、LLM_DEEPSEEK_API_KEY(S)、LLM_DEEPSEEK_MODELS。"
      ],
      "impact": [
        "影響通道環境變數命名、執行時選擇和 GitHub Actions 顯式對映。"
      ],
      "notes": [
        "修改名稱不會自動遷移舊通道的所有外部環境變數。"
      ]
    },
    "settings.llm_channel.protocol": {
      "title": "通道協議",
      "summary": "宣告該通道使用哪類相容協議。",
      "usage": "OpenAI Compatible 適合大多數中轉和相容服務；官方 Gemini/Anthropic/DeepSeek 可選擇對應協議。",
      "valueNotes": [
        "協議會影響模型名前綴歸一、連線測試和模型發現方式。"
      ],
      "impact": [
        "影響請求介面卡、模型列表解析和執行時模型引用。"
      ],
      "notes": [
        "協議與 Base URL、API Key 所屬服務必須匹配。"
      ]
    },
    "settings.llm_channel.api_surface": {
      "title": "API Surface",
      "summary": "選擇該通道實際呼叫 Chat Completions 還是 Responses API。",
      "usage": "絕大多數相容服務保持預設；僅在模型明確要求 Responses API 時選擇 Responses。",
      "valueNotes": [
        "一個通道內的模型共享同一 API Surface；同一模型別名跨通道也不能混用兩種 Surface，需要時請使用不同別名。"
      ],
      "impact": [
        "影響連線測試、普通分析、Agent、流式輸出和工具呼叫的實際端點。"
      ],
      "notes": [
        "Responses 目前僅支援 OpenAI Compatible 協議，模型不能顯式使用 anthropic/、gemini/、xai/ 等其他 LiteLLM provider 前綴；不會在失敗後自動切換端點。"
      ]
    },
    "settings.llm_channel.base_url": {
      "title": "Base URL",
      "summary": "該通道的介面根地址。",
      "usage": "OpenAI-compatible 服務通常填寫以 /v1 結尾的地址；部分官方 SDK 通道可留空。",
      "valueNotes": [
        "服務商預設只提供參考值，實際可用性取決於帳號、地區和 provider 目前介面。"
      ],
      "impact": [
        "影響連線測試、模型發現和所有該通道的 LLM 請求。"
      ],
      "notes": [
        "不要把不同 provider 的 API Key 和 Base URL 混用。"
      ]
    },
    "settings.llm_channel.api_key": {
      "title": "API Key",
      "summary": "該通道呼叫模型服務所需的存取金鑰。",
      "usage": "單個 Key 直接填寫；多個 Key 使用英文逗號分隔。",
      "valueNotes": [
        "本地 Ollama 等無需驗證的服務可留空。"
      ],
      "impact": [
        "影響連線測試、模型發現、執行時呼叫和 Key 輪換。"
      ],
      "notes": [
        "不要在截圖、日誌或 issue 中暴露真實 Key。"
      ]
    },
    "settings.llm_channel.models": {
      "title": "通道模型列表",
      "summary": "宣告該通道可供執行時選擇的模型。",
      "usage": "可點選「取得模型」從支援 /models 的通道拉取，也可手動填寫逗號分隔列表。",
      "valueNotes": [
        "儲存時執行時主模型、Agent 模型、Vision 模型和 fallback 會引用這裡的模型。"
      ],
      "impact": [
        "影響可選擇模型、儲存前失效模型清理和執行時模型路由。"
      ],
      "notes": [
        "模型是否真正可用仍取決於服務商權限和執行時連線測試。"
      ]
    },
    "settings.llm_channel.capability_checks": {
      "title": "執行時能力檢測",
      "summary": "手動驗證目前通道模型是否支援 JSON、tools、stream 或 vision。",
      "usage": "選擇能力後點擊檢測；檢測會發起真實 LLM 請求。",
      "valueNotes": [
        "多選檢測可能需要 20-40 秒，並可能消耗 provider 額度。"
      ],
      "impact": [
        "僅影響目前頁面診斷結果，不會改變儲存設定。"
      ],
      "notes": [
        "能力標籤是參考，最終以檢測結果和實際呼叫為準。"
      ]
    },
    "settings.llm_channel.temperature": {
      "title": "Temperature",
      "summary": "執行時統一取樣溫度。",
      "usage": "滑塊範圍 0 到 2；低值更穩定，高值更隨機。",
      "valueNotes": [
        "儲存後寫入 LLM_TEMPERATURE。"
      ],
      "impact": [
        "影響普通分析、Agent 和報告生成中的模型輸出穩定性。"
      ],
      "notes": [
        "結構化輸出不穩定時優先降低 temperature。"
      ]
    },
    "settings.llm_channel.primary_model": {
      "title": "主模型",
      "summary": "普通分析流程預設使用的執行時模型。",
      "usage": "從已啟用通道的模型列表中選擇；自動模式使用第一個可用模型。",
      "valueNotes": [
        "儲存後寫入 LITELLM_MODEL。"
      ],
      "impact": [
        "影響個股分析、大盤復盤和預設報告生成。"
      ],
      "notes": [
        "如果模型不在已啟用通道列表中，儲存時可能被清理或要求重新選擇。"
      ]
    },
    "settings.llm_channel.agent_primary_model": {
      "title": "Agent 主模型",
      "summary": "Agent 流程專用主模型。",
      "usage": "可選擇獨立模型；自動模式繼承普通分析主模型。",
      "valueNotes": [
        "儲存後寫入 AGENT_LITELLM_MODEL。"
      ],
      "impact": [
        "影響問股、策略 Agent 和相關工具呼叫。"
      ],
      "notes": [
        "Agent 模型可比普通分析模型更強，但成本和延遲也可能更高。"
      ]
    },
    "settings.llm_channel.fallback_models": {
      "title": "備選模型",
      "summary": "主模型失敗時使用的備用模型集合。",
      "usage": "勾選一個或多個模型；主模型不會重複加入備選模型。",
      "valueNotes": [
        "儲存後寫入 LITELLM_FALLBACK_MODELS。"
      ],
      "impact": [
        "影響 LLM 失敗時的降級成功率和跨 provider 行為差異。"
      ],
      "notes": [
        "備用模型應先經過連線測試或實際呼叫驗證。"
      ]
    },
    "settings.llm_channel.vision_model": {
      "title": "Vision 模型",
      "summary": "用於截圖識別、影像輸入或視覺相關能力的模型。",
      "usage": "選擇支援影像輸入的模型；自動模式跟隨預設 Vision 邏輯。",
      "valueNotes": [
        "儲存後寫入 VISION_MODEL。"
      ],
      "impact": [
        "影響圖片/截圖相關提取和視覺分析能力。"
      ],
      "notes": [
        "DeepSeek 等文字模型不一定支援 vision，請用能力檢測確認。"
      ]
    },
    "settings.agent.AGENT_MODE": {
      "title": "Agent 模式",
      "summary": "啟用 ReAct Agent 進行股票分析，替代普通分析流程。",
      "usage": "開啟後，系統使用多步推理 Agent 替代單輪 LLM 分析，可呼叫工具、檢索新聞和執行複雜推理流程。",
      "valueNotes": [
        "關閉時使用普通單輪 LLM 分析模式。",
        "Agent 模式可配合 AGENT_ARCH 選擇 single（經典 ReAct）或 multi（編排器 pipeline）。"
      ],
      "impact": [
        "影響個股分析流程、報告生成品質和 LLM 呼叫次數。"
      ],
      "notes": [
        "Agent 模式會消耗更多 token 和時間，適合需要深度推理的場景。"
      ]
    },
    "settings.agent.AGENT_BACKEND": {
      "title": "問股生成方式",
      "showFieldKey": false,
      "summary": "選擇問股 Chat 的預設模型執行方式。",
      "usage": "通常保持「自動（推薦）」；自動與預設模型設定都使用現有 LiteLLM 路由。",
      "valueNotes": [
        "Codex App Server 已移除。舊值仍顯示，須主動選擇合法值並儲存；不會自動切換模型或帳號。"
      ],
      "impact": [
        "只影響問股 Chat；獨立 Codex CLI 普通報告、定時分析、Multi Agent 和 Deep Research 保持原路徑。"
      ],
      "notes": [
        "狀態與草稿預覽只檢查設定，不啟動外部命令或呼叫模型。顯式儲存或匯入退役值會被拒絕，無關設定儲存不受舊值影響。"
      ],
      "examples": []
    },
    "settings.agent.AGENT_GENERATION_BACKEND": {
      "title": "問股生成方式",
      "showFieldKey": false,
      "summary": "決定問股助手用哪種方式生成回覆，並配合工具查詢行情、新聞和歷史資料。",
      "usage": "通常保持「自動」。系統會選擇目前可用的方式來回答問題並呼叫資料工具；如果沒有明確要固定方式，無需調整。",
      "valueNotes": [
        "如果不確定，選擇「自動」即可。",
        "只有當你明確要固定使用普通模型設定時，才改為「預設模型設定」。",
        "本地 CLI 生成方式目前不能直接用於問股助手的資料工具呼叫；顯式選擇後會提示不可用，或按設定改用普通模型設定。"
      ],
      "impact": [
        "影響問股助手的回覆生成和工具呼叫入口，不改變它能使用哪些工具。"
      ],
      "notes": [
        "想恢復預設行為，選擇「自動」並儲存設定。",
        "這項設定只影響問股助手，不會改變普通個股分析和大盤復盤的生成方式。"
      ],
      "examples": []
    },
    "settings.agent.AGENT_MAX_STEPS": {
      "title": "Agent 最大推理步數",
      "summary": "控制預設模型 Agent 的推理步數上限。",
      "usage": "使用預設模型時，預設值讓每個子 Agent 使用各自預設步數；調高後統一提升，調低後裁剪預設步數。",
      "valueNotes": [
        "步數越高，推理越深入，但耗時和 token 消耗也越大。",
        "部分複雜場景（如多策略編排）可能需要更高步數。"
      ],
      "impact": [
        "影響預設模型 Agent 的推理深度、耗時和 token 消耗。"
      ],
      "notes": [
        "設為 0 或極低值可能導致推理不完整。"
      ]
    },
    "settings.agent.AGENT_SKILLS": {
      "title": "Agent 策略列表",
      "summary": "指定 Agent 使用的策略技能列表。",
      "usage": "使用英文逗號分隔策略名；留空使用預設策略（bull_trend）；設為 all 啟用全部策略。",
      "valueNotes": [
        "設定具體策略（非 all）時，定時任務會自動使用 Agent pipeline。",
        "可用策略取決於 strategies/ 目錄中的定義檔案。"
      ],
      "impact": [
        "影響 Agent 分析時使用的策略選擇和最終訊號綜合。"
      ],
      "notes": [
        "自訂策略需放在 AGENT_SKILL_DIR 指定的目錄中。"
      ]
    },
    "settings.agent.AGENT_SKILL_DIR": {
      "title": "策略目錄",
      "summary": "存放 Agent 策略定義檔案的目錄。",
      "usage": "填寫相對於專案根目錄的路徑；目錄內可放置 YAML 或 SKILL.md 格式的策略定義。",
      "valueNotes": [
        "預設 strategies 目錄包含內建策略。"
      ],
      "impact": [
        "影響 Agent 可發現的策略列表。"
      ],
      "notes": [
        "修改目錄後需要確保新目錄中包含有效的策略定義檔案。"
      ]
    },
    "settings.agent.AGENT_NL_ROUTING": {
      "title": "自然語言路由",
      "summary": "允許 bot dispatcher 通過自然語言識別將股票查詢路由到 Agent。",
      "usage": "開啟後，私訊中高置信度的股票相關訊息（或群組 @機器人）會自動路由到 Agent，無需顯式命令。",
      "valueNotes": [
        "僅影響 bot 接入場景（飛書、Telegram 等），不影響 Web API。"
      ],
      "impact": [
        "影響 bot 互動體驗和 Agent 觸發方式。"
      ],
      "notes": [
        "需要同時啟用 Agent 模式和對應 bot 通道。"
      ]
    },
    "settings.agent.AGENT_ARCH": {
      "title": "Agent 架構",
      "summary": "選擇 Agent 執行架構。",
      "usage": "single 使用經典 ReAct 執行器；multi 使用編排器 pipeline，可分配多個專項子 Agent。",
      "valueNotes": [
        "single 適合簡單場景，推理流程短。",
        "multi 適合複雜分析，支援技術分析、情報收集、風險評估等專項子 Agent 協作。"
      ],
      "impact": [
        "影響 Agent 分析流程、子 Agent 排程和最終報告結構。"
      ],
      "notes": [
        "選擇 multi 後可通過 AGENT_ORCHESTRATOR_MODE 調整 pipeline 模式。"
      ]
    },
    "settings.agent.AGENT_ORCHESTRATOR_MODE": {
      "title": "編排器模式",
      "summary": "僅在 AGENT_ARCH=multi 時生效，控制 pipeline 包含哪些子 Agent。",
      "usage": "quick：技術→決策；standard：技術→情報→決策；full：技術→情報→風險→決策；specialist：full + 每策略專項 Agent。",
      "valueNotes": [
        "模式越完整，分析越深入，但耗時和 token 消耗也越大。",
        "specialist 模式會為每個策略啟動獨立 Agent。"
      ],
      "impact": [
        "影響多 Agent 分析流程的深度和資源消耗。"
      ],
      "notes": [
        "該欄位僅在 AGENT_ARCH=multi 時生效。"
      ]
    },
    "settings.agent.AGENT_ORCHESTRATOR_TIMEOUT_S": {
      "title": "Agent 逾時",
      "summary": "Agent 執行的共享逾時預算（秒）。",
      "usage": "single 模式下作為整體 ReAct 迴圈逾時；multi 模式下作為協作 pipeline 總逾時。設為 0 停用逾時。",
      "valueNotes": [
        "逾時後 Agent 會回傳已完成的部分結果。",
        "分析多檔股票或 specialist 模式建議適當調高。"
      ],
      "impact": [
        "影響 Agent 分析的最大等待時間。"
      ],
      "notes": [
        "逾時不影響其他股票的分析流程。"
      ]
    },
    "settings.agent.AGENT_SKILL_CONCURRENCY": {
      "title": "策略專家並行數",
      "summary": "控制 specialist 模式下最多同時執行多少個策略專家 Agent。",
      "usage": "預設 3，允許範圍 1 到 4。調低可減少瞬時模型呼叫壓力，調高可縮短多策略批處理等待時間。",
      "valueNotes": [
        "該值只限制策略專家 batch 的並行，不改變最終參與綜合的策略選擇。",
        "整體 Agent 逾時仍是共享預算；並行數低於策略數時，單個策略會按批次數量分攤剩餘預算。"
      ],
      "impact": [
        "影響 specialist 多策略分析的並行度、耗時和模型呼叫峰值。"
      ],
      "notes": [
        "單個策略失敗或逾時會進入診斷資訊，不阻塞其它策略和最終決策。"
      ]
    },
    "settings.agent.AGENT_RISK_OVERRIDE": {
      "title": "風險 Agent 否決權",
      "summary": "允許風險 Agent 在檢測到關鍵風險訊號時否決買入訊號。",
      "usage": "開啟後，full/specialist 模式中的風險 Agent 可將買入建議降級為觀望或賣出。",
      "valueNotes": [
        "僅在 AGENT_ORCHESTRATOR_MODE 包含風險階段時生效。"
      ],
      "impact": [
        "影響最終投資建議的風險保守程度。"
      ],
      "notes": [
        "關閉後風險 Agent 的意見僅作參考，不會否決決策。"
      ]
    },
    "settings.agent.DEEP_RESEARCH": {
      "title": "Deep Research",
      "summary": "控制 Deep Research 的 token 預算和逾時。",
      "usage": "AGENT_DEEP_RESEARCH_BUDGET 設定最大 token 預算；AGENT_DEEP_RESEARCH_TIMEOUT 設定逾時秒數。",
      "valueNotes": [
        "預算覆蓋規劃、後續研究和最終綜合所有階段。",
        "預算越高，研究越深入，但消耗也越大。"
      ],
      "impact": [
        "影響 Deep Research 功能的深度和耗時。"
      ],
      "notes": [
        "Deep Research 在 Agent 模式下可用。"
      ]
    },
    "settings.agent.AGENT_MEMORY_ENABLED": {
      "title": "Agent 記憶系統",
      "summary": "啟用記憶與校準系統，跟蹤 Agent 預測準確率並調整置信度。",
      "usage": "開啟後，系統會記錄每次預測結果，與後續實際走勢對比，用於校準未來分析的置信度。",
      "valueNotes": [
        "記憶資料需要積累一定量後才產生校準效果。"
      ],
      "impact": [
        "影響 Agent 置信度校準和長期分析品質。"
      ],
      "notes": [
        "需要配合回測功能使用效果更佳。"
      ]
    },
    "settings.agent.AGENT_SKILL_AUTOWEIGHT": {
      "title": "策略自動權重",
      "summary": "基於真實、可歸因且樣本充足的 Skill Outcome 保守調整策略權重。",
      "usage": "開啟後，僅當單個 Skill、週期和評估引擎版本獨立達到 30 條 evaluated Outcome 時，系統才使用貝葉斯收縮結果調整綜合訊號權重。",
      "valueNotes": [
        "沒有真實 Outcome、樣本不足或統計異常時保持中性權重 1.0。"
      ],
      "impact": [
        "影響多策略綜合時的相對權重，單個性能因子限制在約 0.833 至 1.2。"
      ],
      "notes": [
        "不使用全域回測勝率冒充 Skill 表現；目前平均方向收益不參與權重公式。"
      ]
    },
    "settings.agent.AGENT_SKILL_ROUTING": {
      "title": "策略路由模式",
      "summary": "控制策略選擇方式。",
      "usage": "auto 模式根據市場環境自動檢測並選擇相關策略；manual 模式僅使用 AGENT_SKILLS 中手動指定的策略。",
      "valueNotes": [
        "auto 模式會根據市場狀態（牛市/熊市/震盪等）動態調整策略選擇。"
      ],
      "impact": [
        "影響 Agent 分析時的策略覆蓋面。"
      ],
      "notes": [
        "manual 模式下需要確保 AGENT_SKILLS 已正確設定。"
      ]
    },
    "settings.agent.context_compression": {
      "title": "問股上下文壓縮",
      "summary": "控制問股可見對話歷史的滾動摘要壓縮，預設關閉以保持既有行為。",
      "usage": "AGENT_CONTEXT_COMPRESSION_ENABLED 開啟後，僅壓縮同一 session_id 下使用者可見的 user/assistant 文字歷史；profile 控制預設觸發閾值和保留輪次。",
      "valueNotes": [
        "cost、balanced、long_context_raw_first 分別偏向節省 token、均衡推薦和保留更多原文。",
        "AGENT_CONTEXT_COMPRESSION_TRIGGER_TOKENS 和 AGENT_CONTEXT_PROTECTED_TURNS 留空時跟隨目前 profile preset，顯式填寫時覆蓋 preset。"
      ],
      "impact": [
        "降低長問股會話的 token 消耗，但可能讓更早的對話細節以摘要形式參與後續回答。"
      ],
      "notes": [
        "該功能不處理 provider trace、thinking blocks、tool calls 或 tool results，也不改變同輪工具呼叫透傳。",
        "該設定只影響問股可見歷史壓縮，不改變 LLM provider、模型、Base URL、儲存清理或執行時優先順序語義。"
      ]
    },
    "settings.agent.event_monitor": {
      "title": "事件監控",
      "summary": "在定時模式下啟用後台事件監控，定期輪詢警示規則。",
      "usage": "AGENT_EVENT_MONITOR_ENABLED 開啟後台監控；AGENT_EVENT_MONITOR_INTERVAL_MINUTES 設定輪詢間隔（分鐘）。",
      "valueNotes": [
        "僅在定時（schedule）模式下生效。",
        "輪詢間隔過短可能增加 API 呼叫頻率。"
      ],
      "impact": [
        "影響後台警示檢測頻率和通知推播時機。"
      ],
      "notes": [
        "需要配合警示規則使用。"
      ]
    },
    "settings.agent.EVENT_ALERT_RULES_JSON": {
      "title": "事件警示規則（Legacy JSON）",
      "summary": "通過 JSON 陣列設定基礎價格和成交量警示規則。",
      "usage": "JSON 陣列格式，每條規則包含 alert_type、stock_code 和條件欄位。僅支援 price_cross、price_change_percent 和 volume_spike 三種基礎類型。",
      "valueNotes": [
        "技術指標、自選股、持股、大盤紅綠燈等進階規則需通過 Alert API 或 Web 警示中心管理，不在此 JSON 中設定。",
        "規則在定時模式下由事件監控定期評估。"
      ],
      "impact": [
        "影響後台警示檢測和通知推播。"
      ],
      "notes": [
        "該欄位為 Legacy 設定方式，進階規則請使用警示中心。"
      ]
    },
    "settings.backtest.BACKTEST_ENABLED": {
      "title": "回測開關",
      "summary": "啟用或關閉歷史分析回測功能。",
      "usage": "開啟後，系統會定期將歷史分析結果與後續實際走勢對比，評估策略準確率。",
      "valueNotes": [
        "回測記錄繼續用於歷史分析評估和現有記憶校準路徑；Skill 自動權重改用獨立的可歸因 Outcome 資料。",
        "關閉回測不影響已有回測記錄，但會停止新回測評估。"
      ],
      "impact": [
        "影響歷史回測評估、記憶校準和回測報告生成；不直接控制 Skill Outcome 權重。"
      ],
      "notes": [
        "AGENT_SKILL_AUTOWEIGHT 不再依賴全域回測勝率。"
      ]
    },
    "settings.backtest.eval_params": {
      "title": "回測評估參數",
      "summary": "控制回測評估視窗、最小記錄年齡和中性回報帶的參數組。",
      "usage": "BACKTEST_EVAL_WINDOW_DAYS 設定評估視窗（交易日數）；BACKTEST_MIN_AGE_DAYS 僅評估建立時間超過此天數的記錄；BACKTEST_NEUTRAL_BAND_PCT 設定中性回報帶百分比。",
      "valueNotes": [
        "評估視窗越長，包含的交易日越多，結果越穩定但延遲越高。",
        "BACKTEST_MIN_AGE_DAYS 用於排除過新的分析記錄，等待足夠後續走勢資料。",
        "BACKTEST_NEUTRAL_BAND_PCT 內的漲跌標記為中性，不判定為正確或錯誤。"
      ],
      "impact": [
        "影響回測結果的判定標準、覆蓋範圍和策略權重計算。"
      ],
      "notes": [
        "三個參數共同影響回測結果，建議組合調整。"
      ]
    },
    "settings.backtest.BACKTEST_ENGINE_VERSION": {
      "title": "回測引擎版本",
      "summary": "回測引擎版本標籤。",
      "usage": "一般無需修改；版本標籤用於標識目前使用的回測邏輯版本。",
      "valueNotes": [
        "不同版本可能使用不同的評估演算法或判定規則。"
      ],
      "impact": [
        "影響回測評估演算法和結果。"
      ],
      "notes": [
        "除非明確要求切換版本，否則保持預設。"
      ]
    },
    "settings.report.REPORT_SUMMARY_ONLY": {
      "title": "僅推播摘要",
      "summary": "只推播分析摘要，不推播個股詳情。適合跟蹤大量股票時快速概覽。",
      "usage": "開啟後，通知只包含整體摘要資訊；關閉後包含每檔股票的詳細分析。",
      "valueNotes": [
        "跟蹤股票較多時開啟可減少通知篇幅。"
      ],
      "impact": [
        "影響通知推播的內容詳細程度。"
      ],
      "notes": [
        "不影響 Web 端報告檢視。"
      ]
    },
    "settings.report.REPORT_SHOW_LLM_MODEL": {
      "title": "報告顯示模型名",
      "summary": "在報告頁尾展示本次分析使用的 LLM 模型名稱。",
      "usage": "開啟後，通知報告頁尾會顯示模型標識；關閉後隱藏。",
      "valueNotes": [
        "僅影響報告渲染，不改變模型選擇、執行時路由或遷移行為。"
      ],
      "impact": [
        "影響通知報告中的模型資訊可見性。"
      ],
      "notes": [
        "用於排查模型切換問題時可以臨時開啟。"
      ]
    },
    "settings.report.REPORT_TEMPLATES_DIR": {
      "title": "報告模板目錄",
      "summary": "Jinja2 報告模板的存放目錄。",
      "usage": "填寫相對於專案根目錄的路徑；目錄內放置 Jinja2 模板檔案。",
      "valueNotes": [
        "需要同時開啟 REPORT_RENDERER_ENABLED 才會使用模板渲染。"
      ],
      "impact": [
        "影響報告渲染使用的模板來源。"
      ],
      "notes": [
        "自訂模板需要符合 Jinja2 語法並包含必要的變數佔位。"
      ]
    },
    "settings.report.REPORT_RENDERER_ENABLED": {
      "title": "報告渲染引擎",
      "summary": "啟用 Jinja2 模板渲染引擎處理報告輸出。",
      "usage": "預設關閉；開啟後報告會通過 Jinja2 模板渲染，支援自訂格式。",
      "valueNotes": [
        "預設關閉以確保零迴歸風險。"
      ],
      "impact": [
        "影響報告最終輸出格式。"
      ],
      "notes": [
        "開啟前請確認 REPORT_TEMPLATES_DIR 中有有效的模板檔案。"
      ]
    },
    "settings.report.REPORT_INTEGRITY_ENABLED": {
      "title": "報告完整性校驗",
      "summary": "LLM 輸出後校驗必填欄位，缺失時重試或使用佔位符。",
      "usage": "開啟後系統會檢查報告是否包含必要的分析欄位；REPORT_INTEGRITY_RETRY 控制重試次數。",
      "valueNotes": [
        "校驗失敗的欄位會用佔位符填充。",
        "重試會增加 LLM 呼叫次數和耗時。"
      ],
      "impact": [
        "影響報告完整度和 LLM 呼叫次數。"
      ],
      "notes": [
        "REPORT_INTEGRITY_RETRY=0 時不重試，僅用佔位符。"
      ]
    },
    "settings.report.REPORT_HISTORY_COMPARE_N": {
      "title": "歷史訊號對比",
      "summary": "展示每檔股票最近 N 次分析的訊號對比。設為 0 關閉。",
      "usage": "開啟後，報告中會展示最近 N 次分析訊號的對比表格。",
      "valueNotes": [
        "N 越大對比範圍越廣，但表格越長。"
      ],
      "impact": [
        "影響報告中歷史訊號對比部分的展示。"
      ],
      "notes": [
        "設為 0 關閉該功能。"
      ]
    },
    "settings.report.SINGLE_STOCK_NOTIFY": {
      "title": "逐股即時推播",
      "summary": "每完成一檔股票分析後立即推播，而不是等全部完成後批次推播。",
      "usage": "開啟後，每檔股票分析完成後獨立傳送通知；關閉後彙總傳送。",
      "valueNotes": [
        "開啟後通知更及時，但推播頻率更高。"
      ],
      "impact": [
        "影響通知推播時機和頻率。"
      ],
      "notes": [
        "跟蹤大量股票時可能產生較多通知訊息。"
      ]
    },
    "settings.report.MERGE_EMAIL_NOTIFICATION": {
      "title": "合併郵件通知",
      "summary": "將個股分析與大盤復盤合併為一封郵件傳送。",
      "usage": "開啟後，個股分析和大盤復盤會合並在同一封郵件中傳送。",
      "valueNotes": [
        "僅在同時啟用了個股分析和大盤復盤時有效。"
      ],
      "impact": [
        "影響郵件通知的封數和內容組織。"
      ],
      "notes": [
        "關閉後個股分析和大盤復盤會分別傳送郵件。"
      ]
    },
    "settings.notification.channel_routing": {
      "title": "通知通道路由",
      "summary": "為不同類型的通知指定目標推播通道。",
      "usage": "三個路由欄位分別控制報告推播、警示推播和系統錯誤推播的目標通道。使用英文逗號分隔通道名；留空則推播到所有已設定通道。",
      "valueNotes": [
        "NOTIFICATION_REPORT_CHANNELS 控制日常分析報告推播通道。",
        "NOTIFICATION_ALERT_CHANNELS 控制事件警示推播通道。",
        "NOTIFICATION_SYSTEM_ERROR_CHANNELS 控制系統錯誤推播通道。",
        "可用通道取決於已設定的通知通道（如 email、feishu、telegram 等）。"
      ],
      "impact": [
        "影響不同通知類型的推播目標。"
      ],
      "notes": [
        "指定的通道必須已完成對應設定，否則不會生效。"
      ]
    },
    "settings.notification.dedup": {
      "title": "通知去重與冷卻",
      "summary": "控制靜態通知的去重時間視窗和冷卻時間。",
      "usage": "NOTIFICATION_DEDUP_TTL_SECONDS 設定去重時間視窗，同一去重 key 在視窗內只推播一次；NOTIFICATION_COOLDOWN_SECONDS 設定冷卻時間，同一冷卻 key 在視窗內只推播一次。",
      "valueNotes": [
        "兩個機制獨立生效，互不影響。",
        "都設為 0 時關閉對應去重或冷卻功能。"
      ],
      "impact": [
        "影響通知推播頻率和重複控制。"
      ],
      "notes": [
        "動態通知（如警示）有獨立的觸發和冷卻邏輯。"
      ]
    },
    "settings.notification.quiet_hours": {
      "title": "靜默時段",
      "summary": "在指定時間段內抑制通知推播。",
      "usage": "NOTIFICATION_QUIET_HOURS 使用 HH:MM-HH:MM 格式，支援跨夜；NOTIFICATION_TIMEZONE 指定對應時區。",
      "valueNotes": [
        "留空關閉靜默時段。",
        "時區留空時使用系統本地時區。"
      ],
      "impact": [
        "影響通知推播的時段。"
      ],
      "notes": [
        "靜默時段內的靜態通知會被抑制並跳過，不會在時段結束後補發。"
      ]
    },
    "settings.notification.MIN_SEVERITY": {
      "title": "最低通知等級",
      "summary": "過濾低於指定等級的靜態通知。",
      "usage": "設為 warning 時，只有 warning 及以上等級的通知會被推播；留空保留目前行為。",
      "valueNotes": [
        "等級從低到高依次為 info、warning、error、critical。"
      ],
      "impact": [
        "影響靜態通知的推播量。"
      ],
      "notes": [
        "動態通知（如警示）有獨立的事件和等級評估。"
      ]
    },
    "settings.notification.DAILY_DIGEST_ENABLED": {
      "title": "每日摘要（預留）",
      "summary": "預留功能開關，目前不會發送每日摘要。",
      "usage": "該欄位為 P4 預留功能，目前開啟後不會產生任何效果。",
      "valueNotes": [
        "保留用於後續每日摘要聚合推播功能。"
      ],
      "impact": [
        "目前無實際影響。"
      ],
      "notes": [
        "未來版本啟用後會聚合當日通知為一條摘要推播。"
      ]
    },
    "settings.system.LOG_LEVEL": {
      "title": "日誌級別",
      "summary": "控制應用日誌輸出的詳細程度。",
      "usage": "可選 DEBUG、INFO、WARNING、ERROR、CRITICAL；級別越高輸出越少。",
      "valueNotes": [
        "DEBUG 輸出最詳細的日誌，適合排查問題。",
        "部分執行時元件可能在重啟後才完全生效。"
      ],
      "impact": [
        "影響日誌輸出量和詳細程度。"
      ],
      "notes": [
        "修改後部分執行時元件可能需要重啟才能完全生效。"
      ]
    },
    "settings.system.DEBUG": {
      "title": "除錯模式",
      "summary": "開啟除錯模式，輸出詳細日誌資訊。",
      "usage": "開啟後會輸出更多內部狀態和除錯資訊。",
      "valueNotes": [
        "生產環境建議關閉以減少日誌量。"
      ],
      "impact": [
        "影響日誌詳細程度和執行時行為。"
      ],
      "notes": [
        "除錯模式可能影響效能，不建議長期開啟。"
      ]
    },
    "settings.system.MAX_WORKERS": {
      "title": "最大並行執行緒數",
      "summary": "控制同時執行的股票分析執行緒數量。",
      "usage": "設定並行分析的工作執行緒數；數值越高並行越高，但 API 限流風險也越大。",
      "valueNotes": [
        "建議保持較低值以避免觸發資料來源或 LLM API 的頻率限制。",
        "受限於 API Key 配額和網路頻寬。"
      ],
      "impact": [
        "影響分析總耗時和 API 呼叫頻率。"
      ],
      "notes": [
        "並行過高可能導致 API 回傳限流錯誤。"
      ]
    },
    "settings.system.ANALYSIS_DELAY": {
      "title": "分析間隔",
      "summary": "控制每檔股票分析之間的間隔秒數，用於限速。",
      "usage": "設為 0 無間隔；設為正值時每完成一檔股票後等待指定秒數再分析下一檔。",
      "valueNotes": [
        "適合在 API 有嚴格頻率限制時使用。"
      ],
      "impact": [
        "影響分析總耗時。"
      ],
      "notes": [
        "總耗時 ≈ 股票數 × 單股耗時 + (股票數-1) × ANALYSIS_DELAY。"
      ]
    },
    "settings.system.SAVE_CONTEXT_SNAPSHOT": {
      "title": "儲存分析上下文快照",
      "summary": "控制是否將分析歷史的整份 context_snapshot 持久化到資料庫。",
      "usage": "預設開啟。關閉後，新歷史記錄不會儲存 enhanced_context、market_phase_summary、AnalysisContextPack overview 或執行診斷快照等 context_snapshot 內容。",
      "valueNotes": [
        "關閉後，新歷史記錄的歷史詳情、completed 任務狀態和 Web 報告頁無法讀取低敏輸入資料塊摘要。",
        "該開關不關閉當次 AnalysisContextPack 構建，也不關閉 LLM Prompt 中的低敏 pack summary。",
        "CLI 的 --no-context-snapshot 與設為 false 的持久化效果一致。"
      ],
      "impact": [
        "影響歷史透明度、回測/診斷可用的上下文快照資訊和 Web 報告頁的資料來源摘要。"
      ],
      "notes": [
        "若需要完全關閉 P3-P5 pack 接入，需要回滾相關代碼；目前沒有執行時 pack 總開關。"
      ]
    },
    "settings.system.market_review": {
      "title": "大盤分析",
      "summary": "控制大盤分析功能的開關、支援的市場子集和配色方案。",
      "usage": "MARKET_REVIEW_ENABLED 開啟大盤分析；DAILY_MARKET_CONTEXT_ENABLED 預設開啟，會把當日大盤摘要用於個股分析 Prompt 與保守護欄；MARKET_REVIEW_REGION 支援輸入逗號分隔的市場子集（如 cn,us,jp 或 cn,us,jp,kr），不傳可回退為 cn；MARKET_REVIEW_COLOR_SCHEME 選擇配色。",
      "valueNotes": [
        "cn 覆蓋 A 股，hk 覆蓋港股，us 覆蓋美股，jp 覆蓋日股，kr 覆蓋韓股，tw 覆蓋台股，both 覆蓋全部六市場（cn,hk,us,jp,kr,tw），會增加請求次數和耗時；保留舊範圍請填 cn,hk,us,jp,kr。",
        "MARKET_REVIEW_REGION 直接寫入文字方塊，支援逗號分隔的子集；空值或非法值會回退到 cn。",
        "預設開啟 DAILY_MARKET_CONTEXT_ENABLED；設為 false 後仍可生成大盤復盤報告，但個股分析不會讀取大盤摘要或軟化買入/加碼建議。",
        "配色方案影響大盤報告中指數漲跌的顏色顯示：green_up 為綠漲紅跌，red_up 為紅漲綠跌。"
      ],
      "impact": [
        "影響分析報告中大盤概覽部分的內容和視覺呈現。"
      ],
      "notes": [
        "大盤分析依賴對應市場的指數資料來源可用性。"
      ]
    }
  },
  "fallbackTitle": "設定說明"
};
