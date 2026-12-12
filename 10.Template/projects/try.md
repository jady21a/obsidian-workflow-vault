<%*
const tfile = app.workspace.getActiveFile();
if (!tfile) {
  new Notice("未找到当前文件");
  return;
}

const content = await app.vault.read(tfile);
if (!/^try:/m.test(content)) {
  new Notice("未找到 try: 字段，请检查 frontmatter");
  return;
}

const today = tp.date.now("YYYY-MM-DD");

class TryModal extends tp.obsidian.Modal {
  constructor(app, onSubmit) {
    super(app);
    this.onSubmit = onSubmit;
    this.submitted = false;
    this.values = { completion: "", mood: "", note: "" };
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: `新增 try 记录（${today}）` });

    const submit = () => {
      if (this.submitted) return;
      this.submitted = true;
      this.close();
      this.onSubmit(this.values);
    };

    const inputs = [];

    const attachKeys = (el, idx) => {
      el.addEventListener("keydown", (e) => {
        if (e.isComposing || e.keyCode === 229) return;

        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          submit();
          return;
        }

        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          if (idx < inputs.length - 1) {
            inputs[idx + 1].focus();
          } else {
            submit();
          }
          return;
        }

        if (e.key === "ArrowDown" && idx < inputs.length - 1) {
          e.preventDefault();
          inputs[idx + 1].focus();
          return;
        }

        if (e.key === "ArrowUp" && idx > 0) {
          const isTextarea = el.tagName === "TEXTAREA";
          const onFirstLine = !isTextarea || !el.value.slice(0, el.selectionStart).includes("\n");
          if (onFirstLine) {
            e.preventDefault();
            inputs[idx - 1].focus();
          }
        }
      });
    };

    new tp.obsidian.Setting(contentEl)
      .setName("完成度")
      .addText((text) => {
        text
          .setPlaceholder("可留空")
          .onChange((v) => { this.values.completion = v; });
        text.inputEl.style.width = "100%";
        inputs.push(text.inputEl);
        attachKeys(text.inputEl, 0);
        setTimeout(() => text.inputEl.focus(), 10);
      });

    new tp.obsidian.Setting(contentEl)
      .setName("心情")
      .addText((text) => {
        text
          .setPlaceholder("可留空")
          .onChange((v) => { this.values.mood = v; });
        text.inputEl.style.width = "100%";
        inputs.push(text.inputEl);
        attachKeys(text.inputEl, 1);
      });

    const noteSetting = new tp.obsidian.Setting(contentEl)
      .setName("做了什么 / 没做的话为什么 / 想法")
      .addTextArea((text) => {
        text
          .setPlaceholder("可留空，Enter 保存（Shift + Enter 换行）")
          .onChange((v) => { this.values.note = v; });
        text.inputEl.rows = 4;
        text.inputEl.style.width = "100%";
        inputs.push(text.inputEl);
        attachKeys(text.inputEl, 2);
      });
    noteSetting.settingEl.style.flexDirection = "column";
    noteSetting.settingEl.style.alignItems = "stretch";
    noteSetting.controlEl.style.width = "100%";
    noteSetting.controlEl.style.marginTop = "6px";

    new tp.obsidian.Setting(contentEl)
      .addButton((btn) =>
        btn.setButtonText("取消").onClick(() => this.close())
      )
      .addButton((btn) =>
        btn.setButtonText("保存").setCta().onClick(submit)
      );
  }

  onClose() {
    this.contentEl.empty();
    if (!this.submitted) this.onSubmit(null);
  }
}

const result = await new Promise((resolve) => {
  new TryModal(app, resolve).open();
});
if (!result) return;

await app.fileManager.processFrontMatter(tfile, (fm) => {
  if (!Array.isArray(fm.try)) fm.try = [];
  fm.try.push({
    "日期": today,
    "完成度": result.completion.trim() || null,
    "心情": result.mood.trim() || null,
    "做了什么/没做的话为什么/想法": result.note.trim() || null,
  });
});

new Notice("已追加新的 try 记录");
%>