# -*- coding: utf-8 -*-
import json
import math
import os
import re
import threading
import uuid
from functools import lru_cache

from aiohttp import web
import numpy as np
import torch
from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont, ImageOps
from PIL.PngImagePlugin import PngInfo

import folder_paths
from comfy.cli_args import args
from comfy_api.latest import io


MAX_LAYER_SIZE = 16384
MAX_STROKE_WIDTH = 256
DEFAULT_FONT_FAMILY = "Microsoft YaHei"

if os.name == "nt":
    import winreg


def _number(value, name, default=0.0):
    if value is None:
        return float(default)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"图层参数 {name} 必须是有限数字")
    return float(value)


def _font_directories():
    directories = []
    if os.name == "nt":
        windir = os.environ.get("WINDIR", r"C:\Windows")
        local_appdata = os.environ.get("LOCALAPPDATA", "")
        directories.append(os.path.join(windir, "Fonts"))
        if local_appdata:
            directories.append(os.path.join(local_appdata, "Microsoft", "Windows", "Fonts"))
    else:
        directories.extend([
            "/usr/share/fonts",
            "/usr/local/share/fonts",
            os.path.expanduser("~/.fonts"),
            os.path.expanduser("~/Library/Fonts"),
        ])
    return [path for path in directories if os.path.isdir(path)]


def _registry_font_files():
    if os.name != "nt":
        return []
    files = []
    for root in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
        try:
            key = winreg.OpenKey(root, r"SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts")
        except OSError:
            continue
        index = 0
        while True:
            try:
                _, value, _ = winreg.EnumValue(key, index)
            except OSError:
                break
            if isinstance(value, str) and value:
                files.append(value)
            index += 1
    return files


@lru_cache(maxsize=1)
def _installed_fonts():
    directories = _font_directories()
    candidates = set()
    for filename in _registry_font_files():
        if os.path.isabs(filename) and os.path.isfile(filename):
            candidates.add(os.path.realpath(filename))
            continue
        for directory in directories:
            path = os.path.join(directory, filename)
            if os.path.isfile(path):
                candidates.add(os.path.realpath(path))
    for directory in directories:
        try:
            names = os.listdir(directory)
        except OSError:
            continue
        for name in names:
            path = os.path.join(directory, name)
            if os.path.isfile(path) and os.path.splitext(name)[1].lower() in {".ttf", ".otf", ".ttc"}:
                candidates.add(os.path.realpath(path))

    fonts = {}
    for path in sorted(candidates):
        try:
            family = ImageFont.truetype(path, 20).getname()[0]
        except OSError:
            continue
        if family and any(character.isalnum() for character in family):
            fonts.setdefault(family, path)
    return fonts


def list_installed_fonts():
    return sorted(_installed_fonts(), key=str.casefold)


def add_routes(routes):
    @routes.get("/prompt_formula/fonts")
    async def list_fonts(request):
        return web.json_response({"fonts": list_installed_fonts()})

    @routes.post("/prompt_formula/merge")
    async def merge_layers(request):
        try:
            data = await request.json()
            item = data.get("base_image")
            if not isinstance(item, dict):
                raise ValueError("缺少底图信息")
            filename = item.get("filename")
            subfolder = item.get("subfolder", "")
            folder_type = item.get("type", "temp")
            if not isinstance(filename, str) or not filename or folder_type not in {"input", "output", "temp"}:
                raise ValueError("底图信息无效")
            if not isinstance(subfolder, str):
                raise ValueError("底图目录无效")
            source = f"{subfolder + '/' if subfolder else ''}{filename} [{folder_type}]"
            source_path = folder_paths.get_annotated_filepath(source)
            with Image.open(source_path) as source_image:
                base = ImageOps.exif_transpose(source_image).convert("RGBA")
            composed = _compose(base, _prepare_layers(data.get("layers", "[]")))
            filename_prefix = data.get("filename_prefix", "ComfyUI")
            if not isinstance(filename_prefix, str):
                raise ValueError("文件名前缀无效")
            if folder_type == "output":
                stem = os.path.splitext(filename)[0]
                match = re.match(r"^(.*)_\d{5}_$", stem)
                source_prefix = match.group(1) if match else stem
                target_prefix = f"{subfolder + '/' if subfolder else ''}{source_prefix}"
            else:
                target_prefix = filename_prefix
            output_dir = folder_paths.get_output_directory()
            full_output_folder, filename, counter, output_subfolder, _ = folder_paths.get_save_image_path(
                target_prefix, output_dir, composed.width, composed.height
            )
            output_filename = f"{filename}_{counter:05}_.png"
            composed.save(os.path.join(full_output_folder, output_filename), compress_level=4)
            return web.json_response({
                "image": {
                    "filename": output_filename,
                    "subfolder": output_subfolder,
                    "type": "output",
                }
            })
        except (ValueError, FileNotFoundError, OSError) as error:
            return web.json_response({"error": str(error)}, status=400)


_font_cache = threading.local()


def _load_font(size, family=None):
    # FreeType 字体对象不是线程安全的（执行线程与 /prompt_formula/merge 请求线程可能并发），
    # 这里按线程缓存，避免跨线程共享同一个字体对象
    cache = getattr(_font_cache, "fonts", None)
    if cache is None:
        cache = {}
        _font_cache.fonts = cache
    key = (family, size)
    font = cache.get(key)
    if font is not None:
        return font
    font = _create_font(size, family)
    if len(cache) >= 32:
        cache.clear()
    cache[key] = font
    return font


def _create_font(size, family=None):
    fonts = _installed_fonts()
    path = fonts.get(family) if family else None
    if path:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    for fallback in (DEFAULT_FONT_FAMILY, "SimHei", "Arial"):
        path = fonts.get(fallback)
        if path:
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                pass
    return ImageFont.load_default(size=size)


def _parse_layers(value):
    if isinstance(value, str):
        value = json.loads(value) if value.strip() else []
    if isinstance(value, dict):
        value = value.get("layers", [])
    if not isinstance(value, list):
        raise ValueError("图层数据必须是 JSON 数组")
    return value


def _add_image_stroke(image, width, color):
    radius = width
    size = (image.width + radius * 2, image.height + radius * 2)
    alpha = image.getchannel("A")
    for _ in range(radius):
        alpha = alpha.filter(ImageFilter.MaxFilter(3))
    padded_alpha = Image.new("L", size, 0)
    padded_alpha.paste(alpha, (radius, radius))
    stroke = Image.new("RGBA", size, (*color, 0))
    stroke.putalpha(padded_alpha)
    stroke.alpha_composite(image, (radius, radius))
    return stroke


def _prepare_layers(value):
    prepared = []
    for index, layer in enumerate(_parse_layers(value), start=1):
        if not isinstance(layer, dict):
            raise ValueError(f"第 {index} 个图层格式无效")
        if not layer.get("visible", True):
            continue

        layer_type = layer.get("type")
        opacity = max(0.0, min(1.0, _number(layer.get("opacity"), "不透明度", 1.0)))
        scale = _number(layer.get("scale"), "缩放", 1.0)
        if scale <= 0:
            raise ValueError(f"第 {index} 个图层的缩放必须大于 0")
        stroke_width = max(0, round(_number(layer.get("stroke_width"), "描边宽度", 0)))
        if stroke_width > MAX_STROKE_WIDTH:
            raise ValueError(f"第 {index} 个图层的描边宽度不能超过 {MAX_STROKE_WIDTH}")
        stroke_color = None
        if stroke_width > 0:
            try:
                stroke_color = ImageColor.getrgb(layer.get("stroke_color", "#000000"))
            except (TypeError, ValueError) as error:
                raise ValueError(f"第 {index} 个图层的描边颜色无效") from error
            if len(stroke_color) == 4:
                stroke_color = stroke_color[:3]
        x = layer.get("x")
        y = layer.get("y")
        x = None if x is None else _number(x, "X")
        y = None if y is None else _number(y, "Y")

        if layer_type == "image":
            source = layer.get("src")
            if not isinstance(source, str) or not source.strip():
                raise ValueError(f"第 {index} 个图片图层缺少素材路径")
            path = folder_paths.get_annotated_filepath(source)
            with Image.open(path) as source_image:
                image = ImageOps.exif_transpose(source_image).convert("RGBA")
            width = max(1, round(image.width * scale))
            height = max(1, round(image.height * scale))
            if width > MAX_LAYER_SIZE or height > MAX_LAYER_SIZE:
                raise ValueError(f"第 {index} 个图层缩放后超过 {MAX_LAYER_SIZE} 像素限制")
            if image.size != (width, height):
                image = image.resize((width, height), Image.Resampling.LANCZOS)
            if stroke_width > 0:
                if width + stroke_width * 2 > MAX_LAYER_SIZE or height + stroke_width * 2 > MAX_LAYER_SIZE:
                    raise ValueError(f"第 {index} 个图层添加描边后超过 {MAX_LAYER_SIZE} 像素限制")
                image = _add_image_stroke(image, stroke_width, stroke_color)
                if x is not None:
                    x -= stroke_width
                if y is not None:
                    y -= stroke_width
        elif layer_type == "text":
            text = layer.get("text", "")
            if not isinstance(text, str):
                raise ValueError(f"第 {index} 个文字图层的文字格式无效")
            if not text:
                continue
            font_size = _number(layer.get("font_size"), "字号", 48)
            if font_size <= 0:
                raise ValueError(f"第 {index} 个文字图层的字号必须大于 0")
            font_size = max(1, round(font_size * scale))
            if font_size > MAX_LAYER_SIZE:
                raise ValueError(f"第 {index} 个文字图层字号超过 {MAX_LAYER_SIZE} 像素限制")
            try:
                color = ImageColor.getrgb(layer.get("color", "#ffffff"))
            except (TypeError, ValueError) as error:
                raise ValueError(f"第 {index} 个文字图层的颜色无效") from error
            if len(color) == 4:
                color = color[:3]
            font = _load_font(font_size, layer.get("font_family"))
            spacing = max(4, round(font_size * 0.2))
            bounds = ImageDraw.Draw(Image.new("RGBA", (1, 1))).multiline_textbbox(
                (0, 0), text, font=font, spacing=spacing, align="left"
            )
            width = max(1, bounds[2] - bounds[0] + 4 + stroke_width * 2)
            height = max(1, bounds[3] - bounds[1] + 4 + stroke_width * 2)
            if width > MAX_LAYER_SIZE or height > MAX_LAYER_SIZE:
                raise ValueError(f"第 {index} 个文字图层超过 {MAX_LAYER_SIZE} 像素限制")
            image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
            ImageDraw.Draw(image).multiline_text(
                (2 + stroke_width - bounds[0], 2 + stroke_width - bounds[1]),
                text,
                font=font,
                fill=(*color, 255),
                stroke_width=stroke_width,
                stroke_fill=(*stroke_color, 255) if stroke_color else None,
                spacing=spacing,
                align="left",
            )
            if stroke_width > 0:
                if x is not None:
                    x -= stroke_width
                if y is not None:
                    y -= stroke_width
        else:
            raise ValueError(f"第 {index} 个图层类型必须是 image 或 text")

        if opacity < 1.0:
            image.putalpha(image.getchannel("A").point(lambda alpha: round(alpha * opacity)))
        prepared.append((image, x, y))
    return prepared


def _tensor_to_pil(image):
    array = (image.detach().cpu().float().numpy() * 255.0).clip(0, 255).astype(np.uint8)
    if array.shape[-1] == 1:
        array = np.repeat(array, 3, axis=-1)
    if array.shape[-1] not in (3, 4):
        raise ValueError(f"不支持的图像通道数: {array.shape[-1]}")
    return Image.fromarray(array)


def _pil_to_tensor(image, dtype, device):
    array = np.array(image).astype(np.float32) / 255.0
    return torch.from_numpy(array).to(device=device, dtype=dtype)


def _compose(base, layers):
    for image, x, y in layers:
        if x is None:
            x = (base.width - image.width) // 2
        if y is None:
            y = (base.height - image.height) // 2
        base.alpha_composite(image, (round(x), round(y)))
    return base


def _save_base_previews(base_images):
    temp_dir = folder_paths.get_temp_directory()
    prefix = f"layer_base_{uuid.uuid4().hex}_"
    results = []
    for index, image in enumerate(base_images):
        filename = f"{prefix}{index:05}.png"
        image.save(os.path.join(temp_dir, filename), compress_level=1)
        results.append({"filename": filename, "subfolder": "", "type": "temp"})
    return results


class PromptFormulaLayerSave(io.ComfyNode):
    @classmethod
    def define_schema(cls):
        return io.Schema(
            node_id="PromptFormulaLayerSave",
            display_name="图像保存（图层合成）",
            category="📕提示词公式/图像处理",
            search_aliases=["save image", "layers", "image editor", "保存图像", "图层", "文字"],
            description="输出连接点始终返回拼合图像；默认保存原图，点击合并输出时单独保存拼合图。",
            inputs=[
                io.Image.Input("images", display_name="图像", tooltip="作为最底层显示的输入图像。"),
                io.String.Input("filename_prefix", display_name="文件名前缀", default="ComfyUI", tooltip="保存文件名前缀，支持 ComfyUI 文件名格式。"),
                io.String.Input("layers", display_name="图层数据", default="[]", multiline=True, tooltip="图层编辑器序列化数据。"),
                io.Boolean.Input("merge_layers", display_name="合并图层", default=False, tooltip="兼容旧工作流；设为 true 时工作流运行会保存拼合图。"),
            ],
            hidden=[io.Hidden.prompt, io.Hidden.extra_pnginfo],
            is_output_node=True,
            outputs=[io.Image.Output(display_name="合并图像")],
        )

    @classmethod
    def execute(cls, images, filename_prefix="ComfyUI", layers="[]", merge_layers=False, prompt=None, extra_pnginfo=None):
        base_images = [_tensor_to_pil(image) for image in images]
        prepared_layers = _prepare_layers(layers)
        if prepared_layers:
            composed_images = [_compose(base.convert("RGBA"), prepared_layers) for base in base_images]
            if images.shape[-1] == 3:
                composed_images = [image.convert("RGB") for image in composed_images]
            composed_tensor = torch.stack([
                _pil_to_tensor(image, images.dtype, images.device) for image in composed_images
            ])
        else:
            composed_images = base_images
            composed_tensor = images
        save_images = composed_images if merge_layers else base_images
        base_previews = _save_base_previews(base_images)

        output_dir = folder_paths.get_output_directory()
        full_output_folder, filename, counter, subfolder, _ = folder_paths.get_save_image_path(
            filename_prefix, output_dir, save_images[0].width, save_images[0].height
        )
        metadata = None
        if not args.disable_metadata:
            metadata = PngInfo()
            if prompt is not None:
                metadata.add_text("prompt", json.dumps(prompt))
            if extra_pnginfo is not None:
                for key, value in extra_pnginfo.items():
                    metadata.add_text(key, json.dumps(value))

        results = []
        for batch_number, image in enumerate(save_images):
            filename_with_batch_num = filename.replace("%batch_num%", str(batch_number))
            output_filename = f"{filename_with_batch_num}_{counter:05}_.png"
            image.save(
                os.path.join(full_output_folder, output_filename),
                pnginfo=metadata,
                compress_level=4,
            )
            results.append({"filename": output_filename, "subfolder": subfolder, "type": "output"})
            counter += 1

        return io.NodeOutput(
            composed_tensor,
            ui={
                "images": results,
                "base_images": base_previews,
                "source_images": base_previews if merge_layers else results,
            },
        )
