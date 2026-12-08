# -*- coding: utf-8 -*-
"""
===================================
股票分析命令
===================================

分析指定股票，调用 AI 生成分析报告。
"""

import logging
import re
from typing import List, Optional, Tuple

from bot.commands.base import BotCommand
from bot.models import BotMessage, BotResponse
from src.services.market_symbol_utils import is_mainland_a_share_code, mainland_a_share_rejection_message
from src.services.stock_code_utils import is_code_like, resolve_index_stock_code_for_analysis
from src.services.stock_list_parser import ParseStatus, parse_analysis_target

logger = logging.getLogger(__name__)


class AnalyzeCommand(BotCommand):
    """
    股票分析命令
    
    分析指定股票代码，生成 AI 分析报告并推送。
    
    用法：
        /analyze AAPL         - 分析 Apple（精简报告）
        /analyze AAPL full    - 分析并生成完整报告
        /analyze HK00700      - 分析腾讯控股
    """
    
    @property
    def name(self) -> str:
        return "analyze"
    
    @property
    def aliases(self) -> List[str]:
        return ["a", "分析", "查"]
    
    @property
    def description(self) -> str:
        return "分析指定股票"
    
    @property
    def usage(self) -> str:
        return "/analyze <股票代码/股票名称> [full]"
    
    def validate_args(self, args: List[str]) -> Optional[str]:
        """验证参数（仅结构检查；语义校验在 execute 中完成）"""
        if not args:
            return "请输入股票代码或股票名称"
        return None
    
    def execute(self, message: BotMessage, args: List[str]) -> BotResponse:
        """执行分析命令"""
        raw = (args[0] or "").strip()
        if not raw:
            return BotResponse.error_response("请输入股票代码或股票名称")
        if is_mainland_a_share_code(raw):
            return BotResponse.error_response(mainland_a_share_rejection_message(raw))

        # 检查是否需要完整报告（默认精简，传 full/完整/详细 切换）
        report_type = "simple"
        if len(args) > 1 and args[1].lower() in ["full", "完整", "详细"]:
            report_type = "full"

        try:
            code, error_msg = self._resolve_analysis_input(raw)
            if code is None:
                return BotResponse.error_response(error_msg or "无法识别标的")
            if is_mainland_a_share_code(code):
                return BotResponse.error_response(mainland_a_share_rejection_message(code))

            logger.info(f"[AnalyzeCommand] 分析标的: {code}, 报告类型: {report_type}")

            # 调用分析服务
            from src.services.task_service import get_task_service
            from src.enums import ReportType

            service = get_task_service()

            # 提交异步分析任务
            result = service.submit_analysis(
                code=code,
                report_type=ReportType.from_str(report_type),
                source_message=message,
            )

            if result.get("success"):
                task_id = result.get("task_id", "")
                # ``extra`` 仅供内部任务 identity 透传（transport-independent
                # 消费者，如 E2E smoke），文本保持既有契约不变，平台适配器可忽略。
                response = BotResponse.markdown_response(
                    f"**分析任务已提交**\n\n"
                    f"• 标的: `{code}`\n"
                    f"• 报告类型: {ReportType.from_str(report_type).display_name}\n"
                    f"• 任务 ID: `{task_id[:20]}...`\n\n"
                    f"分析完成后将自动推送结果。"
                )
                response.extra = {
                    "task_id": task_id,
                    "stock_code": code,
                }
                return response
            error = result.get("error", "未知错误")
            return BotResponse.error_response(f"提交分析任务失败: {error}")

        except Exception as e:
            logger.error(f"[AnalyzeCommand] 执行失败: {e}")
            return BotResponse.error_response(f"分析失败: {str(e)[:100]}")

    def _resolve_analysis_input(self, raw: str) -> Tuple[Optional[str], Optional[str]]:
        """Resolve one ``/analyze`` argument into ``(code, error_message)``.

        1. Explicit CSI forms (``csi`` + digits, or digits + ``.csi``) belonged
           to the retired mainland index registry and surface the parser's
           ``unsupported`` details (never a stock-name fallback or a US-ticker
           guess).
        2. Legacy stock-code gate (case-insensitive): ``HK`` + five digits and
           US 1-5 letters with optional ``.XX`` suffix keep the legacy code
           path, so lowercase real tickers like ``usfd`` resolve to ``USFD``.
        3. Any remaining parser-UNSUPPORTED input (e.g. ``us1``,
           ``600519.BJ``, ``1234567.SH``) is an explicit error — never sent
           into stock-name resolution.
        4. Anything else code-like (``12345``, bare ``00700``) is an explicit
           error — never silently submitted.
        5. Non-code names through :func:`resolve_name_to_code`.

        Mainland A-share shapes (``600519`` / ``sh000016`` / ``csi000300``)
        never reach this method: :meth:`execute` rejects them first with
        ``unsupported_market_cn``. On failure returns ``(None, error_message)``.
        """
        from src.services.name_to_code_resolver import resolve_name_to_code

        target = parse_analysis_target(raw)
        if re.fullmatch(r"(?:csi\d+|\d+\.csi)", raw.strip().casefold()):
            reason = target.unsupported_reason or f"无法识别标的: {raw}"
            return None, f"无法分析 `{raw}`：{reason}"

        upper = raw.upper()
        if (
            re.fullmatch(r"HK\d{5}", upper)
            or re.fullmatch(r"[A-Z]{1,5}(?:\.[A-Z]{1,2})?", upper)
        ):
            return resolve_index_stock_code_for_analysis(raw), None

        if target.asset_type == ParseStatus.UNSUPPORTED:
            reason = target.unsupported_reason or f"无法识别标的: {raw}"
            return None, f"无法分析 `{raw}`：{reason}"

        if is_code_like(raw):
            return None, (
                f"无效的标的代码: `{raw}`"
                f"（HK+5位数字 / 美股1-5个字母 / 日韩台股需带 .T/.KS/.KQ/.TW/.TWO 后缀）"
            )

        code = resolve_name_to_code(raw)
        if not code:
            return None, f"无法识别标的: {raw}"
        return code, None
