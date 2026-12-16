---
目标完成度:
锻炼:
阅读:
语言:
睡觉习惯:
date: <% tp.file.title %>
---
<%*
const MAX_DAYS = 30;
// 延续目标老化:超过 STALE_DAYS 天仍未完成的,移入积压池、不再进日记
const STALE_DAYS = 30;
const BACKLOG_PATH = "5.todo/before/积压池.md";
const SINCE_RE = /\s*\[since:: (\d{4}-\d{2}-\d{2})\]/;
const stripSince = (line) => line.replace(SINCE_RE, "").trim();
const baseDate = moment(tp.file.title, "YYYY-MM-DD", true).isValid()
    ? moment(tp.file.title, "YYYY-MM-DD")
    : moment();
let tomorrowGoals = "";
let pastGoalsBlock = "";
let carriedBlocks = [];
let foundDate = null;
let daysAgo = 0;

function getSection(content, heading) {
    const match = content.match(new RegExp(`## ${heading}\\n([\\s\\S]*?)(?=\\n## |\\n---|\\n#[^#]|$)`));
    return match ? match[1].trim() : "";
}

// 返回未完成任务"块":任务行 + 紧跟其下的缩进行(说明文字、子任务),整块一起继承
function getUncheckedTasks(block) {
    const blocks = [];
    let cur = null;
    for (const raw of block.split('\n')) {
        // 行首最多 1 个空格仍算同级任务(子任务至少缩进 2 格),手滑多敲的空格顺手剥掉
        const line = raw.trimEnd().replace(/^ (?=- )/, "");
        if (/^- \[ \] .+/.test(line)) {
            cur = [line];
            blocks.push(cur);
        } else if (cur && /^(\t| {2,})\S/.test(line)) {
            cur.push(line);
        } else {
            cur = null;
        }
    }
    return blocks.map(b => b.join('\n'));
}

const headLine = (block) => block.split('\n')[0];
const blockKey = (block) => stripSince(headLine(block));
// 来源日期只挂在任务行上,缩进说明原样跟随
const withSince = (block, date) => {
    const [head, ...rest] = block.split('\n');
    return [SINCE_RE.test(head) ? head : `${head} [since:: ${date}]`, ...rest].join('\n');
};

function getTomorrowGoals(block) {
    return block
        .split('\n')
        .filter(line => !/^-\s*\[\s*\]\s*$/.test(line.trim()) && line.trim() !== '-' && line.trim() !== '- ')
        .filter(line => !/^-\s*\[[xX]\]/.test(line.trim()))
        .join('\n')
        .trim();
}

function dedupeBlocks(blocks) {
    return blocks
        .filter(b => b.trim())
        .filter((b, index, arr) => arr.findIndex(item => blockKey(item) === blockKey(b)) === index);
}

for (let i = 1; i <= MAX_DAYS; i++) {
    const targetDate = baseDate.clone().subtract(i, 'days').format('YYYY-MM-DD');
    const targetPath = `5.todo/date/${targetDate}.md`;
    const targetFile = app.vault.getAbstractFileByPath(targetPath);

    if (!targetFile) continue;

    // Read the note source directly so Templater doesn't recursively execute nested templates.
    const content = await app.vault.read(targetFile);
    const candidateTomorrowGoals = getTomorrowGoals(getSection(content, "明日目标"));

    const tomorrowLines = new Set(
        candidateTomorrowGoals
            .split('\n')
            .map(line => stripSince(line))
            .filter(Boolean)
    );

    const candidatePastBlocks = dedupeBlocks([
        ...getUncheckedTasks(getSection(content, "今日目标")),
        ...getUncheckedTasks(getSection(content, "往日目标")),
    ])
        .filter(b => !tomorrowLines.has(blockKey(b)));
    const candidatePastGoalsBlock = candidatePastBlocks.join('\n');

    const candidateCarriedBlocks = dedupeBlocks([
        ...getUncheckedTasks(getSection(content, "今日记录")),
        ...getUncheckedTasks(getSection(content, "延续目标")),
    ])
        .filter(b => !tomorrowLines.has(blockKey(b)));

    if (candidateTomorrowGoals || candidatePastGoalsBlock || candidateCarriedBlocks.length) {
        tomorrowGoals = candidateTomorrowGoals;
        pastGoalsBlock = candidatePastGoalsBlock;
        carriedBlocks = candidateCarriedBlocks;
        foundDate = targetDate;
        daysAgo = i;
        break;
    }
}

// 给延续任务补 [since::] 来源日期,按 STALE_DAYS 分流:新鲜的进日记,过期的移积压池
const freshCarried = [];
const staleCarried = [];
for (const raw of carriedBlocks) {
    const block = withSince(raw, foundDate);
    const since = moment(headLine(block).match(SINCE_RE)[1], "YYYY-MM-DD");
    (baseDate.diff(since, 'days') > STALE_DAYS ? staleCarried : freshCarried).push(block);
}
if (staleCarried.length) {
    let backlog = app.vault.getAbstractFileByPath(BACKLOG_PATH);
    if (!backlog) {
        backlog = await app.vault.create(BACKLOG_PATH,
            `# 积压池\n\n超过 ${STALE_DAYS} 天未完成的延续目标由 daily 模板自动移入,周复盘收网。要复活的任务加 [scheduled:: ] 或手动移回日记。\n`);
    }
    const backlogContent = await app.vault.read(backlog);
    const toAppend = staleCarried.filter(b => !backlogContent.includes(blockKey(b)));
    if (toAppend.length) {
        const shelve = (b) => {
            const [head, ...rest] = b.split('\n');
            return [`${head} [搁置:: ${baseDate.format("YYYY-MM-DD")}]`, ...rest].join('\n');
        };
        await app.vault.modify(backlog,
            backlogContent.trimEnd() + "\n" + toAppend.map(shelve).join("\n") + "\n");
    }
}

const todayGoals = tomorrowGoals || "- [ ] ";
const carriedBlock = freshCarried.length ? freshCarried.join('\n') : "(无延续任务)";
const pastGoals = pastGoalsBlock ? pastGoalsBlock : "(无往日目标)";
const sourcePrefix = foundDate && daysAgo > 1
    ? `> [!note] 来自 ${foundDate}(${daysAgo} 天前)\n\n`
    : "";
-%>
## 今日目标
<% todayGoals %>

## 往日目标
<% sourcePrefix + pastGoals %>

## scheduled
```dataviewjs
const date = dv.date(dv.current().file.name);
if (date) {
  const scheduledTasks = dv.pages('"5.todo"').file.tasks
    .where(t => !t.completed && t.scheduled && t.scheduled <= date)
    .sort(t => t.scheduled, 'asc');

  const todayTasks = scheduledTasks.where(t => t.scheduled.equals(date));
  const carriedTasks = scheduledTasks.where(t => t.scheduled < date);

  if (todayTasks.length > 0) {
    dv.taskList(todayTasks, false);
  }

  if (carriedTasks.length > 0) {
    dv.taskList(carriedTasks, false);
  }

  if (todayTasks.length === 0 && carriedTasks.length === 0) {
    dv.paragraph("(无 scheduled 任务)");
  }
}

```

## 延续目标
<% sourcePrefix + carriedBlock %>

## 今日复盘
- 卡在哪/想法:

## 明日目标
- [ ] 
 
## 今日记录
