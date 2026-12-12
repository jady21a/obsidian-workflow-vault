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

const completion = await tp.system.prompt("完成度（可留空，Esc 取消）", "");
if (completion === null) return;

const mood = await tp.system.prompt("心情（可留空，Esc 取消）", "");
if (mood === null) return;

const note = await tp.system.prompt("做了什么 / 没做的话为什么 / 想法（可留空，Esc 取消）", "");
if (note === null) return;

const today = tp.date.now("YYYY-MM-DD");

await app.fileManager.processFrontMatter(tfile, (fm) => {
  if (!Array.isArray(fm.try)) fm.try = [];
  fm.try.push({
    "日期": today,
    "完成度": completion.trim() || null,
    "心情": mood.trim() || null,
    "做了什么/没做的话为什么/想法": note.trim() || null,
  });
});

new Notice("已追加新的 try 记录");
%>