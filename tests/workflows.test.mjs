import test from "node:test";
import assert from "node:assert/strict";
import {
  dayName,
  setOperator,
  signedBy,
  faculty,
  seed,
  lookup,
  taskBy,
  create,
  notify,
  inbox,
  route,
  remind,
  canFollow,
  canSee,
  canPerson,
  balance,
  promiseDate,
  conflict,
  settle,
  stopSchool,
  record,
  confirmProof,
  closeProject,
} from "../src/model.ts";

import {
  answerInvite, bookingConflicts, classIssue, classReady, firstContact, followLimits,
  invite, materialFile, materialsOpen, parseStudents, restore, review,
} from "../src/workflow.ts";
import { answer, contextualQuery, exampleQuestions } from "../src/ask.ts";

const sid = "S-0001";
test("改期未确认前保留原占用，确认后释放原时段且余额不变", () => {
  const { s, student } = initial();
  const j = s.jobs.find(
    (x) => x.sid === sid && x.stage === "待上课" && x.kind === "预约",
  );
  const slot = j.course.slot;
  const before = balance(s, student);
  route(s, j, "student", "senior", "申请改期", "考试冲突");
  assert(conflict(s, "S-0002", slot));
  assert.deepEqual(balance(s, student), before);
  j.course.slot = "2026-12-24T16:00";
  route(s, j, "senior", "student", "待确认时间", "请确认新时间");
  assert(conflict(s, "S-0002", slot));
  assert(conflict(s, "S-0002", j.course.slot));
  assert.deepEqual(balance(s, student), before);
  route(s, j, "student", "teacher", "待上课", "确认改期");
  assert(!conflict(s, "S-0002", slot));
  assert.deepEqual(balance(s, student), before);
});
function initial() {
  const s = seed();
  const job = (kind) => s.jobs.find((t) => t.kind === kind && t.sid === sid);
  const inboxIds = (r) => inbox(s, r, sid).map((t) => t.id);
  return { s, job, inboxIds, student: lookup(s, sid) };
}
function deskFor(d, r) {
  return {
    d, r, queue: inbox(d, r, sid),
    people: d.people.filter((p) => canPerson(r, p)),
    jobs: d.jobs.filter((t) => canSee(t, r, sid, d)),
  };
}
test("问 AI · 课时按当前记录回答，追问能换人，越权姓名不沿用上一个人", () => {
  const { s, student } = initial();
  const head = deskFor(s, "head");
  const query = "小李还有多少课时？";
  student.hours += 2;
  const reply = answer(head, query, []);
  assert(reply.text.includes(balance(s, student).free + " 小时可用"));
  assert.equal(reply.links[0].id, sid);
  const ask = (text) => answer(head, contextualQuery(head.people, text, query), []);
  assert.equal(ask("那小林呢？").links[0].id, "S-0003");
  assert.deepEqual(ask("那小周呢？").links, []);
  assert.deepEqual(ask("那小周还有多少课时？").links, []);
  assert.equal(answer(deskFor(s, "dual"), "小周还有多少课时？", []).links[0].id, "S-0002");
  assert(!exampleQuestions(deskFor(s, "teacher")).some((q) => q.includes("小李")));
});
test("问 AI · 按演示日期查逾期，推荐信追问给出任务进度且不触发提醒", () => {
  const { s, job } = initial();
  const letter = job("推荐信");
  assert.deepEqual(answer(deskFor(s, "head"), "哪些已逾期？", []).links, []);
  s.day = "2026-12-17";
  const desk = deskFor(s, "head");
  const before = structuredClone(s);
  const pending = answer(desk, "哪些已逾期？", []).links;
  assert(pending.some((a) => a.id === letter.id));
  assert(pending.every((a) => desk.jobs.some((t) => t.id === a.id)));
  const q = contextualQuery(desk.people, "那他的推荐信呢？", "小李还有多少课时？");
  assert(q.includes(sid));
  const reply = answer(desk, q, [
    { kind: "学生", id: sid, title: "小李" },
    { kind: "任务", id: letter.id, title: letter.title },
  ]);
  assert(reply.text.includes(letter.stage));
  assert.equal(reply.links[0].id, letter.id);
  assert.deepEqual(s, before);
});
test("A05 · 提醒转为等待并按时返回，承诺不覆盖内部或官方节点", () => {
  const { s, job, inboxIds, student } = initial(),
    t = job("推荐信");
  assert(inboxIds("head").includes(t.id));
  remind(s, t, "head", "2026-12-14", "请更新进展");
  assert(!inboxIds("head").includes(t.id));
  assert(inboxIds("student").includes(t.id));
  assert.equal(s.messages.at(-1).job, t.id);
  s.day = "2026-12-14";
  assert(inboxIds("head").includes(t.id));
  promiseDate(s, t, "2026-12-18");
  assert.equal(t.promise, "2026-12-18");
  assert.equal(t.due, "2026-12-16");
  assert.equal(student.schools[0].deadline, "2027-01-10");
  route(s, t, "student", "head", "待检查", "已补交");
  assert.equal(t.follow, undefined);
  assert.equal(inboxIds("head").filter((i) => i === t.id).length, 1);
  assert.equal(canFollow("head", t), false);
  route(s, t, "head", "head", "已完成", "已核对");
  assert(!inboxIds("head").includes(t.id));
  assert.equal(t.events.length, 5);
});
test("A03 · 停止一校仅取消其未完成的独有事项", () => {
  const { s, job, student } = initial();
  const score = job("成绩");
  const submitted = create(s, sid, "任务", "已缴费", "head", "已完成", s.day, {
    schools: ["东京大学"],
  });
  stopSchool(s, student, student.schools[0], "supervisor", "学生变更目标");
  assert.equal(job("推荐信").stage, "已取消");
  assert.equal(score.stage, "待提交");
  assert.equal(job("计划书").stage, "待修改");
  assert.equal(submitted.stage, "已完成");
  assert.equal(s.jobs.filter((t) => t.id === score.id).length, 1);
});
test("A06 · 一节班课只对应一份课件，未入班的学生不获得访问权", () => {
  const { s, job } = initial();
  const c = job("班课");
  assert.equal(s.jobs.filter((x) => x.kind === "班课").length, 1);
  assert(canSee(c, "student", "S-0003", s));
  assert(!canSee(c, "student", "S-0002", s));
  route(s, c, "teacher", "teacher", "待补课件", "漏传视频");
  assert(inbox(s, "teacher", sid).includes(c));
  assert(!inbox(s, "senior", sid).includes(c));
});
test("A07 · 锁定时段、释放占用、只扣一次，超余额停止", () => {
  const { s, student } = initial();
  const t = s.jobs.find((t) => t.stage === "待确认时间");
  assert.equal(balance(s, student).free, 12);
  assert(conflict(s, "S-0002", t.course.slot));
  assert(!conflict(s, sid, t.course.slot, t.id));
  route(s, t, "student", "teacher", "待上课", "已确认");
  assert.deepEqual(balance(s, student), { free: 11, used: 16, booked: 3 });
  route(s, t, "teacher", "senior", "待核对课时", "已提交时长");
  t.course.actual = 14;
  assert(!settle(s, t, "senior"));
  t.course.actual = 1;
  assert(settle(s, t, "senior"));
  assert(!settle(s, t, "senior"));
  assert.deepEqual(balance(s, student), { free: 11, used: 17, booked: 2 });
});
test("A10 · 版本与专业反馈、学生确认、教务验收分开", () => {
  const { s, job, inboxIds } = initial(),
    t = job("计划书");
  const original = structuredClone(t.versions);
  t.versions.push({ by: "student", day: s.day, name: "第四版" });
  route(s, t, "student", "teacher", "待专业反馈", "提交");
  assert(inboxIds("teacher").includes(t.id));
  route(s, t, "teacher", "student", "待确认最终稿", "专业意见");
  assert(inboxIds("student").includes(t.id));
  route(s, t, "student", "senior", "待教务核对", "确认第4版");
  assert(inboxIds("senior").includes(t.id));
  assert(!inboxIds("student").includes(t.id));
  assert.deepEqual(t.versions.slice(0, 3), original);
  route(s, t, "senior", "senior", "已完成", "核对通过");
  assert.equal(taskBy(s, t.id).versions.length, 4);
});
test("A08 / A13 · 外部讲师仅能访问已确认且未结束的授权任务", () => {
  const { s } = initial(),
    t = s.jobs.find((x) => x.kind === "委托");
  assert.deepEqual(
    s.jobs.filter((j) => canSee(j, "resource", sid, s)),
    [t],
  );
  assert(!canPerson("teacher", s.people[0]));
  assert(!canPerson("head", s.people[1]));
  assert(!canPerson("assistant", s.people[0]));
  assert(!canSee(t, "student", sid, s));
  assert(!canSee(t, "student", t.sid, s));
  record(s, "admin", "采购金额", t, false, true);
  route(s, t, "resource", "senior", "待验收", "回传", false);
  assert(inbox(s, "senior", sid).includes(t));
  route(s, t, "senior", "senior", "已完成", "已核验");
  assert(!canSee(t, "resource", sid, s));
  assert(canSee(t, "student", t.sid, s));
});
test("A02 · 退回咨询、重交、接收引用同一学生编号", () => {
  const { s } = initial(),
    t = s.jobs.find((t) => t.kind === "交接");
  const p = lookup(s, t.sid);
  for (const [by, to, stage] of [
    ["consult", "supervisor", "待接收"],
    ["supervisor", "consult", "待补充"],
    ["consult", "supervisor", "待接收"],
  ]) {
    route(s, t, by, to, stage, "办理", false);
    assert(inbox(s, to, sid).includes(t));
    assert(!canSee(t, "student", t.sid, s));
    assert(!canSee(t, "head", t.sid, s));
  }
  assert.equal(lookup(s, t.sid), p);
  assert.equal(s.people.length, 4);
});
test("兼岗合并且去重，教务内部事项与学生、助手隔离", () => {
  const { s, inboxIds } = initial();
  const both = inboxIds("dual");
  assert.deepEqual(
    new Set(both),
    new Set([...inboxIds("supervisor"), ...inboxIds("senior")]),
  );
  assert.equal(both.length, new Set(both).size);
  const j = create(s, sid, "任务", "核对履约", "supervisor", "待处理", s.day, {
    private: true,
  });
  notify(s, "senior", "supervisor", sid, "请检查", j.id);
  for (const r of ["student", "assistant", "teacher", "resource", "consult"])
    assert(!canSee(j, r, sid, s));
  assert.equal(s.messages.at(-1).to, "supervisor");
});
test("A11 · 申请回执和补件单独核对，后来的材料不能覆盖旧回执", () => {
  const { s, student } = initial();
  const target = student.schools[0];
  const t = create(s, sid, "任务", "核对提交", "senior", "待检查", s.day, {
    schools: [target.name],
    evidenceFor: "网上提交",
  });
  confirmProof(s, t);
  assert.equal(target.steps["网上提交"], undefined);
  t.versions.push({ name: "回执", by: "student", day: s.day });
  confirmProof(s, t);
  const receipt = target.steps["网上提交"];
  assert(receipt.includes(t.id));
  t.evidenceFor = "补件已核对";
  t.versions.push({ name: "补件", by: "student", day: s.day });
  confirmProof(s, t);
  assert(target.steps["补件已核对"].includes("补件"));
  assert.equal(target.steps["网上提交"], receipt);
  stopSchool(s, student, target, "senior", "换校");
  assert.notEqual(target.choice, "已停止");
});
test("A16 · 未核验的结果不能结项，单校结束不影响其他学校和课程", () => {
  const { s, student, job } = initial(),
    a = student.schools[0];
  const t = create(s, sid, "结项", "结项", "supervisor", "待处理", s.day, {
    value: a.name,
  });
  const before = balance(s, student);
  a.result = "口述合格 · 待核验";
  assert(!closeProject(s, t, "supervisor", "待确认"));
  a.result = "合格 · 已核验";
  assert(closeProject(s, t, "supervisor", "已核对合同"));
  assert.equal(student.schools[1].closed, undefined);
  assert.equal(job("成绩").stage, "待提交");
  assert.equal(job("推荐信").stage, "已取消");
  assert.deepEqual(balance(s, student), before);
  assert(student.active);
});

test("F11 · 日本当地课次按日期计算星期，跨月跨年一致", () => {
  assert.equal(dayName("2026-12-16T19:00"), "星期三");
  assert.equal(dayName("2026-12-31T23:00"), "星期四");
  assert.equal(dayName("2027-01-01T00:00"), "星期五");
  assert.equal(dayName("2027-02-01"), "星期一");
});

test("F02 / F03 / F19 · 草稿不计到期，交接接收前不计入在读", () => {
  const { s } = initial();
  const p = s.people.find((p) => !p.active);
  const j = create(s, p.id, "交接", "草稿", "consult", "草稿", "", { private: true });
  assert(!inbox(s, "consult", sid).includes(j));
  assert(!canSee(j, "supervisor", sid, s));
  route(s, j, "consult", "supervisor", "待接收", "请接收", false);
  assert(inbox(s, "supervisor", sid).includes(j));
  assert(!canPerson("supervisor", p));
  p.active = true;
  route(s, j, "supervisor", "supervisor", "已完成", "已接收", false);
  assert(!inbox(s, "supervisor", sid).includes(j));
  assert(canPerson("supervisor", p));
});

test("F04 / F07 · 推荐信已约定，逾期天数分别对照原计划和有效院校", () => {
  const { s, job } = initial();
  const t = job("推荐信");
  promiseDate(s, t, "2026-12-18");
  assert.equal(t.stage, "已约定");
  assert.equal(t.due, "2026-12-16");
  assert.equal(t.follow.on, s.day);
  assert.deepEqual(followLimits(s, t, "2027-01-11").map((x) => x.late), [26, 1]);
  assert.deepEqual(followLimits(s, t, "2026-12-16").map((x) => x.late), [0, 0]);
  t.stage = "待回复";
  restore(s);
  assert.equal(t.stage, "已约定");
  assert.equal(inbox(s, "student", sid).filter((a) => a.id === t.id).length, 1);
});

test("F05 / F06 · 约定转单去重，学生只能看到邀约，回复后仍需提交测评结果", () => {
  const { s, student } = initial();
  student.promise = "入班测评";
  student.paid = "已结清";
  const first = firstContact(s, student, "supervisor", [student.promise, student.promise]);
  assert.match(first.note, /入班测评/);
  assert.doesNotMatch(first.note, /已结清/);
  const tasks = s.jobs.filter((t) => t.title === "入班测评");
  assert.equal(tasks.length, 1);
  const source = tasks[0];
  const t = invite(s, source, "head", "明早十点可以吗", "2026-12-14");
  assert.equal(invite(s, source, "head", "重复邀约", s.day), undefined);
  assert.equal(t.source, source.id);
  assert.equal(t.follow.on, "2026-12-14");
  assert(!canSee(source, "student", sid, s));
  assert(!canSee(t, "student", "S-0002", s));
  assert(inbox(s, "student", sid).includes(t));
  assert(!inbox(s, "head", sid).includes(source));
  s.day = "2026-12-14";
  assert(inbox(s, "head", sid).includes(t));
  assert.equal(answerInvite(s, t, "可以参加"), source);
  assert.equal(source.stage, "待处理");
  assert(inbox(s, "head", sid).includes(source));
  assert(!inbox(s, "student", sid).includes(t));
  assert.equal(t.follow, undefined);
  assert.match(source.events[0].text, /可以参加/);
  assert.equal(answerInvite(s, t, "重复回复"), undefined);
});

test("F09 / F27 · 科目与期限必须明确，冲突只列出实际占用者", () => {
  const { s, student } = initial();
  const day = "2026-12-19";
  assert.equal(classIssue(student, "经济学", day), "");
  assert(classIssue(student, "计算机", day));
  assert(classIssue({ ...student, discipline: undefined }, "经济学", day));
  assert(classIssue({ ...student, serviceUntil: "" }, "经济学", day));
  assert(classIssue(student, "经济学", "2028-01-01"));
  assert.deepEqual(bookingConflicts(s, [sid], day + "T14:00", "线上"), ["王老师", "小李"]);
  assert.deepEqual(bookingConflicts(s, ["S-0002"], day + "T14:00", "线上"), ["王老师"]);
  assert.deepEqual(bookingConflicts(s, [sid], day + "T16:00", "线上"), []);
  s.faculty = { ...faculty(s), hours: ["10:00"] };
  assert.deepEqual(bookingConflicts(s, [sid], day + "T16:00", "线上"), ["王老师未开放"]);
});

test("F12 / F13 · 审稿优先于未来课，文字、修订附件和再次退回保留各自署名", () => {
  const { s, job } = initial();
  const t = job("计划书");
  t.versions.push({ by: "student", name: "原稿", text: "学生原文", day: s.day });
  const originals = structuredClone(t.versions);
  route(s, t, "student", "teacher", "待专业反馈", "提交第 4 版");
  assert.equal(inbox(s, "teacher", sid)[0].id, t.id);
  review(s, t, "意见一");
  assert.deepEqual(t.versions, originals);
  review(s, t, "意见二", { name: "修订稿", by: "teacher", day: s.day });
  review(s, t, "退回意见");
  assert.deepEqual(t.versions.slice(0, 4), originals);
  assert.equal(t.versions[4].by, "teacher");
  assert.deepEqual(t.reviews.slice(-3).map((v) => v.version), [4, 4, 5]);
  assert.equal(t.reviews.at(-2).revision, 5);
  assert(t.reviews.every((v) => v.by === "teacher"));
  assert.match(t.events[0].text, /退回意见/);
});

test("F15 · 导入跳过表头，区分缺列、多列、批内及库内重复，重导幂等", () => {
  const { s } = initial();
  const raw = ["学生编号\t姓名\t学段方向", "S-0811,小魏,学部", "S-0811,小吴,本科",
    "S-0001,小李,大学院", "S-0812,,文科", "S-0813,小钱,学部,备注", "\t小林\t大学院"].join("\n");
  const rows = parseStudents(s, raw);
  assert(rows[0].header);
  assert.deepEqual(rows.slice(1).map((a) => a.error), ["", "批内编号重复", "库内编号重复", "缺少姓名", "多出 1 列", "缺少学生编号"]);
  s.people.push({ id: "S-0811" });
  assert.equal(parseStudents(s, raw).filter((a) => !a.header && !a.error).length, 0);
});

test("F17 · 李老师以大教务身份验收，任务、总记录与消息保留实际经办人", () => {
  const { s } = initial();
  const t = s.jobs.find((a) => a.kind === "委托");
  route(s, t, "resource", "senior", "待验收", "回传", false);
  setOperator(s, "dual");
  route(s, t, "senior", "senior", "已完成", "验收");
  for (const e of [s.log[0], t.events[0]]) {
    assert.equal(e.owner, "senior");
    assert.equal(e.by, "senior");
    assert.equal(signedBy(s, e, t.sid), "李老师（以大教务身份）");
  }
  assert.equal(s.messages.at(-1).operator, "dual");
  const next = structuredClone(s);
  record(next, "senior", "另一次操作");
  assert.equal(signedBy(next, next.log[0], sid), "林老师");
});

test("F31 · 班课视频和课件分别核对，资料到期后限制访问", () => {
  const { s, job, student } = initial();
  const t = job("班课");
  assert(!classReady(t));
  t.versions.push({ name: "讲义", material: "课件" });
  assert(!classReady(t));
  assert(!materialFile(t, "视频"));
  t.versions.push({ name: "录像", material: "视频" });
  assert(classReady(t));
  assert(materialsOpen(s, student));
  s.day = "2028-01-01";
  assert(!materialsOpen(s, student));
});
