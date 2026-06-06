// ==UserScript==
// @name         DeepSeek缓存命中率百分比
// @name:zh-CN   DeepSeek缓存命中率百分比
// @name:en      DeepSeek Cache Hit Rate Percentage
// @namespace    https://greasyfork.org/users/aqiongbei
// @version      1.0.1
// @description  在 DeepSeek 开放平台用量页面 Tokens 图表 tooltip 中，为「输入（命中缓存）」和「输入（未命中缓存）」追加缓存命中率百分比，直观了解 token 缓存命中情况。
// @description:zh-CN 在 DeepSeek 开放平台用量页面 Tokens 图表 tooltip 中，为「输入（命中缓存）」和「输入（未命中缓存）」追加缓存命中率百分比，直观了解 token 缓存命中情况。
// @description:en Add cache hit rate percentage to the "Input (Cache hit)" and "Input (Cache miss)" items in the token chart tooltip on the DeepSeek platform usage page.
// @author       aqiongbei
// @email        aqiongbei@gmail.com
// @match        https://platform.deepseek.com/*
// @icon         https://cdn.deepseek.com/platform/favicon.svg
// @grant        none
// @run-at       document-idle
// @license      MIT
// @homepageURL  https://greasyfork.org/zh-CN/scripts/581420-deepseek-%E7%94%A8%E9%87%8F%E9%A1%B5-%E7%BC%93%E5%AD%98%E5%91%BD%E4%B8%AD%E7%8E%87%E7%99%BE%E5%88%86%E6%AF%94
// @supportURL   https://github.com/aqiongbei/deepseek-cache-percent/issues
// @downloadURL  https://greasyfork.org/zh-CN/scripts/581420-deepseek-%E7%94%A8%E9%87%8F%E9%A1%B5-%E7%BC%93%E5%AD%98%E5%91%BD%E4%B8%AD%E7%8E%87%E7%99%BE%E5%88%86%E6%AF%94/code/DeepSeek%20%E7%94%A8%E9%87%8F%E9%A1%B5%20%E2%80%94%20%E7%BC%93%E5%AD%98%E5%91%BD%E4%B8%AD%E7%8E%87%E7%99%BE%E5%88%86%E6%AF%94.user.js
// ==/UserScript==

/**
 * DeepSeek 用量页 — 缓存命中率百分比显示
 * ==========================================
 *
 * 💡 功能：鼠标悬停在 Tokens 图表 tooltip 上时，
 *        「输入（命中缓存）」值后追加缓存命中率百分比，如 "39,404,426 (64.8%)"
 *        「输入（未命中缓存）」值后追加未命中率百分比，如 "19,658,163 (35.2%)"
 *
 * 🔧 安装：Tampermonkey → 新建脚本 → 粘贴全部内容 → 保存
 *         或从 Greasy Fork 一键安装
 *
 * 📧 作者：aqiongbei <aqiongbei@gmail.com>
 * 📖 联系：https://my.feishu.cn/wiki/WX2HwZyNHilTWMkP7l1c3VVenih
 */
(function () {
    "use strict";

    // ========== 标签匹配（中英文） ==========
    var LABELS_HIT = ["输入（命中缓存）", "Input (Cache hit)"];
    var LABELS_MISS = ["输入（未命中缓存）", "Input (Cache miss)"];

    // ========== 工具函数 ==========

    function matchLabel(text, list) {
        var t = (text || "").trim();
        for (var i = 0; i < list.length; i++) {
            if (t.indexOf(list[i]) !== -1) return true;
        }
        return false;
    }

    function parseNum(text) {
        if (typeof text !== "string") text = String(text);
        var m = text.match(/([\d,]+)/);
        return m ? parseInt(m[1].replace(/,/g, ""), 10) : NaN;
    }

    /** 从纯数字计算百分比的文本节点中读回原始数，防止重复追加 */
    function extractBaseText(el) {
        return (el.textContent || "").replace(/\s*\(\d+\.?\d*%\)/, "").trim();
    }

    /** 判断某行是否已经注入过百分比 */
    function hasPercent(el) {
        return /\d\s*\(\d+\.?\d*%\)/.test(el.textContent || "");
    }

    // ========== Tooltip 查找 ==========

    /** 只在 ECharts 容器内搜索 tooltip（避免全页扫描） */
    function findTooltips() {
        var charts = document.querySelectorAll("[_echarts_instance_]");
        var tips = [];
        for (var i = 0; i < charts.length; i++) {
            var children = charts[i].querySelectorAll("*");
            for (var j = 0; j < children.length; j++) {
                var el = children[j];
                // ECharts tooltip: 内联 z-index >= 99999 + position:absolute/fixed
                var pos = getComputedStyle(el).position;
                if (el.style.zIndex && parseInt(el.style.zIndex, 10) >= 99999 &&
                    (pos === "absolute" || pos === "fixed") &&
                    el.childElementCount > 0) {
                    tips.push(el);
                }
            }
        }
        return tips;
    }

    // ========== Tooltip 解析与注入 ==========

    /** 在两个 flex-column 容器中定位左右列 */
    function findColumns(flexRow) {
        var leftCol = null, rightCol = null;
        for (var c = 0; c < flexRow.children.length; c++) {
            var col = flexRow.children[c];
            var style = col.getAttribute("style") || "";
            if (style.indexOf("flex-direction: column") === -1) continue;
            var first = col.children[0];
            if (!first) continue;
            var fStyle = first.getAttribute("style") || "";
            if (fStyle.indexOf("justify-content: flex-end") !== -1) {
                rightCol = col;
            } else {
                leftCol = col;
            }
        }
        return { leftCol: leftCol, rightCol: rightCol };
    }

    /** 递归查找 flex row 容器（display:flex + 非 column），最多搜 3 层 */
    function findFlexRow(root, depth) {
        if (depth === undefined) depth = 0;
        if (depth > 3) return null;
        var s = root.getAttribute("style") || "";
        if (s.indexOf("display: flex") !== -1 && s.indexOf("flex-direction: column") === -1) {
            return root;
        }
        for (var i = 0; i < root.children.length; i++) {
            var found = findFlexRow(root.children[i], depth + 1);
            if (found) return found;
        }
        return null;
    }

    function processTooltip(tip) {
        var flexRow = findFlexRow(tip);
        if (!flexRow) return;

        var cols = findColumns(flexRow);
        if (!cols.leftCol || !cols.rightCol) return;

        var labels = cols.leftCol.children;
        var values = cols.rightCol.children;
        if (labels.length < 2 || values.length < 2) return;

        // 跳过第 0 行（日期/合计），从第 1 行开始匹配
        var hitNode = null, missNode = null;
        var hitNum = 0, missNum = 0;

        for (var k = 1; k < labels.length && k < values.length; k++) {
            var labelText = (labels[k].textContent || "").trim();

            if (matchLabel(labelText, LABELS_HIT)) {
                hitNode = values[k];
                hitNum = parseNum(values[k].textContent);
            } else if (matchLabel(labelText, LABELS_MISS)) {
                missNode = values[k];
                missNum = parseNum(values[k].textContent);
            }
        }

        if (!hitNode || !missNode) return;

        // 已注入则跳过（用 content 检测而非 parent attribute，因为 ECharts 复用 tooltip 元素）
        if (hasPercent(hitNode) && hasPercent(missNode)) return;

        // 百分比计算
        var totalInput = hitNum + missNum;
        var hitPct = totalInput > 0 ? (hitNum / totalInput * 100).toFixed(1) : "0.0";
        var missPct = totalInput > 0 ? (missNum / totalInput * 100).toFixed(1) : "0.0";

        // 注入（先去除旧百分比再追加）
        hitNode.textContent = extractBaseText(hitNode) + " (" + hitPct + "%)";
        missNode.textContent = extractBaseText(missNode) + " (" + missPct + "%)";
    }

    // ========== 扫描入口 ==========

    var scanTimer = null;

    function scanAndProcess() {
        var tips = findTooltips();
        for (var i = 0; i < tips.length; i++) {
            try { processTooltip(tips[i]); } catch (e) { /* 静默 */ }
        }
    }

    function debouncedScan() {
        if (scanTimer) clearTimeout(scanTimer);
        scanTimer = setTimeout(scanAndProcess, 50);
    }

    // ========== 多触发源 ==========

    // 1. MutationObserver — 捕获 DOM 增删（tooltip 出现/消失）
    var observer = new MutationObserver(function (records) {
        for (var r = 0; r < records.length; r++) {
            if (records[r].addedNodes.length > 0 || records[r].removedNodes.length > 0) {
                debouncedScan();
                return;
            }
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // 2. Mousemove — ECharts 更新 tooltip 内容时不触发 DOM 增删
    var mouseTimer = null;
    document.addEventListener("mousemove", function () {
        if (mouseTimer) clearTimeout(mouseTimer);
        mouseTimer = setTimeout(scanAndProcess, 60);
    }, true);

    // 3. 初始扫描 — SPA 页面，React 异步渲染
    setTimeout(scanAndProcess, 2000);
    setTimeout(scanAndProcess, 4000);

    // 4. URL 变化（SPA 路由切换）时重新初始化
    var lastUrl = location.href;
    new MutationObserver(function () {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            setTimeout(scanAndProcess, 1500);
            setTimeout(scanAndProcess, 3000);
        }
    }).observe(document.querySelector("title") || document.body, { childList: true });
})();
