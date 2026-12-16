var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => EditableCardsPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var VIEW_TYPE = "editable-cards";
function toPropId(p) {
  const t = p.trim();
  return /^(note|file|formula)\./.test(t) ? t : `note.${t}`;
}
function toPropIds(list) {
  return list.map((p) => String(p).trim()).filter((p) => p.length > 0).map(toPropId);
}
var EditableCardsView = class extends import_obsidian.BasesView {
  constructor(controller, containerEl) {
    super(controller);
    this.type = VIEW_TYPE;
    // 顶部目录点了「全部」:不分组,平铺所有条目
    this.showAll = false;
    // 点了某组后的平滑滚动期间,高亮钉在目标组上,免得一路闪过中间几组;滚动停下才放开
    this.spyLock = null;
    this.spyLockTimer = null;
    this.root = containerEl;
    this.registerDomEvent(this.root, "scroll", () => this.onScroll(), { passive: true });
  }
  onDataUpdated() {
    this.render();
  }
  onunload() {
    var _a;
    (_a = this.root) == null ? void 0 : _a.empty();
  }
  render() {
    var _a, _b, _c, _d;
    const el = this.root;
    el.empty();
    el.addClass("ec-root");
    const order = this.config.getOrder();
    const coverProp = this.config.getAsPropertyId("image");
    const groupOrders = this.readGroupOrders();
    const groups = (_b = (_a = this.data) == null ? void 0 : _a.groupedData) != null ? _b : [];
    const keyed = groups.filter((g) => g.hasKey());
    const nav = keyed.length > 1 ? el.createDiv({ cls: "ec-nav" }) : null;
    if (!nav) this.showAll = false;
    if (nav) {
      for (const group of keyed) {
        const label = this.groupLabel(group);
        const chip = this.addNavChip(nav, label, group.entries.length);
        chip.addEventListener("click", () => {
          var _a2;
          if (this.showAll) {
            this.showAll = false;
            this.render();
          }
          this.spyLock = label;
          this.releaseSpyLockLater();
          this.updateActiveChip();
          (_a2 = this.root.querySelector(`.ec-group-header[data-group="${CSS.escape(label)}"]`)) == null ? void 0 : _a2.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      nav.createSpan({ cls: "ec-nav-sep" });
      const all = this.addNavChip(nav, "\u5168\u90E8", keyed.reduce((n, g) => n + g.entries.length, 0));
      all.toggleClass("is-active", this.showAll);
      all.addEventListener("click", () => {
        this.showAll = true;
        this.render();
        this.root.scrollTop = 0;
      });
    }
    let total = 0;
    if (this.showAll) {
      const grid = el.createDiv({ cls: "ec-grid" });
      for (const entry of this.allEntries(groups)) {
        this.renderCard(grid, entry, (_c = this.readAllOrder()) != null ? _c : order, coverProp);
        total++;
      }
    } else {
      for (const group of groups) {
        const label = this.groupLabel(group);
        if (group.hasKey()) {
          const header = el.createDiv({ cls: "ec-group-header", attr: { "data-group": label } });
          header.createSpan({ cls: "ec-group-title", text: label });
        }
        const groupOrder = (_d = groupOrders.get(label)) != null ? _d : order;
        const grid = el.createDiv({ cls: "ec-grid" });
        for (const entry of group.entries) {
          this.renderCard(grid, entry, groupOrder, coverProp);
          total++;
        }
      }
    }
    if (total === 0) {
      el.createDiv({ cls: "ec-empty", text: "\u6CA1\u6709\u5339\u914D\u7684\u6761\u76EE" });
    }
    this.updateActiveChip();
  }
  onScroll() {
    if (this.spyLock) this.releaseSpyLockLater();
    else this.updateActiveChip();
  }
  // 每来一次滚动就往后推:150ms 没再滚动视为停下,放开钉住的高亮(点了但没发生滚动也会放开)
  releaseSpyLockLater() {
    if (this.spyLockTimer !== null) window.clearTimeout(this.spyLockTimer);
    this.spyLockTimer = window.setTimeout(() => {
      this.spyLockTimer = null;
      this.spyLock = null;
      this.updateActiveChip();
    }, 150);
  }
  /**
   * 分组模式下高亮当前所在组:最后一个顶边已滚到吸顶目录下方(scroll-margin-top 处)的组标题。
   * 滚到底时直接算最后一组——末组书少的话标题永远到不了那条线。
   */
  updateActiveChip() {
    var _a;
    const nav = this.root.querySelector(".ec-nav");
    if (!nav || this.showAll) return;
    let current = this.spyLock;
    if (!current) {
      const headers = Array.from(this.root.querySelectorAll(".ec-group-header"));
      if (headers.length === 0) return;
      const r = this.root;
      let hit = headers[0];
      if (r.scrollTop + r.clientHeight >= r.scrollHeight - 2) {
        hit = headers[headers.length - 1];
      } else {
        const line = r.getBoundingClientRect().top + (parseFloat(getComputedStyle(hit).scrollMarginTop) || 0) + 4;
        for (const h of headers) {
          if (h.getBoundingClientRect().top <= line) hit = h;
        }
      }
      current = (_a = hit.dataset.group) != null ? _a : null;
    }
    nav.querySelectorAll(".ec-nav-chip").forEach((chip) => {
      chip.toggleClass("is-active", chip.dataset.group === current);
    });
  }
  // 分组键可写成 "1|在读":竖线前的数字只用来控制组的先后,标题里不显示
  groupLabel(group) {
    var _a;
    return group.hasKey() ? String((_a = group.key) != null ? _a : "").replace(/^\d+\|/, "") : "";
  }
  addNavChip(nav, label, count) {
    const chip = nav.createEl("button", { cls: "ec-nav-chip", attr: { "data-group": label } });
    chip.createSpan({ text: label });
    chip.createSpan({ cls: "ec-group-count", text: String(count) });
    return chip;
  }
  /**
   * 「全部」模式下的条目:各组摊平;视图 YAML 配了 allSort(属性名)就按它倒序,
   * 否则保持 Bases 排好的顺序。
   */
  allEntries(groups) {
    const entries = groups.flatMap((g) => g.entries);
    const raw = this.config.get("allSort");
    if (typeof raw !== "string" || !raw.trim()) return entries;
    const prop = toPropId(raw);
    const key = (e) => this.displayValue(e, prop);
    return entries.sort((a, b) => {
      const ka = key(a), kb = key(b);
      if (!ka || !kb) return ka ? -1 : kb ? 1 : 0;
      return kb.localeCompare(ka);
    });
  }
  // 视图 YAML 里可选的 allOrder:「全部」模式的卡片字段,写法同 order;没配就用视图的 order
  readAllOrder() {
    const raw = this.config.get("allOrder");
    return Array.isArray(raw) ? toPropIds(raw) : null;
  }
  /**
   * 视图 YAML 里可选的 groupOrders:按分组名给出各组自己的字段列表,没配的组沿用视图的 order。
   *   groupOrders:
   *     在读: [file.name, author, formula.进度]
   * 不带前缀的属性名按 note.* 处理(和 order 的写法一致)。
   */
  readGroupOrders() {
    const result = /* @__PURE__ */ new Map();
    const raw = this.config.get("groupOrders");
    if (!raw || typeof raw !== "object") return result;
    for (const [label, list] of Object.entries(raw)) {
      if (!Array.isArray(list)) continue;
      result.set(label, toPropIds(list));
    }
    return result;
  }
  renderCard(grid, entry, order, coverProp) {
    var _a, _b;
    const file = entry.file;
    const props = order.filter((p) => p !== "file.name" && p !== coverProp);
    const card = grid.createDiv({ cls: "ec-card" });
    card.style.setProperty("--ec-rows", String((coverProp ? 1 : 0) + 1 + props.length));
    if (coverProp) {
      const src = this.resolveImage(entry, coverProp, file);
      const cover = src ? card.createEl("img", { cls: "ec-cover", attr: { src } }) : card.createDiv({ cls: "ec-cover" });
      cover.addEventListener("click", () => this.openFile(file));
    }
    const titleText = (_b = (_a = entry.getValue("file.name")) == null ? void 0 : _a.toString()) != null ? _b : file.basename;
    const title = card.createEl("div", { cls: "ec-title", text: titleText, attr: { title: titleText } });
    title.addEventListener("click", () => this.openFile(file));
    const fields = card.createDiv({ cls: "ec-fields" });
    for (const propId of props) {
      const row = fields.createDiv({ cls: "ec-row" });
      row.createEl("span", {
        cls: "ec-label",
        text: this.config.getDisplayName(propId)
      });
      const raw = this.displayValue(entry, propId);
      if (propId.startsWith("note.")) {
        const key = propId.slice("note.".length);
        const input = row.createEl("input", {
          cls: "ec-input",
          attr: { value: raw, title: raw, spellcheck: "false" }
        });
        const commit = async () => {
          input.title = input.value;
          if (input.value === raw) return;
          await this.writeBack(file, key, input.value);
        };
        input.addEventListener("blur", commit);
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            input.blur();
          } else if (e.key === "Escape") {
            input.value = raw;
            input.blur();
          }
        });
      } else {
        row.createEl("span", { cls: "ec-readonly", text: raw, attr: { title: raw } });
      }
    }
  }
  /** 取属性显示值;空值(NullValue.toString() === "null")显示为空 */
  displayValue(entry, propId) {
    const v = entry.getValue(propId);
    if (v == null) return "";
    const s = v.toString();
    return s === "null" ? "" : s;
  }
  /** 写回 frontmatter,保留列表 / 数字类型,避免把 list 属性压成字符串 */
  async writeBack(file, key, value) {
    await this.app.fileManager.processFrontMatter(file, (fm) => {
      const cur = fm[key];
      const trimmed = value.trim();
      if (Array.isArray(cur)) {
        fm[key] = trimmed === "" ? [] : trimmed.split(",").map((s) => s.trim());
      } else if (typeof cur === "number" && trimmed !== "" && !isNaN(Number(trimmed))) {
        fm[key] = Number(trimmed);
      } else {
        fm[key] = value;
      }
    });
  }
  /** 解析封面属性到可显示的资源 URL */
  resolveImage(entry, coverProp, file) {
    var _a, _b, _c;
    let raw = (_b = (_a = entry.getValue(coverProp)) == null ? void 0 : _a.toString()) != null ? _b : "";
    if (!raw) return null;
    const m = raw.match(/^!?\[\[([^\]|#]+)/);
    if (m) raw = m[1];
    if (/^https?:\/\//.test(raw)) return raw;
    const dest = (_c = this.app.metadataCache.getFirstLinkpathDest(raw, file.path)) != null ? _c : this.app.vault.getAbstractFileByPath(raw);
    if (dest instanceof import_obsidian.TFile) return this.app.vault.getResourcePath(dest);
    return null;
  }
  /** 已在某个标签打开则跳过去,否则在新标签打开 */
  openFile(file) {
    const existing = this.findLeafWithFile(file);
    if (existing) {
      this.app.workspace.revealLeaf(existing);
      this.app.workspace.setActiveLeaf(existing, { focus: true });
      return;
    }
    this.app.workspace.getLeaf("tab").openFile(file);
  }
  findLeafWithFile(file) {
    let found = null;
    this.app.workspace.iterateAllLeaves((leaf) => {
      var _a;
      if (found) return;
      const viewFile = (_a = leaf.view) == null ? void 0 : _a.file;
      if (viewFile instanceof import_obsidian.TFile && viewFile.path === file.path) {
        found = leaf;
      }
    });
    return found;
  }
};
var EditableCardsPlugin = class extends import_obsidian.Plugin {
  async onload() {
    this.registerBasesView(VIEW_TYPE, {
      name: "\u53EF\u7F16\u8F91\u5361\u7247",
      icon: "layout-grid",
      factory: (controller, containerEl) => new EditableCardsView(controller, containerEl)
    });
  }
};
