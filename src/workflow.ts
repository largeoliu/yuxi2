import {
  actorName, addDays, applies, create, current, dateText, done, faculty, has,
  lookup, notify, record, roles, route, taskBy,
  type Actor, type Evidence, type Job, type Material, type Person, type Store,
} from "./model.ts";

export function restore(d: Store) {
  for (const m of d.meetings) m.by ??= taskBy(d, m.ids[0])?.events.at(-1)?.by;
  for (const t of d.jobs) {
    if (t.kind === "推荐信" && t.promise && t.stage === "待回复") t.stage = "已约定";
    if (t.kind === "答疑" && t.note && t.title === t.note.slice(0, 26)) t.title = "专业答疑";
    if (t.kind === "交接" && t.stage === "待补充" &&
      t.events.length && t.events.every((e) => ["保存交接草稿", "导入咨询档案"].includes(e.text))) {
      t.stage = "草稿";
      t.due = "";
    }
    if (t.follow && !t.lastContact)
      t.lastContact = t.events.find((e) => /联系|提醒|电话回复/.test(e.text))?.day;
  }
  return d;
}

export function followLimits(d: Store, t: Job, date: string) {
  const schools = lookup(d, t.sid).schools
    .filter((a) => current(a) && t.schools?.includes(a.name))
    .map((a) => ({
      label: a.name + (t.kind === "推荐信" ? "原件寄达" : "申请截止"),
      day: a.deadline,
    }));
  return [{ label: "内部计划", day: t.due }, ...schools].map((limit) => ({
    ...limit,
    late: limit.day && date > limit.day
      ? Math.round((Date.parse(date) - Date.parse(limit.day)) / 86400000) : 0,
  }));
}

export function firstContact(d: Store, p: Person, by: Actor, promises: string[]) {
  const actor = p.head ? "head" : "senior";
  const title = p.head ? "首次联系并确认学习目标" : "确认签约服务安排";
  const note = [
    p.assumption || p.target, p.service + (p.discipline ? " · " + p.discipline : ""),
    "服务期限 " + (p.serviceUntil || "待确认"),
    p.promise && "服务约定 · " + p.promise,
  ].filter(Boolean).join(" · ");
  const newTask = (title: string) => {
    const old = d.jobs.find((t) => t.sid === p.id && !done(t) && t.title === title);
    if (old) return old;
    const t = create(d, p.id, "任务", title, actor, "待处理", addDays(d.day, 1), {
      checker: p.head ? p.lead || "supervisor" : "admin", note, private: true,
    });
    route(d, t, by, actor, "待处理", "请建立执行计划", false);
    return t;
  };
  const first = newTask(title);
  promises.forEach(newTask);
  return first;
}

export const canInvite = (t: Job, by: Actor) =>
  has(by, "head", "senior", "supervisor") && by === t.actor && t.kind === "任务" &&
  !done(t) && !t.suspended && !["等学生回复", "待检查"].includes(t.stage);

export function invite(d: Store, source: Job, by: Actor, text: string, on: string) {
  if (!canInvite(source, by) || !text.trim() || on < d.day) return;
  const t = create(d, source.sid, "联系", "回复" + roles[by][1] + "的邀约", "student", "待回复", on, {
    checker: by, source: source.id, note: text, follow: { by, on }, lastContact: d.day,
  });
  source.stage = "等学生回复";
  source.lastContact = d.day;
  record(d, by, "已联系学生 · " + text + " · " + dateText(on) + "再跟进 · " + t.id, source);
  record(d, by, text, t, true);
  notify(d, by, "student", t.sid, text, t.id);
  return t;
}

export function answerInvite(d: Store, t: Job, text: string, by: Actor = "student") {
  if (t.kind !== "联系" || done(t) || !text.trim() || !t.source) return;
  const source = taskBy(d, t.source);
  const reply = (by === "student" ? "学生回复" : "电话回复") + " · " + text;
  t.answer = text;
  route(d, t, by, t.checker, "已完成", reply, by === "student");
  if (source.stage === "等学生回复") source.stage = "待处理";
  record(d, by, reply + " · " + t.id, source);
  notify(d, by, source.actor, source.sid, reply, source.id);
  return source;
}

export function review(d: Store, t: Job, text: string, file?: Evidence) {
  const version = t.versions.length;
  if (file) t.versions.push({ ...file, by: "teacher", day: d.day });
  (t.reviews ??= []).push({
    by: "teacher", day: d.day, text, version, revision: file ? version + 1 : undefined,
  });
  record(d, "teacher", "第 " + version + " 版意见 · " + text, t, true);
}

export function parseStudents(d: Store, input: string) {
  const seen = new Set<string>();
  const existing = new Set(d.people.map((p) => p.id.toUpperCase()));
  const fields = ["学生编号", "姓名", "学段方向"];
  return input.split(/\r?\n/).map((raw, index) => {
    const cells = raw.split(raw.includes("\t") ? "\t" : /[,，]/).map((v) => v.trim());
    const [id, name, target] = cells;
    const header = /^(学生)?编号$/.test(id) && /^(学生)?姓名$/.test(name) && /^学段[与及/]?方向$/.test(target);
    const errors: string[] = [];
    if (!header) {
      fields.forEach((label, i) => { if (!cells[i]) errors.push("缺少" + label); });
      if (cells.length > 3) errors.push("多出 " + (cells.length - 3) + " 列");
      if (id && existing.has(id.toUpperCase())) errors.push("库内编号重复");
      if (id && seen.has(id.toUpperCase())) errors.push("批内编号重复");
      if (!errors.length) seen.add(id.toUpperCase());
    }
    return { raw, line: index + 1, id, name, target, header, error: errors.join("、") };
  }).filter((row) => row.raw.trim());
}

export function classIssue(p: Person, discipline: string, date: string) {
  if (!p.active || p.ended || !p.service.includes("班课")) return "无有效班课服务";
  if (!p.discipline) return "班课科目待确认";
  if (p.discipline !== discipline) return "仅签约" + p.discipline;
  if (!p.serviceUntil) return "服务期限待确认";
  if (date > p.serviceUntil) return "服务已过期";
  return "";
}

export const requiredMaterials = (t: Job): Material[] =>
  t.course?.required || (t.stage === "已完成" ? ["课件"] : ["课件", "视频"]);
export const materialFile = (t: Job, kind: Material) =>
  t.versions.find((f) => (f.material || "课件") === kind);
export const classReady = (t: Job) =>
  requiredMaterials(t).every((kind) => !!materialFile(t, kind));
export const materialsOpen = (d: Store, p: Person) =>
  !!p.materialsUntil && d.day <= p.materialsUntil;

export function bookingConflicts(d: Store, ids: string[], slot: string, room: string, except?: string) {
  const issues = new Set<string>();
  if (!faculty(d).hours.includes(slot.slice(11))) issues.add("王老师未开放");
  for (const t of d.jobs) {
    if (t.stage === "已取消" || t.id === except || !t.course) continue;
    for (const c of [t.course.held, t.stage !== "申请改期" ? t.course : undefined]) {
      if (!c || c.slot !== slot) continue;
      if (c.teacher === roles.teacher[1]) issues.add(c.teacher);
      if (room !== "线上" && room === c.room) issues.add(room);
      for (const id of ids)
        if (applies(t, id)) issues.add(actorName(d, "student", id));
    }
  }
  return [...issues];
}
