import { useState } from "react";
import { materialsOpen } from "./workflow";
import {
  BookOpen,
  Check,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Users,
  CalendarDays,
  BriefcaseBusiness,
} from "lucide-react";
import {
  addDays,
  applies,
  create,
  current,
  dateText,
  done,
  has,
  lookup,
  notify,
  record,
  route,
  school,
  schoolNames,
  stopSchool,
  type Person,
  type School,
  type Job,
  type Evidence,
} from "./model";
import {
  useDesk,
  Tasks,
  Row,
  Heading,
  Seal,
  Primary,
  PersonRow,
  Pick,
  TextField,
  EvidenceRow,
  Avatar,
  DateField,
  FileField,
} from "./ui";

export function ContactCard() {
  const { r, sid, d, open } = useDesk();
  const p = lookup(d, sid);
  return (
    <section className="panel person">
      <Heading title={p.head ? "我的班主任" : "我的教务老师"} />
      <div className="who">
        <Avatar teacher />
        <div>
          <strong>{p.head ? "陈老师" : "林老师"}</strong>
          <small>有问题随时联系我</small>
        </div>
      </div>
      <button className="soft" onClick={() => open("联系", sid)}>
        <MessageCircle size={18} />
        联系老师
      </button>
      {r === "student" && (
        <button className="link" onClick={() => open("申请", sid)}>
          向小助手提问
        </button>
      )}
    </section>
  );
}
function schoolPhase(s: School, jobs: Job[]) {
  if (s.closed) return "本校申请已结项";
  if (s.result) return s.result;
  if (s.steps["受理"]) return "已受理";
  if (s.steps["网上提交"]) return "已提交，等待受理";
  if (s.choice !== "准备中") return s.choice;
  const list = jobs.filter(
    (t) => t.schools?.includes(s.name) && t.kind !== "报考意向",
  );
  if (list.length && list.every((t) => t.stage === "已完成"))
    return "材料已齐 · 尚未提交";
  return s.name === schoolNames[0] ? "申请进行中" : "材料准备中";
}
export function Schools({ p }: { p: Person }) {
  const { jobs, open } = useDesk();
  return (
    <>
      {p.schools.map((a) => (
        <button
          key={a.name}
          className="row school"
          onClick={() => open("院校", p.id, a.name)}
        >
          <Seal i={schoolNames.indexOf(a.name)} />
          <span className="grow">
            <strong>{a.name}</strong>
            <small>
              <i className={"dot d" + schoolNames.indexOf(a.name)} />
              {schoolPhase(
                a,
                jobs.filter((t) => t.sid === p.id),
              )}
            </small>
          </span>
          <span className="deadline">{dateText(a.deadline)}</span>
        </button>
      ))}
      {!p.schools.length && <p>还没有确定目标院校。</p>}
    </>
  );
}
export function StudentArea() {
  const { d, page, sid, jobs, open } = useDesk();
  const p = lookup(d, sid);
  const draft = jobs.find((t) => t.kind === "计划书");
  const materials = jobs.filter((j) =>
    ["计划书", "成绩", "推荐信", "收件"].includes(j.kind),
  );
  return (
    <div className="columns">
      <div className="stack">
        {page === "我的院校" ? (
          <>
            {p.schools.map((s) => (
              <section className="panel list" key={s.name}>
                <Heading
                  title={
                    <>
                      <Seal i={schoolNames.indexOf(s.name)} />
                      {s.name}
                    </>
                  }
                  action="申请详情"
                  click={() => open("院校", sid, s.name)}
                />
                <p>
                  {schoolPhase(s, jobs)} · 申请截止 {dateText(s.deadline)}
                </p>
                {current(s) && (
                  <Tasks
                    list={jobs.filter((j) => j.schools?.includes(s.name))}
                    empty="老师会通知你下一步。"
                  />
                )}
              </section>
            ))}
            {!p.schools.length && (
              <section className="panel">
                <p>目标待定，可以先和老师聊聊。</p>
              </section>
            )}
          </>
        ) : (
          <>
            <section className="panel list">
              <Heading title="申请材料" />
              <Tasks list={materials} />
            </section>
            {draft && (
              <section className="panel">
                <Heading
                  title="研究计划书 · 版本记录"
                  action="查看意见"
                  click={() => open("任务", draft.id)}
                />
                {draft.versions
                  .map((v, i) => <EvidenceRow key={i} index={i + 1} item={v} task={draft} />)
                  .reverse()}
              </section>
            )}
            {jobs
              .filter((t) => t.kind === "班课" && t.stage === "已完成")
              .map((t) => (
                <section className="panel" key={t.id}>
                  <Heading title={t.title + " · 课件"} />
                  {materialsOpen(d, p) ? t.versions.map((v, i) => (
                    <EvidenceRow key={i} item={v} />
                  )) : <small>资料开放期未确认或已结束，请联系教务核对。</small>}
                </section>
              ))}
          </>
        )}
      </div>
      <div className="stack side">
        <ContactCard />
      </div>
    </div>
  );
}
export function Roster() {
  const { people, jobs, open, r } = useDesk();
  const [q, Q] = useState(""),
    [filter, H] = useState("全部");
  const list = people.filter(
    (p) =>
      (p.name + p.target + p.id).includes(q.trim()) &&
      (filter === "全部" ||
        (filter === "待跟进"
          ? jobs.some((t) => t.sid === p.id && t.follow)
          : !p.head)),
  );
  return (
    <div className="columns">
      <section className="panel list">
        <Heading
          title="学生名单"
          count={list.length}
          action={r === "consult" ? "新建档案" : undefined}
          click={() => open("交接")}
        />
        <label className="search">
          <Search size={18} />
          <input
            placeholder="搜索姓名、学段或学生编号"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <div className="chips">
          {["全部", "待跟进", "未分配班主任"].map((a) => (
            <button
              key={a}
              className={a === filter ? "picked" : ""}
              onClick={() => H(a)}
            >
              {a}
            </button>
          ))}
        </div>
        {list.map((p) => (
          <PersonRow key={p.id} p={p} />
        ))}
        {!list.length && <p>没有匹配的学生，试试其他条件。</p>}
      </section>
      <div className="stack side">
        <section className="panel list">
          <Heading title="常用操作" />
          {r === "consult" ? (
            <Row icon={Plus} title="提交签约交接" click={() => open("交接")} />
          ) : (
            <>
              {r === "admin" ? (
                <Row
                  title="分配负责人"
                  icon={Users}
                  click={() => open("找人")}
                />
              ) : (
                <Row
                  title="布置任务"
                  icon={Plus}
                  click={() => open("布置任务")}
                />
              )}
              <Row
                title="会议督办"
                icon={CalendarDays}
                tone={2}
                click={() => open("会议")}
              />
            </>
          )}
          {has(r, "supervisor", "admin") && (
            <a
              download="学生名单.csv"
              href={
                "data:text/csv;charset=utf-8," +
                encodeURIComponent(
                  "\ufeff学生编号,姓名,目标\n" +
                    list
                      .map((p) =>
                        [p.id, p.name, p.target]
                          .map(
                            (v) =>
                              '"' +
                              (/^[=+@\-]/.test(v) ? "'" : "") +
                              v.replace(/"/g, '""') +
                              '"',
                          )
                          .join(","),
                      )
                      .join("\n"),
                )
              }
            >
              导出本次筛选结果
            </a>
          )}
        </section>
      </div>
    </div>
  );
}
export function FileCard({ p }: { p: Person }) {
  const { r, jobs, open, save, d, me } = useDesk();
  const [goal, G] = useState("");
  const list = jobs.filter((t) => applies(t, p.id) && t.kind !== "截止变更");
  const manage = has(r, "supervisor", "senior");
  const canPlan = manage && !/SGU [AB]/.test(p.service);
  const options = (
    p.namedSchools?.length ? p.namedSchools : schoolNames
  ).filter((n) => !p.schools.some((a) => a.name === n));
  return (
    <>
      <div className="summary">
        <strong>
          {p.name} · {p.target}
        </strong>
        <small>
          {p.id} · {p.service} {p.namedSchools?.join("、")}
        </small>
        <small>
          总负责人{" "}
          {p.lead === "supervisor" ? "李老师" : p.lead ? "林老师" : "待分配"} ·
          班主任 {p.head ? "陈老师" : "未分配"}
        </small>
        {p.assumption && <small>初步规划 · {p.assumption}</small>}
        {r !== "consult" && <small>已核验成绩 · {p.score || "暂无"}</small>}
      </div>
      {p.active && r !== "consult" && (
        <>
          <Heading title="申请进度" />
          <Schools p={p} />
          {canPlan && options.length > 0 && (
            <details className="history">
              <summary>新增目标院校</summary>
              <Pick
                label="候选院校"
                options={["选择院校", ...options]}
                value={goal}
                set={G}
              />
              <small>
                先请学生确认意向，沿用已有成绩和基础稿。资格和服务范围另行核对。
              </small>
              <Primary
                disabled={!options.includes(goal)}
                click={() =>
                  save("已发给学生确认", (s) => {
                    const i = schoolNames.indexOf(goal),
                      a = school(i, i === 0 ? s.deadline : undefined);
                    a.choice = "待确认";
                    lookup(s, p.id).schools.push(a);
                    for (const j of s.jobs)
                      if (
                        j.sid === p.id &&
                        ["计划书", "成绩"].includes(j.kind) &&
                        j.schools &&
                        !j.schools.includes(goal)
                      )
                        j.schools.push(goal);
                    const t = create(
                      s,
                      p.id,
                      "报考意向",
                      "确认是否报考" + goal,
                      "student",
                      "待决定",
                      addDays(d.day, 3),
                      { schools: [goal], checker: p.head ? "head" : "senior" },
                    );
                    route(s, t, me, "student", "待决定", "请确认是否准备报考");
                    return { role: "student", sid: p.id, job: t.id };
                  })
                }
              >
                推荐给学生
              </Primary>
            </details>
          )}
          <Heading
            title="学生事项"
            count={list.filter((t) => !done(t)).length}
          />
          <Tasks list={list.filter((t) => !done(t))} />
          <details className="history">
            <summary>已处理的事项</summary>
            <Tasks list={list.filter(done)} />
          </details>
          {has(r, "admin", "supervisor") && (
            <Row title="分配负责人和班主任" click={() => open("找人", p.id)} />
          )}
          {r !== "admin" && (
            <Row
              icon={Plus}
              title="布置任务"
              click={() => open("布置任务", p.id)}
            />
          )}
          {manage && (
            <Row
              icon={CalendarDays}
              title="安排一对一"
              click={() => open("预约", p.id)}
            />
          )}
          {(manage || r === "admin") && (
            <Row
              icon={BookOpen}
              title="查看课时明细"
              click={() => open("课时", p.id)}
            />
          )}
          {(r === "head" || (r === "senior" && !p.head)) && (
            <Row
              icon={Mail}
              title={"联系" + p.name}
              click={() => open("联系", p.id)}
            />
          )}
        </>
      )}
      {(!p.active || r === "consult") && <Tasks list={list} />}
      {r !== "head" && p.active && (
        <Row
          icon={BriefcaseBusiness}
          title="已购服务与变更"
          click={() => open("订单", p.id)}
        />
      )}
    </>
  );
}
const steps = [
  "资格核验",
  "正式送分",
  "缴费",
  "网上提交",
  "原件收件",
  "原件缺件",
  "寄出",
  "送达",
  "受理",
  "补件",
  "准考证",
  "实际应考",
  "签证与赴日",
];
export function SchoolCard({ p, a }: { p: Person; a: School }) {
  const { jobs, r, d, me, open, save } = useDesk();
  const allowed = has(r, "senior", "supervisor");
  const list = jobs.filter(
    (t) => t.sid === p.id && t.schools?.includes(a.name),
  );
  const [step, S] = useState(steps.find((n) => !a.steps[n]) || steps[0]);
  const [result, R] = useState("结果待问"),
    [text, T] = useState(""),
    [proof, E] = useState(""),
    [reason, W] = useState("");
  const submitted = !!a.steps["网上提交"];
  const needSubmit = ["受理", "补件"].includes(step) && !submitted;
  const canWrite = current(a) && allowed;
  const [due, D] = useState("");
  const [receipt, F] = useState<Evidence>();
  const [saved, setSaved] = useState("");
  const needDate = ["原件缺件", "补件"].includes(step);
  const receiptTask = list.find(
    (t) => t.evidenceFor === "网上提交" && !done(t),
  );
  const blocking =
    step === "寄出" &&
    (!a.steps["原件收件"] || (a.steps["原件缺件"] && !a.steps["原件补齐"]))
      ? "请先登记原件收件，并确认缺件已补齐。"
      : step === "送达" && !a.steps["寄出"]
        ? "请先登记寄出信息。"
        : step === "网上提交" && receiptTask
          ? "请先核对学生提交的回执。"
          : "";
  return (
    <>
      <div className="summary">
        <strong>
          {a.name} · {schoolPhase(a, list)}
        </strong>
        <small>{a.batch}</small>
        <small>
          申请截止 {a.deadline}（日本时间）
          {a.name === schoolNames[0] ? " · 原件须提前寄达" : ""}
        </small>
        <small>
          演示院校依据 · {a.deadline === "2027-01-05" ? "v2" : "v1"} ·
          未公布的日期待核实
        </small>
      </div>
      {current(a) && <Tasks list={list} empty="尚无学校专属事项" />}
      <Heading title="办理进度" />
      {Object.entries(a.steps).map(([k, v]) => (
        <div key={k} className="entry">
          <strong>
            <Check size={15} /> {k}
          </strong>
          <small>{v}</small>
        </div>
      ))}
      {!submitted && current(a) && (
        <p>尚未登记网上提交。材料齐全后，仍需按学校要求提交并保留回执。</p>
      )}
      {r === "student" &&
        current(a) &&
        !submitted &&
        !receiptTask &&
        a.choice !== "待确认" &&
        a.choice !== "再想想" && (
          <details className="history">
            <summary>已在学校网站提交？上传回执</summary>
            <FileField sample="申请回执" value={receipt} set={F} />
            <Primary
              disabled={!receipt}
              click={() =>
                save("回执已交给教务核对", (s) => {
                  const j = create(
                    s,
                    p.id,
                    "任务",
                    "核对" + a.name + "申请回执",
                    "senior",
                    "待检查",
                    s.day,
                    {
                      schools: [a.name],
                      evidenceFor: "网上提交",
                      checker: "senior",
                      versions: [receipt!],
                    },
                  );
                  route(s, j, "student", "senior", "待检查", "请核对申请回执");
                  return { role: "senior", sid: p.id, job: j.id };
                })
              }
            >
              提交回执
            </Primary>
          </details>
        )}
      {a.nextRound && <p>{a.nextRound}</p>}
      {canWrite && (
        <>
          <details className="history">
            <summary>登记申请、转寄与考试进度</summary>
            {saved && <p role="status" className="success">已保存{saved}，可继续办理。</p>}
            <Pick label="本次办理" options={steps} value={step} set={S} />
            {needSubmit && <p className="warning">请先登记网上提交回执。</p>}
            {blocking && <p className="warning">{blocking}</p>}
            {needDate && (
              <>
                <DateField label="补齐期限" value={due} set={D} min={d.day} />
                <small>保存后交给 {p.name}（{p.id}）补齐，由{me === "senior" ? "林老师" : "李老师"}核对。</small>
              </>
            )}
            <TextField
              label="依据、时间或凭证编号"
              value={text}
              set={T}
              hint="如，原件 2 份，物流单号 YX0125"
            />
            <Primary
              disabled={
                !text.trim() ||
                needSubmit ||
                !!a.steps[step] ||
                !!blocking ||
                (needDate && due < d.day)
              }
              click={() =>
                save("已记录" + step, (s) => {
                  const school = lookup(s, p.id).schools.find(
                    (x) => x.name === a.name,
                  )!;
                  school.steps[step] = text;
                  record(
                    s,
                    me,
                    p.name + " · " + a.name + " · " + step + " · " + text,
                  );
                  notify(s, me, "student", p.id, a.name + " · 已登记" + step);
                  if (needDate) {
                    const j = create(
                      s,
                      p.id,
                      "任务",
                      a.name + "补齐材料",
                      "student",
                      "待提交",
                      due,
                      {
                        schools: [a.name],
                        note: text,
                        checker: me,
                        evidenceFor:
                          step === "补件" ? "补件已核对" : "原件补齐",
                      },
                    );
                    route(s, j, me, "student", "待提交", "请按要求补交资料");
                    return { role: "student", sid: p.id, job: j.id };
                  }
                }, () => {
                  setSaved(step);
                  T("");
                  F(undefined);
                  D("");
                  S(steps.slice(steps.indexOf(step) + 1).find((v) => !a.steps[v]) || steps[0]);
                })
              }
            >
              {a.steps[step] ? "此项已登记" : "保存本次记录"}
            </Primary>
          </details>
          <details className="history">
            <summary>登记考试结果</summary>
            <Pick
              label="结果"
              options={[
                "结果待问",
                "缺考",
                "口述合格 · 待核验",
                "合格 · 已核验",
                "不合格 · 已核验",
              ]}
              value={result}
              set={R}
            />
            <TextField label="凭证或说明" value={proof} set={E} />
            <Primary
              disabled={result.includes("已核验") && !proof.trim()}
              click={() =>
                save("已记录本校结果，其他服务不变", (s) => {
                  const a2 = lookup(s, p.id).schools.find(
                    (x) => x.name === a.name,
                  )!;
                  a2.result = result;
                  a2.evidence = proof;
                  record(
                    s,
                    me,
                    p.name + " · " + a.name + " · " + result + " " + proof,
                  );
                  notify(s, me, "student", p.id, a.name + " · " + result);
                  const old = s.jobs.find(
                    (j) =>
                      j.sid === p.id &&
                      j.kind === "结项" &&
                      j.value === a.name &&
                      !done(j),
                  );
                  if (old) {
                    old.note = p.service + " · " + result + " · " + proof;
                    if (!result.includes("已核验"))
                      route(s, old, me, me, "已取消", "结果需重新核验", false);
                    return;
                  }
                  if (result.includes("已核验")) {
                    const next = p.lead || "supervisor";
                    const j = create(
                      s,
                      p.id,
                      "结项",
                      "核对" + a.name + "的后续服务",
                      next,
                      "待处理",
                      s.day,
                      {
                        private: true,
                        note: p.service + " · " + result + " · " + proof,
                        value: a.name,
                      },
                    );
                    return { role: next, sid: p.id, job: j.id };
                  }
                })
              }
            >
              保存结果
            </Primary>
          </details>
          {!submitted && (
            <details className="history">
              <summary>停止这所学校的准备</summary>
              <p>
                仅取消本校未完成的专属事项。其他学校共用的材料和历史记录继续保留。
              </p>
              <TextField label="停止原因" value={reason} set={W} />
              <Primary
                disabled={!reason.trim()}
                click={() =>
                  save("已停止本校申请，其他院校继续", (s) => {
                    const b = lookup(s, p.id).schools.find(
                      (x) => x.name === a.name,
                    )!;
                    stopSchool(s, lookup(s, p.id), b, me, reason);
                    record(s, me, p.name + " · 停止" + a.name + " · " + reason);
                  })
                }
              >
                确认停止本校准备
              </Primary>
            </details>
          )}
        </>
      )}
      {r === "student" && (
        <button className="soft" onClick={() => open("联系", p.id)}>
          联系老师
        </button>
      )}
    </>
  );
}
export function Question() {
  const { sid, save, d } = useDesk();
  const [text, T] = useState("");
  return (
    <>
      <TextField
        label="想问什么？"
        value={text}
        set={T}
        hint="例如，下节课的资料在哪里？"
      />
      <Primary
        disabled={!text.trim()}
        click={() =>
          save("已交给小助手", (s) => {
            const j = create(
              s,
              sid,
              "答疑",
              "专业答疑",
              "assistant",
              "待回复",
              addDays(d.day, 1),
              { note: text, assigned: ["assistant"] },
            );
            route(s, j, "student", "assistant", "待回复", "收到新问题");
            return { role: "assistant", sid, job: j.id };
          })
        }
      >
        发送问题
      </Primary>
    </>
  );
}
