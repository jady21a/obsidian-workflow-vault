---
project: a1.第一个项目
sub-project: 子项目-第一个task
type: sub-project
seq: 1
date: 2026-06-26
completion:
mood:
status:
  - 进行中
tags:
  - task
详情:
check:
try:
  - 2026-08-10 | 50% | 还好 | 示例记录，按快捷键触发 try 模板新增
---


## try

```dataviewjs
const parseTry = (b) => {
  if (typeof b === "string") {
    const p = b.split("|");
    return [p[0]?.trim() ?? "", p[1]?.trim() ?? "", p[2]?.trim() ?? "", p.slice(3).join("|").trim()];
  }
  if (b && (b.日期 || b["做了什么/没做的话为什么/想法"])) {
    return [b.日期 ?? "", b.完成度 ?? "", b.心情 ?? "", b["做了什么/没做的话为什么/想法"] ?? ""];
  }
  return null;
};

const rows = (dv.current().try || []).map(parseTry).filter(Boolean);

if (rows.length > 0) {
  dv.table(["日期", "完成度", "心情", "内容"], rows);
}
```


## 任务列表


## 记录

