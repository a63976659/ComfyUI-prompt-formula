import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const NODE_CLASS = "PromptFormulaLayerSave";
const TEXT_FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", "SimHei", Arial, sans-serif';
let installedFontsPromise = null;

function getInstalledFonts() {
    if (!installedFontsPromise) {
        installedFontsPromise = api.fetchApi("/prompt_formula/fonts")
            .then((response) => response.ok ? response.json() : { fonts: [] })
            .then((data) => Array.isArray(data.fonts) ? data.fonts : [])
            .catch(() => {
                installedFontsPromise = null;
                return [];
            });
    }
    return installedFontsPromise;
}

function fontFamilyCss(name) {
    return `"${String(name || "Microsoft YaHei").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function makeId() {
    return globalThis.crypto?.randomUUID?.() ?? `layer-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function finiteNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

function parseAnnotatedPath(source) {
    const match = String(source).match(/^(.*?)\s+\[(input|output|temp)\]$/i);
    const path = (match ? match[1] : String(source)).replace(/\\/g, "/");
    const type = match ? match[2].toLowerCase() : "input";
    const slash = path.lastIndexOf("/");
    return {
        filename: slash >= 0 ? path.slice(slash + 1) : path,
        subfolder: slash >= 0 ? path.slice(0, slash) : "",
        type,
    };
}

function annotatedPath(item) {
    const subfolder = item.subfolder ? `${item.subfolder}/` : "";
    return `${subfolder}${item.name} [${item.type || "input"}]`;
}

function viewUrl(item) {
    const params = new URLSearchParams();
    params.set("filename", item.filename);
    if (item.subfolder) params.set("subfolder", item.subfolder);
    params.set("type", item.type || "input");
    return api.apiURL(`/view?${params.toString()}`);
}

function loadImage(url, cache, loaded) {
    if (loaded.has(url)) return Promise.resolve(loaded.get(url));
    if (cache.has(url)) return cache.get(url);
    const promise = new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
            loaded.set(url, image);
            resolve(image);
        };
        image.onerror = () => {
            cache.delete(url);
            reject(new Error("图像加载失败"));
        };
        image.src = url;
    });
    cache.set(url, promise);
    return promise;
}

function normalizeLayers(value) {
    let data = value;
    if (typeof data === "string") {
        try {
            data = JSON.parse(data || "[]");
        } catch {
            return [];
        }
    }
    if (data && !Array.isArray(data)) data = data.layers;
    if (!Array.isArray(data)) return [];
    return data.filter((layer) => layer && (layer.type === "image" || layer.type === "text")).map((layer) => ({
        id: String(layer.id || makeId()),
        type: layer.type,
        name: String(layer.name || (layer.type === "image" ? "图片图层" : "文字图层")),
        src: String(layer.src || ""),
        text: String(layer.text ?? ""),
        color: String(layer.color || "#ffffff"),
        font_size: Math.max(1, finiteNumber(layer.font_size, 48)),
        font_family: String(layer.font_family || "Microsoft YaHei"),
        opacity: clamp(finiteNumber(layer.opacity, 1), 0, 1),
        scale: Math.max(0.01, finiteNumber(layer.scale, 1)),
        stroke_width: Math.max(0, finiteNumber(layer.stroke_width, 0)),
        stroke_color: String(layer.stroke_color || "#000000"),
        x: layer.x === null || layer.x === undefined ? null : finiteNumber(layer.x, 0),
        y: layer.y === null || layer.y === undefined ? null : finiteNumber(layer.y, 0),
        visible: layer.visible !== false,
    }));
}

function injectStyles() {
    if (document.getElementById("pf-layer-save-style")) return;
    const style = document.getElementById("pf-layer-save-style") || el("style");
    style.id = "pf-layer-save-style";
    style.textContent = `
.pf-layer-save{box-sizing:border-box;width:100%;padding:4px 6px 8px;color:var(--input-text,#ddd);font:12px Arial,"Microsoft YaHei",sans-serif;user-select:none}
.pf-layer-save *{box-sizing:border-box}
.pf-layer-save button,.pf-layer-save input,.pf-layer-save textarea{font:inherit;color:inherit}
.pf-layer-save button{cursor:pointer}
.pf-ls-toolbar{display:flex;gap:6px;margin-bottom:6px}
.pf-ls-toolbar .pf-ls-btn{flex:1;padding:4px 6px;white-space:nowrap}
.pf-ls-btn{min-height:28px;padding:4px 9px;border:1px solid var(--border-color,#4e4e4e);border-radius:5px;background:var(--comfy-input-bg,#222);color:var(--input-text,#ddd)}
.pf-ls-btn:hover{background:var(--content-bg,#4e4e4e)}
.pf-ls-btn:active{background:var(--primary-bg,#236692)}
.pf-ls-btn:disabled{opacity:.45;cursor:default}
.pf-ls-btn.primary{background:var(--primary-bg,#236692);border-color:var(--primary-bg,#236692);color:var(--primary-fg,#fff)}
.pf-ls-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px;height:24px;color:var(--descrip-text,#999);font-size:11px}
.pf-ls-batch{display:flex;align-items:center;gap:4px}
.pf-ls-batch .pf-ls-btn{min-height:22px;padding:1px 7px}
.pf-ls-preview-wrap{position:relative;overflow:hidden;border:1px solid var(--border-color,#4e4e4e);border-radius:6px;background:#202020}
.pf-ls-canvas{display:block;width:100%;height:218px;touch-action:none;cursor:default}
.pf-ls-status{height:22px;overflow:hidden;color:var(--descrip-text,#999);font-size:11px;line-height:22px;white-space:nowrap;text-overflow:ellipsis}
.pf-ls-section-title{display:flex;align-items:center;justify-content:space-between;height:26px;color:var(--descrip-text,#999);font-size:11px}
.pf-ls-layer-list{display:flex;flex-direction:column;gap:4px;max-height:116px;overflow:auto;padding:2px}
.pf-ls-layer-row{display:flex;align-items:center;gap:7px;min-height:32px;padding:4px 6px;border:1px solid transparent;border-radius:5px;background:var(--comfy-input-bg,#222);cursor:pointer}
.pf-ls-layer-row:hover{background:var(--content-bg,#4e4e4e)}
.pf-ls-layer-row.selected{border-color:var(--primary-bg,#3485bb);background:color-mix(in srgb,var(--primary-bg,#236692) 24%,var(--comfy-input-bg,#222))}
.pf-ls-layer-row.base{cursor:default;color:var(--descrip-text,#999);background:transparent;border-style:dashed}
.pf-ls-thumb{display:flex;flex:0 0 26px;align-items:center;justify-content:center;width:26px;height:26px;overflow:hidden;border-radius:3px;background:#111;color:#bbb;font-weight:700}
.pf-ls-thumb img{width:100%;height:100%;object-fit:cover}
.pf-ls-layer-info{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pf-ls-icon-btn{width:24px;height:24px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--descrip-text,#999);line-height:22px}
.pf-ls-icon-btn:hover{background:var(--content-bg,#4e4e4e);color:var(--input-text,#fff)}
.pf-ls-controls{display:flex;flex-direction:column;gap:7px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border-color,#4e4e4e)}
.pf-ls-empty-controls{height:32px;color:var(--descrip-text,#999);font-size:11px;line-height:32px;text-align:center}
.pf-ls-control-row{display:grid;grid-template-columns:52px minmax(0,1fr) 48px;align-items:center;gap:7px;min-height:24px}
.pf-ls-control-row.two{grid-template-columns:52px minmax(0,1fr) minmax(0,1fr)}
.pf-ls-control-label{color:var(--descrip-text,#999);font-size:11px}
.pf-ls-value{color:var(--input-text,#ddd);font-size:11px;text-align:right}
.pf-layer-save input[type="range"]{width:100%;accent-color:var(--primary-bg,#3485bb)}
.pf-layer-save input[type="number"],.pf-layer-save input[type="text"],.pf-layer-save textarea{min-width:0;width:100%;border:1px solid var(--border-color,#4e4e4e);border-radius:4px;outline:none;background:var(--comfy-input-bg,#222);color:var(--input-text,#ddd);user-select:text}
.pf-layer-save input[type="number"],.pf-layer-save input[type="text"]{height:25px;padding:2px 6px}
.pf-layer-save input:focus,.pf-layer-save textarea:focus{border-color:var(--primary-bg,#3485bb)}
.pf-layer-save textarea{height:52px;padding:5px 6px;resize:vertical;line-height:1.4}
.pf-ls-text-controls{display:flex;flex-direction:column;gap:7px}
.pf-ls-pair-row{display:flex;align-items:center;justify-content:space-between;gap:7px}
.pf-ls-pair{display:flex;align-items:center;gap:5px;min-width:0}
.pf-ls-pair .pf-ls-control-label{flex:0 0 auto;white-space:nowrap}
.pf-ls-pair input[type="number"]{flex:0 0 58px;width:58px}
.pf-ls-pair input[type="color"]{flex:0 0 52px;width:52px;height:25px;padding:1px;border:1px solid var(--border-color,#4e4e4e);border-radius:4px;background:var(--comfy-input-bg,#222)}
.pf-ls-font-row{display:block}
.pf-ls-combo{display:flex;align-items:center;gap:4px;width:100%;height:25px;padding:0 2px;border:1px solid var(--border-color,#4e4e4e);border-radius:999px;background:var(--comfy-input-bg,#222)}
.pf-ls-combo-arrow{display:flex;flex:0 0 22px;align-items:center;justify-content:center;width:22px;height:21px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--input-text,#ddd);font-size:9px;line-height:1}
.pf-ls-combo-arrow:hover:not(:disabled){background:var(--content-bg,#4e4e4e);color:#fff}
.pf-ls-combo-arrow:disabled{opacity:.35;cursor:default}
.pf-ls-combo-label{flex:0 0 auto;color:var(--input-text,#ddd);font-size:11px;white-space:nowrap}
.pf-ls-combo-value{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:right;color:var(--input-text,#ddd);font-size:11px}
.pf-ls-combo-toggle{display:flex;flex:1;align-items:center;justify-content:flex-end;gap:4px;min-width:0;height:21px;padding:0 2px 0 4px;border:0;border-radius:999px;background:transparent}
.pf-ls-combo-toggle:hover{background:var(--content-bg,#4e4e4e)}
.pf-ls-combo-caret{flex:0 0 auto;color:var(--descrip-text,#999);font-size:9px;line-height:1;transition:transform .12s}
.pf-ls-combo-toggle.open .pf-ls-combo-caret{transform:rotate(180deg)}
.pf-ls-font-list{position:relative;display:flex;flex-direction:column;gap:2px;max-height:168px;margin-top:4px;padding:3px;overflow-y:auto;border:1px solid var(--border-color,#4e4e4e);border-radius:5px;background:var(--comfy-input-bg,#222)}
.pf-ls-font-list[hidden]{display:none}
.pf-layer-save .pf-ls-font-option{flex:0 0 auto;min-height:24px;padding:2px 8px;overflow:hidden;border:0;border-radius:4px;background:transparent;font-size:11px;line-height:20px;text-align:left;white-space:nowrap;text-overflow:ellipsis}
.pf-layer-save .pf-ls-font-option:hover{background:var(--content-bg,#4e4e4e)}
.pf-layer-save .pf-ls-font-option.selected{background:var(--primary-bg,#236692);color:var(--primary-fg,#fff)}
.pf-ls-actions{display:flex;gap:6px;margin-top:1px}
.pf-ls-actions .pf-ls-btn{flex:1;min-height:26px;padding:3px 6px}
.pf-ls-hidden-input{display:none}
@media (max-width:360px){.pf-ls-canvas{height:190px}.pf-ls-layer-list{max-height:96px}}
`;
    document.head.appendChild(style);
}

function textLayerBounds(state, layer) {
    const fontSize = Math.max(1, layer.font_size * layer.scale);
    state.measureContext.font = `${fontSize}px ${fontFamilyCss(layer.font_family)}, ${TEXT_FONT_FAMILY}`;
    const lines = layer.text.split("\n");
    const width = Math.max(1, ...lines.map((line) => state.measureContext.measureText(line).width));
    return { width, height: Math.max(1, lines.length * fontSize * 1.2) };
}

function layerBounds(state, layer) {
    if (layer.type === "text") return textLayerBounds(state, layer);
    const url = viewUrl(parseAnnotatedPath(layer.src));
    const image = state.loadedImages.get(url);
    const width = (image?.naturalWidth || 64) * layer.scale;
    const height = (image?.naturalHeight || 64) * layer.scale;
    return { width, height };
}

function strokedImage(state, layer, bounds) {
    const image = state.loadedImages.get(viewUrl(parseAnnotatedPath(layer.src)));
    if (!image) return null;
    const key = `${layer.src}|${Math.round(bounds.width)}|${Math.round(bounds.height)}|${layer.stroke_width}|${layer.stroke_color}`;
    if (state.strokedImages.has(key)) return state.strokedImages.get(key);
    const renderScale = Math.min(1, 1024 / Math.max(bounds.width, bounds.height));
    const width = Math.max(1, Math.round(bounds.width * renderScale));
    const height = Math.max(1, Math.round(bounds.height * renderScale));
    const radius = Math.max(1, Math.round(layer.stroke_width * renderScale));
    const mask = document.createElement("canvas");
    mask.width = width + radius * 2;
    mask.height = height + radius * 2;
    const maskContext = mask.getContext("2d");
    maskContext.drawImage(image, radius, radius, width, height);

    const stroke = document.createElement("canvas");
    stroke.width = mask.width;
    stroke.height = mask.height;
    const strokeContext = stroke.getContext("2d");
    strokeContext.globalCompositeOperation = "lighten";
    const steps = Math.max(16, Math.ceil(Math.PI * 2 * radius));
    for (let index = 0; index < steps; index += 1) {
        const angle = index / steps * Math.PI * 2;
        strokeContext.drawImage(mask, Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    strokeContext.globalCompositeOperation = "source-in";
    strokeContext.fillStyle = layer.stroke_color;
    strokeContext.fillRect(0, 0, stroke.width, stroke.height);

    const result = document.createElement("canvas");
    result.width = mask.width;
    result.height = mask.height;
    const resultContext = result.getContext("2d");
    resultContext.drawImage(stroke, 0, 0);
    resultContext.drawImage(image, radius, radius, width, height);
    if (state.strokedImages.size > 32) state.strokedImages.clear();
    state.strokedImages.set(key, result);
    return result;
}

function currentBase(state) {
    return state.baseImages[state.baseIndex] || null;
}

function savedBaseSize(node) {
    const size = node.properties?.__pfLayerSaveBaseSize;
    if (!Array.isArray(size) || size.length !== 2) return null;
    const width = Number(size[0]);
    const height = Number(size[1]);
    return width > 0 && height > 0 ? { width, height } : null;
}

function currentSize(state) {
    const base = currentBase(state);
    return base
        ? { width: base.naturalWidth, height: base.naturalHeight }
        : state.baseSize || { width: 512, height: 512 };
}

function drawCheckerboard(ctx, width, height) {
    ctx.fillStyle = "#202020";
    ctx.fillRect(0, 0, width, height);
    const size = 10;
    ctx.fillStyle = "#262626";
    for (let y = 0; y < height; y += size) {
        for (let x = 0; x < width; x += size) {
            if ((x / size + y / size) % 2 === 0) ctx.fillRect(x, y, size, size);
        }
    }
}

function updatePreviewLabels(state) {
    const base = currentBase(state);
    const size = currentSize(state);
    state.sizeLabel.textContent = base || state.baseSize
        ? `${size.width} × ${size.height}${base ? "" : "（待运行）"}`
        : "512 × 512（待运行）";
    const count = Math.max(1, state.baseImages.length);
    state.batchLabel.textContent = `${state.baseIndex + 1} / ${count}`;
    state.prevButton.disabled = state.baseImages.length < 2;
    state.nextButton.disabled = state.baseImages.length < 2;
}

function renderCanvas(state) {
    const canvas = state.canvas;
    const base = currentBase(state);
    const size = currentSize(state);
    const availableWidth = canvas.clientWidth;
    const targetHeight = base || state.baseSize ? availableWidth * size.height / size.width : 218;
    if (availableWidth > 0 && Math.abs((parseFloat(canvas.style.height) || 0) - targetHeight) > 0.5) {
        canvas.style.height = `${targetHeight}px`;
    }
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const screenRect = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
    }
    state.cssWidth = width;
    state.cssHeight = height;
    state.domScaleX = screenRect.width / width;
    state.domScaleY = screenRect.height / height;

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawCheckerboard(ctx, width, height);

    const imageWidth = size.width;
    const imageHeight = size.height;
    const padding = base || state.baseSize ? 0 : 8;
    const scale = Math.min(
        (width - padding * 2) / imageWidth,
        (height - padding * 2) / imageHeight,
        1,
    );
    const drawWidth = imageWidth * scale;
    const drawHeight = imageHeight * scale;
    const x = (width - drawWidth) / 2;
    const y = (height - drawHeight) / 2;
    state.view = { x, y, scale, width: imageWidth, height: imageHeight };

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, drawWidth, drawHeight);
    ctx.clip();
    if (base) {
        ctx.drawImage(base, x, y, drawWidth, drawHeight);
    } else {
        ctx.fillStyle = "rgba(255,255,255,.32)";
        ctx.font = `12px ${TEXT_FONT_FAMILY}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("连接图像并运行后显示预览", width / 2, height / 2);
        ctx.textAlign = "start";
    }

    for (const layer of state.layers) {
        if (!layer.visible) continue;
        const bounds = layerBounds(state, layer);
        const layerX = layer.x ?? (imageWidth - bounds.width) / 2;
        const layerY = layer.y ?? (imageHeight - bounds.height) / 2;
        ctx.save();
        ctx.globalAlpha = layer.opacity;
        if (layer.type === "image") {
            const image = state.loadedImages.get(viewUrl(parseAnnotatedPath(layer.src)));
            if (image) {
                if (layer.stroke_width > 0) {
                    const outline = strokedImage(state, layer, bounds);
                    if (outline) {
                        const radius = layer.stroke_width;
                        ctx.drawImage(
                            outline,
                            x + (layerX - radius) * scale,
                            y + (layerY - radius) * scale,
                            (bounds.width + radius * 2) * scale,
                            (bounds.height + radius * 2) * scale,
                        );
                    }
                } else {
                    ctx.drawImage(
                        image,
                        x + layerX * scale,
                        y + layerY * scale,
                        bounds.width * scale,
                        bounds.height * scale,
                    );
                }
            }
        } else {
            const fontSize = layer.font_size * layer.scale;
            ctx.font = `${fontSize * scale}px ${fontFamilyCss(layer.font_family)}, ${TEXT_FONT_FAMILY}`;
            ctx.fillStyle = layer.color;
            ctx.textBaseline = "top";
            ctx.lineJoin = "round";
            if (layer.stroke_width > 0) {
                ctx.strokeStyle = layer.stroke_color;
                ctx.lineWidth = layer.stroke_width * 2 * scale;
            }
            const lineHeight = fontSize * 1.2 * scale;
            layer.text.split("\n").forEach((line, index) => {
                const textX = x + layerX * scale;
                const textY = y + layerY * scale + index * lineHeight;
                if (layer.stroke_width > 0) ctx.strokeText(line, textX, textY);
                ctx.fillText(line, textX, textY);
            });
        }
        ctx.restore();
    }
    ctx.restore();

    const selected = state.layers.find((layer) => layer.id === state.selectedId && layer.visible);
    if (selected) {
        const bounds = layerBounds(state, selected);
        const selectedX = selected.x ?? (imageWidth - bounds.width) / 2;
        const selectedY = selected.y ?? (imageHeight - bounds.height) / 2;
        const radius = selected.stroke_width;
        ctx.save();
        ctx.strokeStyle = "#4ea1ff";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(
            x + (selectedX - radius) * scale,
            y + (selectedY - radius) * scale,
            (bounds.width + radius * 2) * scale,
            (bounds.height + radius * 2) * scale,
        );
        ctx.restore();
    }
    updatePreviewLabels(state);
}

function createEditor(node) {
    const layersWidget = node.widgets?.find((widget) => widget.name === "layers" || widget.name === "图层");
    if (!layersWidget) return;
    layersWidget.type = "hidden";
    layersWidget.hidden = true;
    layersWidget.computeSize = () => [0, -4];
    const mergeWidget = node.widgets?.find((widget) => widget.name === "merge_layers");
    if (mergeWidget) {
        mergeWidget.type = "hidden";
        mergeWidget.hidden = true;
        mergeWidget.computeSize = () => [0, -4];
    }

    const makeButton = (text, title, className = "pf-ls-btn") => {
        const button = el("button", className, text);
        button.type = "button";
        if (title) button.title = title;
        return button;
    };

    const root = el("div", "pf-layer-save");
    const toolbar = el("div", "pf-ls-toolbar");
    const addImageButton = makeButton("添加图片", "上传一张或多张图片图层", "pf-ls-btn primary");
    const addTextButton = makeButton("添加文字", "添加可编辑文字图层");
    const mergeButton = makeButton("合并输出", "保存当前拼合图像", "pf-ls-btn primary");
    toolbar.append(addImageButton, addTextButton, mergeButton);

    const previewHead = el("div", "pf-ls-preview-head");
    const sizeLabel = el("span", "", "512 × 512（待运行）");
    const batch = el("div", "pf-ls-batch");
    const prevButton = makeButton("‹", "上一张", "pf-ls-btn");
    const batchLabel = el("span", "", "1 / 1");
    const nextButton = makeButton("›", "下一张", "pf-ls-btn");
    batch.append(prevButton, batchLabel, nextButton);
    previewHead.append(sizeLabel, batch);

    const previewWrap = el("div", "pf-ls-preview-wrap");
    const canvas = el("canvas", "pf-ls-canvas");
    previewWrap.appendChild(canvas);
    const statusLabel = el("div", "pf-ls-status", "运行会自动拼合输出；默认保存原图，点击合并输出保存拼合图。");

    const sectionTitle = el("div", "pf-ls-section-title");
    sectionTitle.append(el("span", "", "图层"), el("span", "", "顶部图层优先显示"));
    const layerList = el("div", "pf-ls-layer-list");

    const controls = el("div", "pf-ls-controls");
    const emptyControls = el("div", "pf-ls-empty-controls", "选择一个图层以调整不透明度、缩放和位置");
    const controlsBody = el("div", "pf-ls-text-controls");
    const selectionLabel = el("div", "pf-ls-control-label", "当前图层");

    const opacityRow = el("div", "pf-ls-control-row");
    const opacityRange = el("input");
    opacityRange.type = "range";
    opacityRange.min = "0";
    opacityRange.max = "100";
    opacityRange.step = "1";
    const opacityValue = el("span", "pf-ls-value", "100%");
    opacityRow.append(el("span", "pf-ls-control-label", "不透明度"), opacityRange, opacityValue);

    const scaleRow = el("div", "pf-ls-control-row");
    const scaleRange = el("input");
    scaleRange.type = "range";
    scaleRange.min = "1";
    scaleRange.max = "300";
    scaleRange.step = "1";
    const scaleValue = el("span", "pf-ls-value", "100%");
    scaleRow.append(el("span", "pf-ls-control-label", "缩放"), scaleRange, scaleValue);

    const strokeRow = el("div", "pf-ls-pair-row");
    const strokeCell = el("div", "pf-ls-pair");
    const strokeWidthInput = el("input");
    strokeWidthInput.type = "number";
    strokeWidthInput.min = "0";
    strokeWidthInput.max = "256";
    strokeWidthInput.step = "1";
    const strokeColorInput = el("input");
    strokeColorInput.type = "color";
    strokeCell.append(el("span", "pf-ls-control-label", "描边"), strokeWidthInput, strokeColorInput);
    const fontSizeCell = el("div", "pf-ls-pair");
    const fontSizeInput = el("input");
    fontSizeInput.type = "number";
    fontSizeInput.min = "1";
    fontSizeInput.step = "1";
    const colorInput = el("input");
    colorInput.type = "color";
    fontSizeCell.append(el("span", "pf-ls-control-label", "字号"), fontSizeInput, colorInput);
    strokeRow.append(strokeCell, fontSizeCell);

    const positionRow = el("div", "pf-ls-control-row two");
    const xInput = el("input");
    xInput.type = "number";
    xInput.step = "1";
    const yInput = el("input");
    yInput.type = "number";
    yInput.step = "1";
    positionRow.append(el("span", "pf-ls-control-label", "位置 X / Y"), xInput, yInput);

    const textControls = el("div", "pf-ls-text-controls");
    const textArea = el("textarea");
    textArea.placeholder = "输入文字，支持换行";
    const fontFamilyRow = el("div", "pf-ls-font-row");
    const fontCombo = el("div", "pf-ls-combo");
    const fontPrev = el("button", "pf-ls-combo-arrow", "◀");
    fontPrev.type = "button";
    fontPrev.title = "上一个字体";
    const fontValue = el("span", "pf-ls-combo-value", "Microsoft YaHei");
    const fontToggle = el("button", "pf-ls-combo-toggle");
    fontToggle.type = "button";
    fontToggle.title = "展开/收起字体列表";
    fontToggle.setAttribute("aria-expanded", "false");
    const fontCaret = el("span", "pf-ls-combo-caret", "▾");
    fontToggle.append(fontValue, fontCaret);
    const fontNext = el("button", "pf-ls-combo-arrow", "▶");
    fontNext.type = "button";
    fontNext.title = "下一个字体";
    fontCombo.append(fontPrev, el("span", "pf-ls-combo-label", "字体"), fontToggle, fontNext);
    const fontList = el("div", "pf-ls-font-list");
    fontList.hidden = true;
    fontList.setAttribute("role", "listbox");
    fontFamilyRow.append(fontCombo, fontList);
    textControls.append(textArea, fontFamilyRow);

    const actions = el("div", "pf-ls-actions");
    const upButton = makeButton("上移一层");
    const downButton = makeButton("下移一层");
    const deleteButton = makeButton("删除图层");
    actions.append(upButton, downButton, deleteButton);
    controlsBody.append(selectionLabel, opacityRow, scaleRow, strokeRow, positionRow, textControls, actions);
    controls.append(emptyControls, controlsBody);

    const fileInput = el("input", "pf-ls-hidden-input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.multiple = true;
    root.append(toolbar, previewHead, previewWrap, statusLabel, sectionTitle, layerList, controls, fileInput);
    root.addEventListener("pointerdown", (event) => event.stopPropagation());
    root.addEventListener("keydown", (event) => event.stopPropagation());

    const state = {
        node,
        layersWidget,
        root,
        canvas,
        sizeLabel,
        batchLabel,
        prevButton,
        nextButton,
        mergeButton,
        statusLabel,
        layerList,
        emptyControls,
        controlsBody,
        selectionLabel,
        opacityRange,
        opacityValue,
        scaleRange,
        scaleValue,
        strokeWidthInput,
        strokeColorInput,
        fontSizeCell,
        xInput,
        yInput,
        textControls,
        textArea,
        fontPrev,
        fontNext,
        fontValue,
        fontToggle,
        fontList,
        fontListOpen: false,
        fontListLayerId: null,
        fontListSelected: null,
        fontSizeInput,
        colorInput,
        upButton,
        downButton,
        deleteButton,
        layers: normalizeLayers(layersWidget.value),
        selectedId: null,
        baseImages: [],
        baseImageItems: [],
        sourceImageItems: [],
        baseIndex: 0,
        baseSize: savedBaseSize(node),
        view: null,
        drag: null,
        imageCache: new Map(),
        loadedImages: new Map(),
        loadingImages: new Set(),
        strokedImages: new Map(),
        fonts: [],
        fontNames: [],
        measureContext: document.createElement("canvas").getContext("2d"),
        loadToken: 0,
    };
    state.selectedId = state.layers.at(-1)?.id || null;
    node._pfLayerSave = state;

    const widget = node.addDOMWidget("$$canvas-image-preview", "custom", root, {
        getValue: () => layersWidget.value,
        setValue: (value) => {
            layersWidget.value = value;
            state.layers = normalizeLayers(value);
            renderAll();
        },
        serialize: false,
    });
    widget.serialize = false;
    widget.options.serialize = false;
    function measureContentHeight() {
        let height = 12;
        for (const child of root.children) {
            if (child.classList.contains("pf-ls-hidden-input")) continue;
            const style = getComputedStyle(child);
            if (style.display === "none") continue;
            height += child.offsetHeight;
            height += parseFloat(style.marginTop) || 0;
            height += parseFloat(style.marginBottom) || 0;
        }
        return Math.ceil(height);
    }
    widget.computeSize = () => [0, measureContentHeight()];
    node.setSize([Math.max(390, node.size?.[0] || 0), node.size?.[1] || 686]);

    function setStatus(message) {
        state.statusLabel.textContent = message;
    }

    function rememberBaseSize(width, height) {
        if (!(width > 0 && height > 0)) return;
        state.baseSize = { width, height };
        node.properties.__pfLayerSaveBaseSize = [width, height];
        renderAll();
    }

    function restoreBaseSizeFromInput() {
        if (state.baseSize) return;
        const linkId = node.inputs?.[0]?.link;
        const link = node.graph?.links?.[linkId];
        const source = link ? node.graph?.getNodeById?.(link.origin_id) : null;
        if (!source) return;
        if (source.type === "EmptyImage") {
            const width = Number(source.widgets?.find((widget) => widget.name === "width")?.value);
            const height = Number(source.widgets?.find((widget) => widget.name === "height")?.value);
            rememberBaseSize(width, height);
            return;
        }
        const imageWidget = source.widgets?.find((widget) => widget.name === "image" && widget.value);
        if (!imageWidget) return;
        loadImage(viewUrl(parseAnnotatedPath(imageWidget.value)), state.imageCache, state.loadedImages)
            .then((image) => rememberBaseSize(image.naturalWidth, image.naturalHeight))
            .catch(() => {});
    }

    function selectedLayer() {
        return state.layers.find((layer) => layer.id === state.selectedId) || null;
    }

    function syncWidget(persist = true) {
        const value = JSON.stringify({ version: 1, layers: state.layers });
        if (layersWidget.value === value) return;
        layersWidget.value = value;
        if (persist) layersWidget.callback?.(value);
    }

    let contentResizeQueued = false;
    function resizeNodeToContent() {
        if (contentResizeQueued) return;
        contentResizeQueued = true;
        requestAnimationFrame(() => {
            contentResizeQueued = false;
            const targetHeight = Math.max(120, Math.ceil((widget.y || 0) + measureContentHeight() + 20));
            if (Math.abs(node.size[1] - targetHeight) > 1) {
                node.setSize([Math.max(390, node.size[0]), targetHeight]);
            }
        });
    }

    function renderLayerList() {
        state.layerList.replaceChildren();
        const baseRow = el("div", "pf-ls-layer-row base");
        const baseThumb = el("div", "pf-ls-thumb", "▣");
        const baseInfo = el("div", "pf-ls-layer-info", "输入图像（底层）");
        const lock = el("span", "pf-ls-icon-btn", "锁");
        lock.title = "输入图像始终位于最底层";
        baseRow.append(baseThumb, baseInfo, lock);
        baseRow.addEventListener("click", () => {
            if (!state.selectedId) return;
            state.selectedId = null;
            renderAll();
        });

        for (let index = state.layers.length - 1; index >= 0; index -= 1) {
            const layer = state.layers[index];
            const row = el("div", `pf-ls-layer-row${layer.id === state.selectedId ? " selected" : ""}`);
            row.tabIndex = 0;
            row.setAttribute("role", "button");
            const thumb = el("div", "pf-ls-thumb", layer.type === "text" ? "T" : "▣");
            if (layer.type === "image" && layer.src) {
                const image = state.loadedImages.get(viewUrl(parseAnnotatedPath(layer.src)));
                if (image) {
                    const preview = el("img");
                    preview.src = image.src;
                    preview.alt = "";
                    thumb.replaceChildren(preview);
                }
            }
            const info = el("div", "pf-ls-layer-info", layer.name);
            const visibility = el("button", "pf-ls-icon-btn", layer.visible ? "◉" : "○");
            visibility.type = "button";
            visibility.title = layer.visible ? "隐藏图层" : "显示图层";
            visibility.addEventListener("click", (event) => {
                event.stopPropagation();
                layer.visible = !layer.visible;
                syncWidget();
                renderAll();
            });
            row.append(thumb, info, visibility);
            row.addEventListener("click", () => {
                state.selectedId = layer.id;
                renderAll();
            });
            row.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    state.selectedId = layer.id;
                    renderAll();
                }
            });
            state.layerList.appendChild(row);
        }
        // 输入图像始终位于最底层，列表按“顶部图层优先显示”排列，所以放在列表末尾
        state.layerList.appendChild(baseRow);
    }

    state.layerList.addEventListener("click", (event) => {
        if (event.target !== state.layerList || !state.selectedId) return;
        state.selectedId = null;
        renderAll();
    });

    function updateControls() {
        const layer = selectedLayer();
        state.emptyControls.style.display = layer ? "none" : "block";
        state.controlsBody.style.display = layer ? "flex" : "none";
        if (!layer) return;
        state.selectionLabel.textContent = layer.name;
        state.opacityRange.value = String(Math.round(layer.opacity * 100));
        state.opacityValue.textContent = `${Math.round(layer.opacity * 100)}%`;
        state.scaleRange.value = String(Math.round(layer.scale * 100));
        state.scaleValue.textContent = `${Math.round(layer.scale * 100)}%`;
        state.strokeWidthInput.value = String(Math.round(layer.stroke_width));
        state.strokeColorInput.value = layer.stroke_color;
        state.xInput.value = layer.x === null ? "" : String(Math.round(layer.x));
        state.yInput.value = layer.y === null ? "" : String(Math.round(layer.y));
        state.xInput.placeholder = "自动";
        state.yInput.placeholder = "自动";
        state.textControls.style.display = layer.type === "text" ? "flex" : "none";
        state.fontSizeCell.style.display = layer.type === "text" ? "flex" : "none";
        state.textArea.value = layer.text;
        if (state.fontListLayerId !== layer.id) {
            state.fontListLayerId = layer.id;
            if (state.fontListOpen) setFontListOpen(state, false);
        }
        if (state.fontListSelected !== layer.font_family) setFontSelection(state, layer.font_family);
        state.fontSizeInput.value = String(Math.round(layer.font_size));
        state.colorInput.value = layer.color;
        const index = state.layers.indexOf(layer);
        state.upButton.disabled = index === state.layers.length - 1;
        state.downButton.disabled = index === 0;
    }

    function renderFontOptions(state) {
        const selected = selectedLayer()?.font_family || state.fontValue.textContent || "Microsoft YaHei";
        const names = [...new Set([...state.fonts, selected])].sort((a, b) => a.localeCompare(b, "zh-CN"));
        state.fontNames = names;
        state.fontPrev.disabled = names.length < 2;
        state.fontNext.disabled = names.length < 2;
        buildFontList(state);
    }

    function setFontSelection(state, name) {
        state.fontListSelected = name;
        state.fontValue.textContent = name;
        state.fontValue.title = name;
        for (const option of state.fontList.children) {
            option.classList.toggle("selected", option.dataset.font === name);
        }
    }

    function buildFontList(state) {
        const fragment = document.createDocumentFragment();
        for (const name of state.fontNames) {
            const option = el("button", "pf-ls-font-option", name);
            option.type = "button";
            option.dataset.font = name;
            option.title = name;
            fragment.appendChild(option);
        }
        state.fontList.replaceChildren(fragment);
        state.fontListSelected = null;
        setFontSelection(state, selectedLayer()?.font_family || state.fontValue.textContent || "Microsoft YaHei");
    }

    function setFontListOpen(state, open) {
        state.fontListOpen = open;
        state.fontList.hidden = !open;
        state.fontToggle.classList.toggle("open", open);
        state.fontToggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
            const selected = [...state.fontList.children].find((option) => option.classList.contains("selected"));
            if (selected) state.fontList.scrollTop = Math.max(0, selected.offsetTop - state.fontList.clientHeight / 2 + selected.offsetHeight / 2);
        }
        resizeNodeToContent();
    }

    function applyFont(state, name) {
        const layer = selectedLayer();
        if (!layer || layer.type !== "text" || !name) return;
        if (layer.font_family !== name) {
            layer.font_family = name;
            syncWidget();
            renderCanvas(state);
        }
        setFontSelection(state, name);
    }

    async function loadFonts(state) {
        state.fonts = await getInstalledFonts();
        renderFontOptions(state);
    }

    function renderAll() {
        renderLayerList();
        updateControls();
        renderCanvas(state);
        resizeNodeToContent();
        node.setDirtyCanvas?.(true, true);
    }

    function ensureLayerImages() {
        for (const layer of state.layers) {
            if (layer.type !== "image" || !layer.src) continue;
            const url = viewUrl(parseAnnotatedPath(layer.src));
            if (state.loadedImages.has(url) || state.loadingImages.has(url)) continue;
            state.loadingImages.add(url);
            loadImage(url, state.imageCache, state.loadedImages)
                .then(() => {
                    centerAutoLayers();
                    renderAll();
                })
                .catch(() => {
                    setStatus(`素材加载失败：${layer.name}`);
                })
                .finally(() => state.loadingImages.delete(url));
        }
    }

    function centerAutoLayers() {
        const base = currentBase(state);
        const size = currentSize(state);
        if (!base && !state.baseSize) return;
        let changed = false;
        for (const layer of state.layers) {
            if (layer.x !== null && layer.y !== null) continue;
            if (layer.type === "image") {
                const url = viewUrl(parseAnnotatedPath(layer.src));
                if (!state.loadedImages.has(url)) continue;
            }
            const bounds = layerBounds(state, layer);
            if (layer.x === null) layer.x = Math.round((size.width - bounds.width) / 2);
            if (layer.y === null) layer.y = Math.round((size.height - bounds.height) / 2);
            changed = true;
        }
        if (changed) {
            syncWidget(false);
            renderAll();
        }
    }

    function addImageLayer(src, image) {
        const size = currentSize(state);
        const defaultScale = currentBase(state) || state.baseSize
            ? clamp(Math.min(1, size.width * 0.5 / image.naturalWidth, size.height * 0.5 / image.naturalHeight), 0.01, 1)
            : 1;
        const count = state.layers.filter((layer) => layer.type === "image").length + 1;
        const layer = {
            id: makeId(),
            type: "image",
            name: `图片图层 ${count}`,
            src,
            text: "",
            color: "#ffffff",
            font_size: 48,
            font_family: "Microsoft YaHei",
            opacity: 1,
            scale: Number(defaultScale.toFixed(3)),
            stroke_width: 0,
            stroke_color: "#000000",
            x: null,
            y: null,
            visible: true,
        };
        state.layers.push(layer);
        state.selectedId = layer.id;
        syncWidget();
        centerAutoLayers();
        renderAll();
    }

    function addTextLayer() {
        const base = currentBase(state);
        const size = currentSize(state);
        const count = state.layers.filter((layer) => layer.type === "text").length + 1;
        const layer = {
            id: makeId(),
            type: "text",
            name: `文字图层 ${count}`,
            src: "",
            text: "输入文字",
            color: "#ffffff",
            font_size: base || state.baseSize ? clamp(Math.round(size.width / 12), 16, 128) : 48,
            font_family: "Microsoft YaHei",
            opacity: 1,
            scale: 1,
            stroke_width: 0,
            stroke_color: "#000000",
            x: null,
            y: null,
            visible: true,
        };
        state.layers.push(layer);
        state.selectedId = layer.id;
        syncWidget();
        centerAutoLayers();
        renderAll();
        state.textArea.focus();
        state.textArea.select();
    }

    async function uploadFiles(files) {
        const images = Array.from(files || []).filter((file) => file.type.startsWith("image/"));
        if (!images.length) return;
        setStatus(`正在上传 ${images.length} 个素材…`);
        try {
            for (const file of images) {
                const form = new FormData();
                form.append("image", file);
                form.append("subfolder", "prompt_formula_layers");
                form.append("type", "input");
                const response = await api.fetchApi("/upload/image", { method: "POST", body: form });
                if (response.status !== 200) throw new Error(`${response.status} ${response.statusText}`);
                const item = await response.json();
                const image = await loadImage(
                    viewUrl({ filename: item.name, subfolder: item.subfolder, type: item.type }),
                    state.imageCache,
                    state.loadedImages,
                );
                addImageLayer(annotatedPath(item), image);
            }
            setStatus(`已添加 ${images.length} 个图片图层。`);
        } catch (error) {
            console.error(error);
            setStatus(`上传失败：${error.message || error}`);
        } finally {
            fileInput.value = "";
        }
    }

    async function loadBaseImages(items) {
        if (!Array.isArray(items) || !items.length) return;
        state.baseImageItems = items;
        const token = ++state.loadToken;
        const loaded = await Promise.all(items.map((item) => (
            loadImage(viewUrl(item), state.imageCache, state.loadedImages).catch(() => null)
        )));
        if (token !== state.loadToken) return;
        state.baseImages = loaded.filter(Boolean);
        state.baseIndex = 0;
        const base = currentBase(state);
        if (base) {
            rememberBaseSize(base.naturalWidth, base.naturalHeight);
        }
        centerAutoLayers();
        renderAll();
    }

    function changeBaseIndex(offset) {
        if (state.baseImages.length < 2) return;
        state.baseIndex = (state.baseIndex + offset + state.baseImages.length) % state.baseImages.length;
        renderCanvas(state);
    }

    async function mergeOutput() {
        if (state.merging) return;
        const source = state.sourceImageItems[state.baseIndex] || state.baseImageItems[state.baseIndex];
        if (!source) {
            setStatus("请先运行一次工作流，获取最近保存的图像。");
            return;
        }
        state.merging = true;
        mergeButton.disabled = true;
        setStatus("正在直接拼合保存…");
        try {
            const filenameWidget = node.widgets?.find((widget) => widget.name === "filename_prefix");
            const response = await api.fetchApi("/prompt_formula/merge", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    base_image: source,
                    layers: layersWidget.value,
                    filename_prefix: filenameWidget?.value || "ComfyUI",
                }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || `${response.status} ${response.statusText}`);
            setStatus(`已保存拼合图：${data.image.filename}`);
        } catch (error) {
            console.error(error);
            setStatus(`合并输出失败：${error.message || error}`);
        } finally {
            state.merging = false;
            mergeButton.disabled = false;
        }
    }

    addImageButton.addEventListener("click", () => fileInput.click());
    addTextButton.addEventListener("click", addTextLayer);
    mergeButton.addEventListener("click", mergeOutput);
    fileInput.addEventListener("change", () => uploadFiles(fileInput.files));
    prevButton.addEventListener("click", () => changeBaseIndex(-1));
    nextButton.addEventListener("click", () => changeBaseIndex(1));
    previewWrap.addEventListener("dragover", (event) => {
        event.preventDefault();
        event.stopPropagation();
    });
    previewWrap.addEventListener("drop", (event) => {
        event.preventDefault();
        event.stopPropagation();
        uploadFiles(event.dataTransfer?.files);
    });

    state.opacityRange.addEventListener("input", () => {
        const layer = selectedLayer();
        if (!layer) return;
        layer.opacity = Number(state.opacityRange.value) / 100;
        state.opacityValue.textContent = `${state.opacityRange.value}%`;
        syncWidget();
        renderCanvas(state);
    });
    state.scaleRange.addEventListener("input", () => {
        const layer = selectedLayer();
        if (!layer) return;
        layer.scale = Number(state.scaleRange.value) / 100;
        state.scaleValue.textContent = `${state.scaleRange.value}%`;
        syncWidget();
        renderCanvas(state);
    });
    state.strokeWidthInput.addEventListener("change", () => {
        const layer = selectedLayer();
        if (!layer) return;
        const value = Number(state.strokeWidthInput.value);
        if (Number.isFinite(value) && value >= 0) layer.stroke_width = Math.min(256, value);
        syncWidget();
        renderCanvas(state);
    });
    state.strokeColorInput.addEventListener("input", () => {
        const layer = selectedLayer();
        if (!layer) return;
        layer.stroke_color = state.strokeColorInput.value;
        syncWidget();
        renderCanvas(state);
    });
    for (const [input, key] of [[state.xInput, "x"], [state.yInput, "y"]]) {
        input.addEventListener("change", () => {
            const layer = selectedLayer();
            if (!layer) return;
            const value = Number(input.value);
            if (input.value !== "" && Number.isFinite(value)) layer[key] = value;
            syncWidget();
            renderCanvas(state);
        });
    }
    state.textArea.addEventListener("input", () => {
        const layer = selectedLayer();
        if (!layer || layer.type !== "text") return;
        layer.text = state.textArea.value;
        syncWidget();
        renderCanvas(state);
    });
    state.fontSizeInput.addEventListener("change", () => {
        const layer = selectedLayer();
        if (!layer || layer.type !== "text") return;
        const value = Number(state.fontSizeInput.value);
        if (Number.isFinite(value) && value > 0) layer.font_size = value;
        syncWidget();
        renderCanvas(state);
    });
    const cycleFont = (step) => {
        const layer = selectedLayer();
        if (!layer || layer.type !== "text" || state.fontNames.length === 0) return;
        const current = state.fontNames.indexOf(layer.font_family);
        const nextIndex = current === -1
            ? (step > 0 ? 0 : state.fontNames.length - 1)
            : (current + step + state.fontNames.length) % state.fontNames.length;
        const next = state.fontNames[nextIndex];
        if (!next) return;
        applyFont(state, next);
    };
    state.fontPrev.addEventListener("click", () => cycleFont(-1));
    state.fontNext.addEventListener("click", () => cycleFont(1));
    state.fontToggle.addEventListener("click", () => setFontListOpen(state, !state.fontListOpen));
    state.fontList.addEventListener("click", (event) => {
        const option = event.target.closest?.(".pf-ls-font-option");
        if (!option) return;
        applyFont(state, option.dataset.font);
        setFontListOpen(state, false);
    });
    root.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && state.fontListOpen) setFontListOpen(state, false);
    });
    state.colorInput.addEventListener("input", () => {
        const layer = selectedLayer();
        if (!layer || layer.type !== "text") return;
        layer.color = state.colorInput.value;
        syncWidget();
        renderCanvas(state);
    });
    state.upButton.addEventListener("click", () => {
        const layer = selectedLayer();
        if (!layer) return;
        const index = state.layers.indexOf(layer);
        if (index >= state.layers.length - 1) return;
        [state.layers[index], state.layers[index + 1]] = [state.layers[index + 1], state.layers[index]];
        syncWidget();
        renderAll();
    });
    state.downButton.addEventListener("click", () => {
        const layer = selectedLayer();
        if (!layer) return;
        const index = state.layers.indexOf(layer);
        if (index <= 0) return;
        [state.layers[index], state.layers[index - 1]] = [state.layers[index - 1], state.layers[index]];
        syncWidget();
        renderAll();
    });
    state.deleteButton.addEventListener("click", () => {
        const layer = selectedLayer();
        if (!layer) return;
        state.layers = state.layers.filter((item) => item.id !== layer.id);
        state.selectedId = state.layers.at(-1)?.id || null;
        syncWidget();
        renderAll();
    });

    function pointerPosition(event) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: ((event.clientX - rect.left) / state.domScaleX - state.view.x) / state.view.scale,
            y: ((event.clientY - rect.top) / state.domScaleY - state.view.y) / state.view.scale,
        };
    }

    function hitLayer(point) {
        for (let index = state.layers.length - 1; index >= 0; index -= 1) {
            const layer = state.layers[index];
            if (!layer.visible) continue;
            const bounds = layerBounds(state, layer);
            const radius = layer.stroke_width;
            const x = (layer.x ?? (state.view.width - bounds.width) / 2) - radius;
            const y = (layer.y ?? (state.view.height - bounds.height) / 2) - radius;
            if (point.x >= x && point.x <= x + bounds.width + radius * 2 && point.y >= y && point.y <= y + bounds.height + radius * 2) {
                return layer;
            }
        }
        return null;
    }

    canvas.addEventListener("pointerdown", (event) => {
        if (!state.view || event.button !== 0) return;
        const layer = hitLayer(pointerPosition(event));
        if (!layer) {
            if (state.selectedId) {
                state.selectedId = null;
                renderAll();
            }
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        state.selectedId = layer.id;
        const bounds = layerBounds(state, layer);
        layer.x ??= Math.round((state.view.width - bounds.width) / 2);
        layer.y ??= Math.round((state.view.height - bounds.height) / 2);
        state.drag = {
            id: layer.id,
            startX: event.clientX,
            startY: event.clientY,
            initialX: layer.x,
            initialY: layer.y,
        };
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "grabbing";
        renderAll();
    });
    canvas.addEventListener("pointermove", (event) => {
        if (!state.view) return;
        event.stopPropagation();
        if (!state.drag) {
            canvas.style.cursor = hitLayer(pointerPosition(event)) ? "grab" : "default";
            return;
        }
        const layer = state.layers.find((item) => item.id === state.drag.id);
        if (!layer) return;
        layer.x = Math.round(state.drag.initialX + (event.clientX - state.drag.startX) / state.domScaleX / state.view.scale);
        layer.y = Math.round(state.drag.initialY + (event.clientY - state.drag.startY) / state.domScaleY / state.view.scale);
        updateControls();
        renderCanvas(state);
    });
    function finishDrag(event) {
        if (!state.drag) return;
        event.stopPropagation();
        state.drag = null;
        canvas.style.cursor = "default";
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
        syncWidget();
        renderAll();
    }
    canvas.addEventListener("pointerup", finishDrag);
    canvas.addEventListener("pointercancel", finishDrag);

    const handleOutsidePointerDown = (event) => {
        if (!state.selectedId || root.contains(event.target)) return;
        state.selectedId = null;
        renderAll();
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown, true);

    const originalConfigure = node.onGraphConfigured;
    node.onGraphConfigured = function () {
        const result = originalConfigure?.apply(this, arguments);
        state.baseSize = savedBaseSize(node);
        restoreBaseSizeFromInput();
        state.layers = normalizeLayers(layersWidget.value);
        if (!state.layers.some((layer) => layer.id === state.selectedId)) {
            state.selectedId = state.layers.at(-1)?.id || null;
        }
        renderAll();
        ensureLayerImages();
        return result;
    };

    const originalExecuted = node.onExecuted;
    node.onExecuted = function (output) {
        const result = originalExecuted?.apply(this, arguments);
        if (output?.base_images) loadBaseImages(output.base_images);
        if (output?.images?.[0]?.filename) setStatus(`已保存：${output.images[0].filename}`);
        return result;
    };

    const originalRemoved = node.onRemoved;
    node.onRemoved = function () {
        const result = originalRemoved?.apply(this, arguments);
        document.removeEventListener("pointerdown", handleOutsidePointerDown, true);
        state.resizeObserver?.disconnect();
        state.contentResizeObserver?.disconnect();
        state.imageCache.clear();
        state.loadedImages.clear();
        state.strokedImages.clear();
        return result;
    };

    state.loadBaseImages = loadBaseImages;
    state.setStatus = setStatus;
    state.setSourceImages = (items) => {
        state.sourceImageItems = Array.isArray(items) ? items : [];
    };
    state.resizeObserver = new ResizeObserver(() => {
        renderCanvas(state);
        resizeNodeToContent();
    });
    state.resizeObserver.observe(canvas);
    state.contentResizeObserver = new ResizeObserver(resizeNodeToContent);
    state.contentResizeObserver.observe(root);
    requestAnimationFrame(() => {
        renderAll();
        ensureLayerImages();
        loadFonts(state);
    });
}

app.registerExtension({
    name: "ComfyUI-prompt-formula.LayerSave",
    init() {
        injectStyles();
        api.addEventListener("executed", ({ detail }) => {
            const nodeId = String(detail?.display_node || detail?.node || "");
            if (!nodeId) return;
            const node = app.graph?.getNodeById?.(nodeId) || app.rootGraph?.getNodeById?.(nodeId);
            if (!node?._pfLayerSave) return;
            if (detail.output?.source_images) node._pfLayerSave.setSourceImages(detail.output.source_images);
            if (detail.output?.base_images) node._pfLayerSave.loadBaseImages(detail.output.base_images);
            if (detail.output?.images?.[0]?.filename) {
                node._pfLayerSave.setStatus(`已保存：${detail.output.images[0].filename}`);
            }
        });
    },
    nodeCreated(node) {
        if (node.comfyClass !== NODE_CLASS && node.type !== NODE_CLASS) return;
        if (node._pfLayerSave) return;
        createEditor(node);
    },
    onNodeOutputsUpdated(outputs) {
        for (const [nodeId, output] of Object.entries(outputs || {})) {
            const node = app.graph?.getNodeById?.(nodeId) || app.rootGraph?.getNodeById?.(nodeId);
            if (node?._pfLayerSave?.loadBaseImages && output?.base_images) {
                node._pfLayerSave.loadBaseImages(output.base_images);
            }
            if (node?._pfLayerSave?.setSourceImages && output?.source_images) {
                node._pfLayerSave.setSourceImages(output.source_images);
            }
            if (node?._pfLayerSave?.setStatus && output?.images?.[0]?.filename) {
                node._pfLayerSave.setStatus(`已保存：${output.images[0].filename}`);
            }
        }
    },
});
