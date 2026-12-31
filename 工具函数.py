# 工具函数.py
import re


def clean_text(text):
    """清理文本，去除多余符号和空格 - 增强安全性"""
    if text is None:
        return ""

    # 确保是字符串类型
    if not isinstance(text, str):
        text = str(text)

    # 清理文本
    cleaned = re.sub(r',', ' ', text)
    cleaned = re.sub(r'\s+', ' ', cleaned.strip())

    # 确保返回字符串，不为None
    return cleaned or ""
