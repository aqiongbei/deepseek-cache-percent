/**
 * DeepSeek 用量页 — 缓存命中率百分比显示（Console 脚本版）
 * ==========================================================
 *
 * 💡 功能：鼠标悬停在 Tokens 图表 tooltip 上时，
 *        「输入（命中缓存）」值后追加缓存命中率百分比，如 "39,404,426 (64.8%)"
 *        「输入（未命中缓存）」值后追加未命中率百分比，如 "19,658,163 (35.2%)"
 *
 * 🔧 使用方法：
 *     1. 打开 https://platform.deepseek.com/usage
 *     2. F12 → Console
 *     3. 粘贴全部内容，回车执行
 *     4. 鼠标悬停在 Tokens 图表上即可看到百分比
 *
 * ⚠️ 注意：页面刷新后失效。如需持久生效请使用 Tampermonkey 版（tampermonkey.js）。
 *
 * 📧 作者：aqiongbei <aqiongbei@gmail.com>
 * 📖 联系：https://my.feishu.cn/wiki/WX2HwZyNHilTWMkP7l1c3VVenih
 */
(function () {
    "use strict";

    var LABELS_HIT = ["输入（命中缓存）", "Input (Cache hit)"];
    var LABELS_MISS = ["输入（未命中缓存）", "Input (Cache miss)"];
    var PREFIX = "[CachePercent]";

    function log() {
        var args = Array.prototype.slice.call(arguments);
        console.log.apply(console, [PREFIX].concat(args));
    }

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

    function extractBaseText(el) {
        return (el.textContent || "").replace(/\s*\(\d+\.?\d*%\)/, "").trim();
    }

    function hasPercent(el) {
        return /\d\s*\(\d+\.?\d*%\)/.test(el.textContent || "");
    }

    function findTooltips() {
        var charts = document.querySelectorAll("[_echarts_instance_]");
        var tips = [];
        for (var i = 0; i < charts.length; i++) {
            var children = charts[i].querySelectorAll("*");
            for (var j = 0; j < children.length; j++) {
                var el = children[j];
                // ECharts tooltip: 内联 z-index >= 99999 + position:absolute/fixed
                var pos = getComputedStyle(el).position;
                if (
                    el.style.zIndex &&
                    parseInt(el.style.zIndex, 10) >= 99999 &&
                    (pos === "absolute" || pos === "fixed") &&
                    el.childElementCount > 0
                ) {
                    tips.push(el);
                }
            }
        }
        return tips;
    }

    function findColumns(flexRow) {
        var leftCol = null,
            rightCol = null;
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

        var hitNode = null,
            missNode = null;
        var hitNum = 0,
            missNum = 0;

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
        if (hasPercent(hitNode) && hasPercent(missNode)) return;

        var totalInput = hitNum + missNum;
        var hitPct = totalInput > 0 ? (hitNum / totalInput * 100).toFixed(1) : "0.0";
        var missPct = totalInput > 0 ? (missNum / totalInput * 100).toFixed(1) : "0.0";

        hitNode.textContent = extractBaseText(hitNode) + " (" + hitPct + "%)";
        missNode.textContent = extractBaseText(missNode) + " (" + missPct + "%)";

        log(
            "✓ 命中=" + hitNum.toLocaleString() + " (" + hitPct + "%)" +
            "  未命中=" + missNum.toLocaleString() + " (" + missPct + "%)" +
            "  总输入=" + totalInput.toLocaleString()
        );
    }

    // ===== 扫描 =====
    var scanTimer = null;
    function scanAndProcess() {
        var tips = findTooltips();
        for (var i = 0; i < tips.length; i++) {
            try { processTooltip(tips[i]); } catch (e) {}
        }
    }
    function debouncedScan() {
        if (scanTimer) clearTimeout(scanTimer);
        scanTimer = setTimeout(scanAndProcess, 50);
    }

    // MutationObserver
    var observer = new MutationObserver(function (records) {
        for (var r = 0; r < records.length; r++) {
            if (records[r].addedNodes.length > 0 || records[r].removedNodes.length > 0) {
                debouncedScan();
                return;
            }
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Mousemove 兜底
    var mouseTimer = null;
    document.addEventListener("mousemove", function () {
        if (mouseTimer) clearTimeout(mouseTimer);
        mouseTimer = setTimeout(scanAndProcess, 60);
    }, true);

    // 初始扫描
    setTimeout(scanAndProcess, 2000);
    setTimeout(scanAndProcess, 4000);

    log("已就绪 — 悬停在 Tokens 图表上即可看到缓存命中率百分比");
    log("标签: 命中=[" + LABELS_HIT.join("/") + "] 未命中=[" + LABELS_MISS.join("/") + "]");
})();
