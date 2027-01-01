import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const 目标节点 = "多行文本逐行输出";
const 文本组件名 = "多行文本";

function 注入样式() {
    if (document.getElementById("pf-line-editor-style")) return;
    const 样式 = document.createElement("style");
    样式.id = "pf-line-editor-style";
    样式.textContent = `
        .pf-line-gutter {
            position: absolute;
            top: 0;
            left: 0;
            bottom: 0;
            overflow: hidden;
            box-sizing: border-box;
            background: rgba(255, 255, 255, 0.05);
            border-right: 1px solid var(--border-color, rgba(255, 255, 255, 0.12));
            color: var(--descrip-text, #888);
            pointer-events: none;
            user-select: none;
            -webkit-user-select: none;
            z-index: 1;
        }
        .pf-line-gutter-inner {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            box-sizing: border-box;
            white-space: pre;
            text-align: right;
            will-change: transform;
        }
        .pf-line-num.pf-previous {
            color: #5fd35f;
            font-weight: 700;
            text-shadow: 0 0 4px rgba(76, 175, 80, 0.45);
        }
        .pf-line-num.pf-current {
            color: #4a9eff;
            font-weight: 700;
            text-shadow: 0 0 4px rgba(74, 158, 255, 0.55);
        }
        .pf-line-mirror {
            position: absolute;
            left: -99999px;
            top: 0;
            visibility: hidden;
            pointer-events: none;
            box-sizing: content-box;
        }
        .pf-line-mirror > div {
            box-sizing: border-box;
        }
        .pf-line-count {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: space-between;
            height: 22px;
            padding: 0 8px;
            box-sizing: border-box;
            overflow: hidden;
            font-size: 11px;
            line-height: 22px;
            color: var(--descrip-text, #aaa);
            background: rgba(255, 255, 255, 0.04);
            border-radius: 4px;
        }
        .pf-line-progress {
            position: absolute;
            left: 0;
            right: 0;
            bottom: 0;
            height: 3px;
            background: rgba(255, 255, 255, 0.08);
            opacity: 0;
            transition: opacity 0.15s;
            pointer-events: none;
        }
        .pf-line-progress.pf-active {
            opacity: 1;
        }
        .pf-line-progress-bar {
            height: 100%;
            width: 0%;
            background: #4a9eff;
            transition: width 0.08s linear;
        }
        textarea.comfy-multiline-input[placeholder="每行输入一条内容，空行自动忽略"],
        [data-node-type="多行文本逐行输出"] textarea {
            content-visibility: hidden;
            line-height: 1.5 !important;
        }
        textarea.comfy-multiline-input.pf-line-show-text,
        [data-node-type="多行文本逐行输出"] textarea.pf-line-show-text {
            content-visibility: visible !important;
        }
        textarea.pf-line-stable-gutter {
            scrollbar-gutter: stable;
        }
        .pf-line-preview {
            position: absolute;
            inset: 0;
            overflow-x: hidden;
            overflow-y: auto;
            pointer-events: auto;
            display: none;
            z-index: 0;
        }
        .pf-line-preview-spacer {
            width: 1px;
            pointer-events: none;
        }
        .pf-line-preview-inner {
            position: absolute;
            box-sizing: border-box;
            white-space: pre-wrap;
            overflow-wrap: break-word;
            margin: 0;
            pointer-events: none;
            user-select: none;
            -webkit-user-select: none;
        }
    `;
    document.head.appendChild(样式);
}

function 统计有效行(文本) {
    const 原始行 = String(文本 ?? "").split("\n");
    let 序号 = 0;
    const 行号列表 = 原始行.map((行) => {
        if (行.trim() === "") return null;
        序号 += 1;
        return 序号;
    });
    return { 原始行, 行号列表, 总行数: 序号 };
}

function 查找文本框(node, 文本组件) {
    // 画布模式：DOM 组件直接挂载的 textarea
    const 候选 = 文本组件.element || 文本组件.inputEl;
    if (候选 && 候选.isConnected) return 候选;

    // Vue 节点模式：节点 DOM 内由前端渲染的 textarea
    const 节点元素 = document.querySelector(`[data-node-id="${CSS.escape(String(node.id))}"]`);
    if (节点元素) {
        const 文本框列表 = 节点元素.querySelectorAll("textarea");
        if (文本框列表.length > 0) return 文本框列表[0];
    }
    return null;
}

function 创建行号界面(textarea, 界面状态) {
    if (textarea._pf行号界面) return textarea._pf行号界面;

    const 容器 = textarea.parentElement;
    if (!容器) return null;

    if (getComputedStyle(容器).position === "static") {
        容器.style.position = "relative";
    }

    const 行号栏 = document.createElement("div");
    行号栏.className = "pf-line-gutter";

    const 行号层 = document.createElement("div");
    行号层.className = "pf-line-gutter-inner";
    行号层.style.paddingRight = "4px";
    行号栏.appendChild(行号层);

    const 镜像 = document.createElement("div");
    镜像.className = "pf-line-mirror";

    const 预览 = document.createElement("div");
    预览.className = "pf-line-preview";
    const 预览占位 = document.createElement("div");
    预览占位.className = "pf-line-preview-spacer";
    const 预览内容 = document.createElement("div");
    预览内容.className = "pf-line-preview-inner";
    预览.appendChild(预览占位);
    预览.appendChild(预览内容);

    容器.appendChild(行号栏);
    容器.appendChild(镜像);
    容器.appendChild(预览);

    const 测量画布 = document.createElement("canvas");
    const 测量上下文 = 测量画布.getContext("2d");

    let 上次文本 = null;
    let 上次内容宽 = -1;
    let 上次右内边距 = 2;
    let 缓存行高 = 0;
    let 缓存行高字体 = "";
    let 当前行号行 = [];
    let 当前行高 = 18;
    let 当前上边距 = 2;
    let 当前下边距 = 2;
    let 当前可视高 = 0;
    let 可见起点 = -1;
    let 可见终点 = -1;
    let 当前任务 = 0;
    let 隐藏行号 = false;
    let 已排队 = false;
    let 定时器 = null;
    let 待显示进度 = false;
    let 宽定时器 = null;
    let 可见定时器 = null;
    let 隐藏待刷新 = false;
    let 隐藏待刷新显示进度 = false;
    let 隐藏尺寸变化 = false;
    let 恢复可见到 = 0;
    let 缩放隐藏中 = false;
    let 待隐藏绘制 = false;
    let 忽略宽度观察直到 = 0;
    let 当前原始行 = [];
    let 当前行首偏移 = [0];
    let 当前预览样式 = null;
    let 当前内容宽 = 0;
    let 预览模式 = false;
    let 预览滚动 = 0;
    let 已聚焦 = false;
    let 待定位行 = 0;
    let 待上次行号 = 0;
    let 上次输出行号 = 0;
    let 当前输出行号 = 0;

    const 让出 = () =>
        new Promise((resolve) => {
            if (!document.hidden) {
                setTimeout(resolve, 0);
                return;
            }
            // 页面不可见时暂停分片处理，切回/解锁后继续
            const 恢复 = () => {
                if (!document.hidden) {
                    document.removeEventListener("visibilitychange", 恢复);
                    setTimeout(resolve, 50);
                }
            };
            document.addEventListener("visibilitychange", 恢复);
        });

    const 应用预览样式 = (行高) => {
        if (!当前预览样式) return;
        for (const 属性 of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "textTransform", "wordSpacing", "tabSize", "color", "whiteSpace", "overflowWrap", "wordBreak"]) {
            预览内容.style[属性] = 当前预览样式[属性];
        }
        预览内容.style.lineHeight = 行高 + "px";
        预览内容.style.left = 当前预览样式.paddingLeft;
        预览内容.style.width = 当前内容宽 + "px";
    };

    const 取当前滚动 = () => (预览模式 ? 预览.scrollTop : textarea.scrollTop);

    const 更新预览 = () => {
        if (!预览模式) return;
        const 总高 = 当前上边距 + 当前下边距 + 当前行号行.length * 当前行高;
        预览占位.style.height = Math.max(0, 总高) + "px";
        if (当前原始行.length === 0) {
            预览内容.textContent = "";
            return;
        }
        const 滚动 = 取当前滚动();
        const 可视首行 = Math.max(0, Math.floor((滚动 - 当前上边距) / 当前行高));
        let 低 = 0;
        let 高 = 当前原始行.length;
        while (低 + 1 < 高) {
            const 中 = (低 + 高) >> 1;
            if (当前行首偏移[中] <= 可视首行) 低 = 中;
            else 高 = 中;
        }
        const 起始行 = Math.max(0, 低 - 1);
        const 可见行数 = Math.max(1, Math.ceil((当前可视高 || textarea.clientHeight) / 当前行高));
        const 结束行 = Math.min(当前原始行.length, 低 + 可见行数 + 2);
        预览内容.textContent = 当前原始行.slice(起始行, 结束行).join("\n");
        预览内容.style.top = 当前上边距 + 当前行首偏移[起始行] * 当前行高 + "px";
    };

    const 应用文本显示状态 = () => {
        if (缩放隐藏中) {
            预览模式 = false;
            textarea.classList.remove("pf-line-show-text");
            预览.style.display = "none";
            return;
        }
        const 大文本 = textarea.value.length > 60000;
        if (!大文本 || 已聚焦) {
            if (预览模式) 预览滚动 = 预览.scrollTop;
            预览模式 = false;
            textarea.classList.add("pf-line-show-text");
            预览.style.display = "none";
            if (大文本 && 已聚焦) textarea.scrollTop = 预览滚动;
        } else {
            if (!预览模式) 预览滚动 = textarea.scrollTop;
            预览模式 = true;
            textarea.classList.remove("pf-line-show-text");
            if (隐藏行号) {
                预览.style.display = "none";
                return;
            }
            预览.style.display = "block";
            更新预览();
            预览.scrollTop = 预览滚动;
            更新可见行号(true);
        }
    };

    const 更新可见行号 = (强制) => {
        if (隐藏行号) return;
        const 总行 = 当前行号行.length;
        const 滚动 = 取当前滚动();
        if (总行 === 0) {
            if (强制 || 可见起点 !== 0 || 可见终点 !== 0) {
                行号层.replaceChildren();
                可见起点 = 0;
                可见终点 = 0;
            }
            return;
        }

        const 首行 = Math.min(总行 - 1, Math.max(0, Math.floor((滚动 - 当前上边距) / 当前行高)));
        const 可见行数 = Math.max(1, Math.ceil((当前可视高 || textarea.clientHeight) / 当前行高));
        const 起点 = Math.max(0, 首行 - 2);
        const 终点 = Math.min(总行, 首行 + 可见行数 + 3);

        if (强制 || 起点 !== 可见起点 || 终点 !== 可见终点) {
            const 片段 = document.createDocumentFragment();
            for (let i = 起点; i < 终点; i++) {
                const 标签 = 当前行号行[i];
                const 行元素 = document.createElement("div");
                行元素.className = "pf-line-num";
                行元素.style.height = 当前行高 + "px";
                行元素.style.lineHeight = 当前行高 + "px";
                if (标签) {
                    行元素.textContent = 标签;
                    const 行号 = Number(标签);
                    if (行号 === 当前输出行号) 行元素.classList.add("pf-current");
                    else if (行号 === 上次输出行号) 行元素.classList.add("pf-previous");
                }
                片段.appendChild(行元素);
            }
            行号层.replaceChildren(片段);
            行号层.style.paddingTop = 当前上边距 + 起点 * 当前行高 + "px";
            可见起点 = 起点;
            可见终点 = 终点;
        }
        行号层.style.transform = `translateY(${-滚动}px)`;
        更新预览();
    };

    const 清除输出行 = () => {
        const 原本有高亮 = 上次输出行号 > 0 || 当前输出行号 > 0;
        上次输出行号 = 0;
        当前输出行号 = 0;
        待定位行 = 0;
        待上次行号 = 0;
        if (原本有高亮) {
            可见起点 = -1;
            可见终点 = -1;
            if (!隐藏行号) 更新可见行号(true);
        }
    };

    const 查找行号行 = (行号) => {
        const 标签 = String(行号);
        for (let i = 0; i < 当前行号行.length; i++) {
            if (当前行号行[i] === 标签) return i;
        }
        return -1;
    };

    const 定位到行 = (当前行号, 上次行号 = 0) => {
        if (!当前行号 || 当前行号 < 1) return;
        当前输出行号 = 当前行号;
        上次输出行号 = 上次行号 || 0;
        可见起点 = -1;
        可见终点 = -1;
        // 行号按非空行编号，当前行首偏移按原始行（含空行）索引，不能直接用 行号 - 1 取偏移
        const 偏移 = 隐藏行号 ? -1 : 查找行号行(当前行号);
        if (偏移 < 0) {
            待定位行 = 当前行号;
            待上次行号 = 上次输出行号;
            if (!隐藏行号) 更新可见行号(true);
            return;
        }
        待定位行 = 0;
        待上次行号 = 0;
        let 目标;
        const 上行偏移 = 上次输出行号 >= 1 && 上次输出行号 === 当前行号 - 1 ? 查找行号行(上次输出行号) : -1;
        if (上行偏移 >= 0) {
            目标 = 上行偏移 * 当前行高;
            const 可见行数 = Math.max(1, Math.ceil((当前可视高 || textarea.clientHeight) / 当前行高));
            // 上一行过长时置顶会把当前行挤出可视区，改为让当前行显示在第二行
            if (偏移 - 上行偏移 >= 可见行数 - 1) 目标 = Math.max(0, 偏移 * 当前行高 - 当前行高);
        } else {
            目标 = Math.max(0, 偏移 * 当前行高 - 当前行高);
        }
        if (预览模式) {
            预览滚动 = 目标;
            预览.scrollTop = 目标;
            更新可见行号(true);
            更新预览();
        } else {
            textarea.scrollTop = 目标;
            更新可见行号(true);
        }
    };

    const 同步字体样式 = (样式) => {
        for (const 属性 of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "textTransform", "wordSpacing", "tabSize"]) {
            行号层.style[属性] = 样式[属性];
            镜像.style[属性] = 样式[属性];
        }
        镜像.style.whiteSpace = 样式.whiteSpace;
        镜像.style.overflowWrap = 样式.overflowWrap;
        镜像.style.wordBreak = 样式.wordBreak;
    };

    const 记录预览样式 = (样式) => {
        当前预览样式 = {
            fontFamily: 样式.fontFamily,
            fontSize: 样式.fontSize,
            fontWeight: 样式.fontWeight,
            fontStyle: 样式.fontStyle,
            letterSpacing: 样式.letterSpacing,
            textTransform: 样式.textTransform,
            wordSpacing: 样式.wordSpacing,
            tabSize: 样式.tabSize,
            whiteSpace: 样式.whiteSpace,
            overflowWrap: 样式.overflowWrap,
            wordBreak: 样式.wordBreak,
            color: 样式.color,
            paddingLeft: 样式.paddingLeft,
            paddingRight: 样式.paddingRight,
        };
    };

    const 取行高 = (样式, 字体标识) => {
        let 行高 = 缓存行高 > 0 && 缓存行高字体 === 字体标识 ? 缓存行高 : parseFloat(样式.lineHeight);
        if (!行高 || !Number.isFinite(行高)) 行高 = Math.ceil((parseFloat(样式.fontSize) || 12) * 1.5);
        缓存行高 = 行高;
        缓存行高字体 = 字体标识;
        镜像.style.lineHeight = 行高 + "px";
        return 行高;
    };

    const 应用栏宽 = (总行数) => {
        const 位数 = String(Math.max(总行数, 1)).length;
        const 栏宽 = Math.max(26, 位数 * 8 + 14);
        if (行号栏.style.width !== 栏宽 + "px") 行号栏.style.width = 栏宽 + "px";
        const 左内边距 = 栏宽 + 6;
        if (textarea.style.paddingLeft !== 左内边距 + "px") textarea.style.paddingLeft = 左内边距 + "px";
        return 左内边距;
    };

    const 准备测量字体 = (样式) => {
        测量上下文.font = `${样式.fontStyle} ${样式.fontWeight} ${样式.fontSize} ${样式.fontFamily}`;
        const 窄字宽 = 测量上下文.measureText("0").width;
        const 宽字宽 = 测量上下文.measureText("中").width;
        const 等宽字体 =
            窄字宽 > 0 &&
            Math.abs(测量上下文.measureText("i").width - 窄字宽) < 0.5 &&
            Math.abs(测量上下文.measureText("W").width - 窄字宽) < 0.5;
        return { 窄字宽, 宽字宽, 等宽字体 };
    };

    const 行可单行 = (行, 字宽信息, 内容宽) => {
        if (行 === "") return true;
        if (行.includes("\t")) return false;
        if (字宽信息.等宽字体) {
            let 宽字个数 = 0;
            for (let c = 0; c < 行.length; c++) {
                if (行.charCodeAt(c) > 0xff) 宽字个数 += 1;
            }
            const 估算宽 = (行.length - 宽字个数) * 字宽信息.窄字宽 + 宽字个数 * 字宽信息.宽字宽;
            return 估算宽 <= 内容宽 - 2;
        }
        return 测量上下文.measureText(行).width <= 内容宽 - 2;
    };

    const 提交结果 = (行号行, 原始行, 每行占行, 总行数, 行高, 上边距) => {
        当前行号行 = 行号行;
        当前原始行 = 原始行;
        const 行首偏移 = new Array(原始行.length + 1);
        let 累计 = 0;
        for (let i = 0; i < 原始行.length; i++) {
            行首偏移[i] = 累计;
            累计 += 每行占行[i];
        }
        行首偏移[原始行.length] = 累计;
        当前行首偏移 = 行首偏移;
        当前行高 = 行高;
        当前上边距 = 上边距;
        if (当前可视高 <= 0) 当前可视高 = textarea.clientHeight;
        行号层.style.lineHeight = 行高 + "px";
        应用预览样式(行高);
        隐藏行号 = false;
        可见起点 = -1;
        可见终点 = -1;
        更新可见行号(true);
        应用文本显示状态();
        if (待定位行 > 0) {
            const 行 = 待定位行;
            const 上行 = 待上次行号;
            待定位行 = 0;
            待上次行号 = 0;
            定位到行(行, 上行);
        }
        界面状态.结束处理(总行数);
    };

    const 异步刷新 = async (任务号, 文本, 显示进度) => {
        const 检查任务 = () => {
            if (任务号 === 当前任务 && textarea.isConnected) return true;
            if (任务号 === 当前任务) 界面状态.结束处理(0);
            return false;
        };
        if (显示进度) {
            隐藏行号 = true;
            行号层.textContent = "";
            可见起点 = -1;
            可见终点 = -1;
            预览.style.display = "none";
            界面状态.开始处理();
        }
        await 让出();
        if (!检查任务()) return;

        const 原始行 = 文本.split("\n");
        const 行数 = 原始行.length;
        const 行号列表 = new Array(行数);
        let 总行数 = 0;
        const 批次 = 2000;

        for (let i = 0; i < 行数; i++) {
            if (i > 0 && i % 批次 === 0) {
                if (!检查任务()) return;
                if (显示进度) 界面状态.更新进度(0.25 * (i / 行数));
                await 让出();
                if (!检查任务()) return;
            }
            const 行 = 原始行[i];
            if (行.trim() === "") {
                行号列表[i] = null;
            } else {
                总行数 += 1;
                行号列表[i] = 总行数;
            }
        }
        if (!检查任务()) return;
        if (显示进度) 界面状态.更新进度(0.25);

        const 样式 = getComputedStyle(textarea);
        const 字体标识 = `${样式.fontStyle} ${样式.fontWeight} ${样式.fontSize} ${样式.fontFamily} ${样式.letterSpacing} ${样式.lineHeight}`;
        const 右内边距 = parseFloat(样式.paddingRight) || 0;
        const 上边距 = parseFloat(样式.paddingTop) || 0;
        当前下边距 = parseFloat(样式.paddingBottom) || 0;
        const 左内边距 = 应用栏宽(总行数);
        const 内容宽 = Math.max(20, textarea.clientWidth - 左内边距 - 右内边距);
        当前内容宽 = 内容宽;
        上次文本 = 文本;
        上次内容宽 = 内容宽;
        上次右内边距 = 右内边距;

        const 行高 = 取行高(样式, 字体标识);
        同步字体样式(样式);
        记录预览样式(样式);
        镜像.style.width = 内容宽 + "px";
        const 字宽信息 = 准备测量字体(样式);

        const 每行占行 = new Array(行数).fill(1);
        const 待测长行 = [];
        for (let i = 0; i < 行数; i++) {
            if (i > 0 && i % 批次 === 0) {
                if (!检查任务()) return;
                if (显示进度) 界面状态.更新进度(0.25 + 0.25 * (i / 行数));
                await 让出();
                if (!检查任务()) return;
            }
            if (!行可单行(原始行[i], 字宽信息, 内容宽)) 待测长行.push(i);
        }
        if (!检查任务()) return;
        if (显示进度) 界面状态.更新进度(0.5);

        const 长行批次 = 150;
        for (let k = 0; k < 待测长行.length; k += 长行批次) {
            if (!检查任务()) return;
            镜像.replaceChildren();
            const 本批 = 待测长行.slice(k, k + 长行批次);
            for (const i of 本批) {
                const 行块 = document.createElement("div");
                行块.textContent = 原始行[i];
                行块.style.minHeight = 行高 + "px";
                镜像.appendChild(行块);
            }
            void 镜像.offsetHeight;
            for (let j = 0; j < 本批.length; j++) {
                每行占行[本批[j]] = Math.max(1, Math.round(镜像.children[j].offsetHeight / 行高));
            }
            if (!检查任务()) return;
            if (显示进度) 界面状态.更新进度(0.5 + 0.35 * Math.min(1, (k + 本批.length) / 待测长行.length));
            await 让出();
            if (!检查任务()) return;
        }
        镜像.replaceChildren();
        if (!检查任务()) return;

        const 行号行 = [];
        for (let i = 0; i < 行数; i++) {
            if (i > 0 && i % 批次 === 0) {
                if (!检查任务()) return;
                if (显示进度) 界面状态.更新进度(0.85 + 0.15 * (i / 行数));
                await 让出();
                if (!检查任务()) return;
            }
            const 号 = 行号列表[i];
            行号行.push(号 === null ? "" : String(号));
            for (let j = 1; j < 每行占行[i]; j++) 行号行.push("");
        }

        if (!检查任务()) return;
        if (显示进度) 界面状态.更新进度(1);
        提交结果(行号行, 原始行, 每行占行, 总行数, 行高, 上边距);
    };

    const 刷新 = (强制, 显示进度) => {
        if (缩放隐藏中) return;
        const 文本 = textarea.value;
        const 大文本 = 文本.length > 60000;
        if (textarea.classList.contains("pf-line-stable-gutter") !== 大文本) {
            textarea.classList.toggle("pf-line-stable-gutter", 大文本);
        }

        // 文本未变且宽度未变时直接跳过，避免缩放/重复触发时重算
        if (!强制 && 文本 === 上次文本) {
            const 左内边距 = parseFloat(textarea.style.paddingLeft) || 0;
            const 内容宽 = Math.max(20, textarea.clientWidth - 左内边距 - 上次右内边距);
            if (内容宽 === 上次内容宽) {
                更新可见行号(false);
                return;
            }
        }

        const 样式 = getComputedStyle(textarea);
        const 字体标识 = `${样式.fontStyle} ${样式.fontWeight} ${样式.fontSize} ${样式.fontFamily} ${样式.letterSpacing} ${样式.lineHeight}`;
        const 右内边距 = parseFloat(样式.paddingRight) || 0;
        const 上边距 = parseFloat(样式.paddingTop) || 0;
        当前下边距 = parseFloat(样式.paddingBottom) || 0;

        // 大文本走分片异步处理，避免阻塞主线程并显示进度
        if (大文本) {
            当前任务 += 1;
            const 任务号 = 当前任务;
            上次文本 = 文本;
            上次内容宽 = -1;
            异步刷新(任务号, 文本, 显示进度);
            return;
        }

        当前任务 += 1;
        隐藏行号 = false;
        const { 原始行, 行号列表, 总行数 } = 统计有效行(文本);
        const 左内边距 = 应用栏宽(总行数);
        const 内容宽 = Math.max(20, textarea.clientWidth - 左内边距 - 右内边距);
        当前内容宽 = 内容宽;
        上次文本 = 文本;
        上次内容宽 = 内容宽;
        上次右内边距 = 右内边距;

        const 行高 = 取行高(样式, 字体标识);
        同步字体样式(样式);
        记录预览样式(样式);
        镜像.style.width = 内容宽 + "px";

        const 字宽信息 = 准备测量字体(样式);
        const 每行占行 = new Array(原始行.length);
        const 待测长行 = [];
        for (let i = 0; i < 原始行.length; i++) {
            每行占行[i] = 1;
            if (!行可单行(原始行[i], 字宽信息, 内容宽)) 待测长行.push(i);
        }

        if (待测长行.length > 0) {
            镜像.replaceChildren();
            for (const i of 待测长行) {
                const 行块 = document.createElement("div");
                行块.textContent = 原始行[i];
                行块.style.minHeight = 行高 + "px";
                镜像.appendChild(行块);
            }
            void 镜像.offsetHeight;
            for (let k = 0; k < 待测长行.length; k++) {
                每行占行[待测长行[k]] = Math.max(1, Math.round(镜像.children[k].offsetHeight / 行高));
            }
        }
        镜像.replaceChildren();

        const 行号行 = [];
        for (let i = 0; i < 原始行.length; i++) {
            行号行.push(行号列表[i] === null ? "" : String(行号列表[i]));
            for (let j = 1; j < 每行占行[i]; j++) 行号行.push("");
        }

        提交结果(行号行, 原始行, 每行占行, 总行数, 行高, 上边距);
    };

    const 调度刷新 = (延迟 = 0, 显示进度 = true) => {
        if (document.hidden) {
            隐藏待刷新 = true;
            隐藏待刷新显示进度 = 隐藏待刷新显示进度 || 显示进度;
            return;
        }
        if (延迟 > 0) {
            clearTimeout(定时器);
            待显示进度 = 显示进度;
            定时器 = setTimeout(() => {
                定时器 = null;
                const 显示 = 待显示进度;
                待显示进度 = false;
                刷新(false, 显示);
            }, 延迟);
            return;
        }
        if (已排队) return;
        已排队 = true;
        待显示进度 = 显示进度;
        requestAnimationFrame(() => {
            已排队 = false;
            const 显示 = 待显示进度;
            待显示进度 = false;
            刷新(false, 显示);
        });
    };

    const 处理输入 = () => {
        界面状态.清除当前行?.();
        清除输出行();
        // 大文本输入时防抖，避免每次按键都重新计算
        if (textarea.value.length > 20000) {
            调度刷新(80, true);
        } else {
            调度刷新(0, true);
        }
    };

    const 同步滚动 = () => {
        更新可见行号(false);
    };

    const 原值描述 = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
    if (原值描述) {
        Object.defineProperty(textarea, "value", {
            configurable: true,
            get() {
                return 原值描述.get.call(this);
            },
            set(新值) {
                原值描述.set.call(this, 新值);
                处理输入();
            },
        });
    }

    textarea.addEventListener("input", 处理输入);
    textarea.addEventListener("scroll", 同步滚动, { passive: true });
    textarea.addEventListener("focus", () => {
        已聚焦 = true;
        应用文本显示状态();
        更新可见行号(true);
    });
    textarea.addEventListener("blur", () => {
        已聚焦 = false;
        应用文本显示状态();
    });
    const 激活文本框 = (e) => {
        if (!预览模式) return;
        e.preventDefault();
        e.stopPropagation();
        textarea.focus();
    };
    预览.addEventListener("pointerdown", 激活文本框);
    预览.addEventListener("mousedown", 激活文本框);
    预览.addEventListener("wheel", (e) => {
        if (!预览模式) return;
        e.stopPropagation();
    }, { passive: true });
    预览.addEventListener("scroll", () => {
        if (!预览模式) return;
        更新可见行号(false);
    }, { passive: true });

    const 可见处理 = () => {
        if (!textarea.isConnected) return;
        if (document.hidden) {
            恢复可见到 = 0;
            if (定时器) {
                clearTimeout(定时器);
                定时器 = null;
                隐藏待刷新 = true;
                隐藏待刷新显示进度 = 隐藏待刷新显示进度 || 待显示进度;
                待显示进度 = false;
            }
            if (宽定时器) {
                clearTimeout(宽定时器);
                宽定时器 = null;
                隐藏尺寸变化 = true;
            }
            if (可见定时器) {
                clearTimeout(可见定时器);
                可见定时器 = null;
            }
            if (缩放隐藏中) {
                行号栏.style.visibility = "";
                缩放隐藏中 = false;
                待隐藏绘制 = false;
                忽略宽度观察直到 = performance.now() + 300;
                界面状态.结束缩放();
                应用文本显示状态();
            }
            return;
        }
        恢复可见到 = performance.now() + 200;
        if (隐藏待刷新) {
            隐藏待刷新 = false;
            隐藏尺寸变化 = false;
            const 显示 = 隐藏待刷新显示进度;
            隐藏待刷新显示进度 = false;
            setTimeout(() => 刷新(false, 显示), 50);
        } else if (隐藏尺寸变化) {
            隐藏尺寸变化 = false;
            setTimeout(() => 刷新(false, false), 50);
        } else {
            setTimeout(() => 更新可见行号(true), 50);
        }
    };
    document.addEventListener("visibilitychange", 可见处理);

    const 恢复缩放 = () => {
        待隐藏绘制 = false;
        if (缩放隐藏中) {
            行号栏.style.visibility = "";
            缩放隐藏中 = false;
            忽略宽度观察直到 = performance.now() + 300;
            界面状态.结束缩放();
            应用文本显示状态();
        }
        刷新(false, false);
    };

    let 观察器 = null;
    if (typeof ResizeObserver !== "undefined") {
        let 上次观察宽 = -1;
        观察器 = new ResizeObserver((entries) => {
            const 矩形 = entries[0]?.contentRect;
            if (!矩形) return;
            const 宽 = 矩形.width;
            const 宽变了 = 上次观察宽 >= 0 && Math.abs(宽 - 上次观察宽) > 0.5;
            上次观察宽 = 宽;
            当前可视高 = 矩形.height + 当前上边距 + 当前下边距;
            if (document.hidden) {
                if (宽变了) 隐藏尺寸变化 = true;
                return;
            }
            if (缩放隐藏中) {
                if (宽变了) {
                    clearTimeout(宽定时器);
                    宽定时器 = setTimeout(恢复缩放, 180);
                }
                return;
            }
            const 文本已变 = textarea.value !== 上次文本;
            if (宽变了 && !文本已变 && Math.abs(宽 - 上次内容宽) > 0.5) {
                if (performance.now() < 忽略宽度观察直到) return;
                if (performance.now() < 恢复可见到) {
                    clearTimeout(宽定时器);
                    宽定时器 = setTimeout(() => 刷新(false, false), 180);
                    return;
                }
                // 宽度变化会改变换行：大文本拖动时暂停文本框绘制，避免每帧重排卡顿
                const 大文本 = textarea.value.length > 60000;
                clearTimeout(宽定时器);
                if (大文本) {
                    待隐藏绘制 = true;
                    requestAnimationFrame(() => {
                        if (!待隐藏绘制) return;
                        待隐藏绘制 = false;
                        if (缩放隐藏中 || document.hidden) return;
                        缩放隐藏中 = true;
                        textarea.classList.remove("pf-line-show-text");
                        预览.style.display = "none";
                        行号栏.style.visibility = "hidden";
                        界面状态.开始缩放();
                    });
                    宽定时器 = setTimeout(恢复缩放, 180);
                } else {
                    宽定时器 = setTimeout(() => 刷新(false, false), 180);
                }
            } else {
                clearTimeout(可见定时器);
                可见定时器 = setTimeout(() => 更新可见行号(true), 120);
            }
        });
        观察器.observe(textarea);
    }

    const 清理 = () => {
        界面状态.结束处理(0);
        document.removeEventListener("visibilitychange", 可见处理);
        if (观察器) 观察器.disconnect();
        if (定时器) clearTimeout(定时器);
        if (宽定时器) clearTimeout(宽定时器);
        if (可见定时器) clearTimeout(可见定时器);
        定时器 = null;
        宽定时器 = null;
        可见定时器 = null;
        待隐藏绘制 = false;
        if (缩放隐藏中) {
            行号栏.style.visibility = "";
            缩放隐藏中 = false;
        }
        当前任务 += 1;
    };

    const 确保挂载 = () => {
        const 当前容器 = textarea.parentElement;
        if (!当前容器) return false;
        if (行号栏.parentElement === 当前容器 && 镜像.parentElement === 当前容器 && 预览.parentElement === 当前容器) return true;
        if (getComputedStyle(当前容器).position === "static") 当前容器.style.position = "relative";
        if (行号栏.parentElement !== 当前容器) 当前容器.appendChild(行号栏);
        if (镜像.parentElement !== 当前容器) 当前容器.appendChild(镜像);
        if (预览.parentElement !== 当前容器) 当前容器.appendChild(预览);
        return true;
    };

    textarea._pf行号界面 = { 清理, 确保挂载, 定位到行 };
    刷新(true, true);
    return textarea._pf行号界面;
}

function 监听挂载(node, 文本组件, 界面状态) {
    if (node._pf挂载监听) return;
    let 曾加入 = false;
    let 未加入次数 = 0;
    let 快速次数 = 0;
    const 停止 = () => {
        clearTimeout(node._pf挂载监听);
        node._pf挂载监听 = null;
    };
    const 检查 = () => {
        if (document.hidden) {
            node._pf挂载监听 = setTimeout(检查, 300);
            return;
        }
        if (node.graph) {
            曾加入 = true;
        } else if (曾加入) {
            if (node._pf兜底定时器) {
                clearTimeout(node._pf兜底定时器);
                node._pf兜底定时器 = null;
            }
            node._pf当前界面?.清理?.();
            node._pf当前界面 = null;
            停止();
            return;
        } else {
            未加入次数 += 1;
            if (未加入次数 > 30) {
                停止();
                return;
            }
        }
        const 文本框 = 查找文本框(node, 文本组件);
        if (文本框) {
            if (文本框._pf行号界面) {
                文本框._pf行号界面.确保挂载?.();
            } else {
                node._pf当前界面?.清理?.();
                node._pf当前界面 = 创建行号界面(文本框, 界面状态);
                if (node._pf当前界面 && node._pf兜底定时器) {
                    clearTimeout(node._pf兜底定时器);
                    node._pf兜底定时器 = null;
                }
                if (node._pf当前输出行号 > 0) {
                    node._pf当前界面?.定位到行?.(node._pf当前输出行号, node._pf前一次输出行号 || 0);
                    界面状态.显示当前行?.(node._pf当前输出行号);
                }
            }
            快速次数 = 99;
        } else {
            快速次数 += 1;
        }
        node._pf挂载监听 = setTimeout(检查, 快速次数 <= 20 ? 50 : 300);
    };
    检查();
}

app.registerExtension({
    name: "ComfyUI-prompt-formula.LineTextOutput",

    init() {
        注入样式();
        api.addEventListener("executed", ({ detail }) => {
            const 节点id = String(detail?.display_node || detail?.node || "");
            if (!节点id) return;
            const 节点 = app.graph?.getNodeById?.(节点id) || app.rootGraph?.getNodeById?.(节点id);
            if (节点 && (节点.comfyClass === 目标节点 || 节点.type === 目标节点)) {
                节点._pf处理执行结果?.(detail.output);
            }
        });
    },

    nodeCreated(node) {
        if (node.comfyClass !== 目标节点 && node.type !== 目标节点) return;
        if (node._pf行号节点) return;
        node._pf行号节点 = true;

        const 文本组件 = node.widgets?.find((w) => w.name === 文本组件名);
        if (!文本组件) return;

        // 兜底：若行号界面未能成功挂载，避免文本框一直处于隐藏状态
        node._pf兜底定时器 = setTimeout(() => {
            node._pf兜底定时器 = null;
            if (node._pf当前界面 || !node.graph) return;
            const 文本框 = 查找文本框(node, 文本组件);
            if (文本框) 文本框.classList.add("pf-line-show-text");
        }, 3000);

        const 状态栏 = document.createElement("div");
        状态栏.className = "pf-line-count";
        const 总行数标签 = document.createElement("span");
        总行数标签.textContent = "总行数：0";
        const 提示标签 = document.createElement("span");
        提示标签.textContent = "空行自动忽略";
        状态栏.appendChild(总行数标签);
        状态栏.appendChild(提示标签);

        const 进度槽 = document.createElement("div");
        进度槽.className = "pf-line-progress";
        const 进度条 = document.createElement("div");
        进度条.className = "pf-line-progress-bar";
        进度槽.appendChild(进度条);
        状态栏.appendChild(进度槽);

        let 处理中 = false;
        let 当前输出行 = 0;
        const 默认提示 = () => (当前输出行 > 0 ? `当前输出：第 ${当前输出行} 行` : "空行自动忽略");
        const 界面状态 = {
            开始处理() {
                处理中 = true;
                总行数标签.textContent = "总行数：…";
                提示标签.textContent = "处理中 0%";
                进度槽.classList.add("pf-active");
                进度条.style.width = "0%";
            },
            更新进度(比例) {
                const 百分比 = Math.round(Math.max(0, Math.min(1, 比例)) * 100);
                提示标签.textContent = `处理中 ${百分比}%`;
                进度条.style.width = `${百分比}%`;
            },
            结束处理(总行数) {
                处理中 = false;
                总行数标签.textContent = `总行数：${总行数}`;
                提示标签.textContent = 默认提示();
                进度槽.classList.remove("pf-active");
                进度条.style.width = "0%";
            },
            开始缩放() {
                if (!处理中) 提示标签.textContent = "缩放中…";
            },
            结束缩放() {
                if (!处理中) 提示标签.textContent = 默认提示();
            },
            显示当前行(行号) {
                当前输出行 = 行号;
                if (!处理中) 提示标签.textContent = 默认提示();
            },
            清除当前行() {
                当前输出行 = 0;
                node._pf当前输出行号 = 0;
                node._pf前一次输出行号 = 0;
                if (!处理中) 提示标签.textContent = 默认提示();
            },
        };

        const 状态组件 = node.addDOMWidget("行数统计", "info", 状态栏, {
            getValue: () => "",
            setValue: () => {},
            margin: 4,
        });
        状态组件.serialize = false;
        状态组件.options.serialize = false;
        if (typeof 状态组件.computeLayoutSize === "function") {
            // 新版前端：DOM 组件可见高度 = 布局高度 - 2*边距，固定 30 得到 22px 状态栏
            状态组件.options.getMinHeight = () => 30;
            状态组件.options.getMaxHeight = () => 30;
        } else {
            状态组件.computeSize = () => [0, 22];
        }

        const 文本索引 = node.widgets.indexOf(文本组件);
        const 状态索引 = node.widgets.indexOf(状态组件);
        if (文本索引 >= 0 && 状态索引 >= 0) {
            node.widgets.splice(状态索引, 1);
            node.widgets.splice(文本索引 + 1, 0, 状态组件);
        }

        const 处理执行结果 = (输出) => {
            if (!输出 || node._pf上次执行输出 === 输出) return;
            node._pf上次执行输出 = 输出;
            const 行号 = Number(输出?.当前行号?.[0] ?? 0);
            const 总行数 = Number(输出?.总行数?.[0] ?? 0);
            const 下一行 = Number(输出?.下一行?.[0] ?? 0);
            if (!行号 || !总行数) return;

            const 模式组件 = node.widgets?.find((w) => w.name === "输出模式");
            if ((!模式组件 || 模式组件.value === "顺序输出") && 下一行 >= 1) {
                const 起始组件 = node.widgets?.find((w) => w.name === "起始行");
                if (起始组件 && 起始组件.value !== 下一行) {
                    起始组件.value = 下一行;
                    起始组件.callback?.(下一行);
                }
            }

            const 上次行号 = node._pf当前输出行号 || 0;
            node._pf前一次输出行号 = 上次行号;
            node._pf当前输出行号 = 行号;
            界面状态.显示当前行(行号);
            if (node._pf当前界面?.定位到行) {
                node._pf当前界面.定位到行(行号, 上次行号);
            }
            node.setDirtyCanvas?.(true, true);
        };
        node._pf处理执行结果 = 处理执行结果;

        const 原执行回调 = node.onExecuted;
        node.onExecuted = function (输出) {
            if (原执行回调) 原执行回调.apply(this, arguments);
            处理执行结果(输出);
        };

        node.setSize([420, 360]);
        监听挂载(node, 文本组件, 界面状态);
    },
});
