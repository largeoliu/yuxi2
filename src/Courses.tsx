import { useState } from "react";
import { CalendarDays, Clock3, Plus, BookOpen } from "lucide-react";
import {
  dateText,
  disciplines,
  faculty,
  times,
  upcoming,
  type Material,
  addDays,
  slotText,
  taskBy,
  lookup,
  has,
  subjects,
  conflict,
  balance,
  create,
  record,
  route,
  settle,
  notify,
  done,
  type Job,
  type Evidence,
  type Person,
  type Store,
} from "./model";
import {
  useDesk,
  StudentPick,
  Heading,
  Pick,
  Row,
  DateField,
  Primary,
  TextField,
  FileField,
  EvidenceRow,
  Tasks,
} from "./ui";
import { useAction } from "./desk";
import {
  bookingConflicts, classIssue, classReady, materialFile, materialsOpen, requiredMaterials,
} from "./workflow";

export function Hours({ p }: { p: Person }) {
  const { d } = useDesk();
  const { free, used, booked } = balance(d, p);
  return (
    <>
      <div className="summary">
        <strong>还可预约 {free} 小时</strong>
        <small>
          购买 {p.hours} · 赠送 {p.gift} · 已使用 {used} · 预约占用 {booked}
        </small>
        <small>
          {p.expiry
            ? "有效期至 " +
              dateText(p.expiry) +
              "（" +
              p.expiry.slice(0, 4) +
              " 年）"
            : "有效期待确认"}{" "}
          · 预约仅占用，核对后再扣减
        </small>
      </div>
    </>
  );
}
export function Schedule() {
  const { d, r, open, sid, jobs } = useDesk();
  const mine = r === "student";
  const list = jobs
    .filter((t) => t.course)
    .sort((a, b) => a.course!.slot.localeCompare(b.course!.slot));
  const [day, S] = useState("");
  const active = list.filter(
    (t) => !done(t) && (!day || t.course!.slot.startsWith(day)),
  );
  const can = has(r, "senior", "supervisor");
  return (
    <div className="columns">
      <div className="stack">
        <section className="panel list">
          <Heading title="近期课程" count={active.length} />
          <div className="chips">
            <button className={!day ? "picked" : ""} onClick={() => S("")}>
              全部
            </button>
            {[
              ...new Set(
                list
                  .filter((t) => !done(t))
                  .map((t) => t.course!.slot.slice(0, 10)),
              ),
            ].map((s) => (
              <button
                key={s}
                className={day === s ? "picked" : ""}
                onClick={() => S(s)}
              >
                {dateText(s)}
              </button>
            ))}
          </div>
          <Tasks list={active} />
        </section>
        <section className="panel list">
          <Heading title="已结束的课程" />
          <Tasks
            list={list.filter(done)}
            empty="课后反馈和已核对的课次会保留在这里。"
          />
        </section>
      </div>
      <div className="stack side">
        <section className="panel list">
          {mine ? (
            <>
              <Heading title="我的课时" />
              <Hours p={lookup(d, sid)} />
              <Row
                title="查看课时明细"
                icon={Clock3}
                click={() => open("课时", sid)}
              />
            </>
          ) : can ? (
            <>
              <Heading title="安排课程" />
              <Row icon={Plus} title="安排一对一" click={() => open("预约")} />
              <Row
                title="开设班课"
                icon={BookOpen}
                tone={2}
                click={() => open("班课")}
              />
              <Row
                title="核对课时"
                icon={Clock3}
                tone={3}
                click={() => open("审核")}
              />
            </>
          ) : (
            <>
              <Heading title="课后待办" />
              <Tasks
                list={list.filter((t) => t.actor === "teacher" && !done(t) && !upcoming(d, t))}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
export function Ledger({ p }: { p: Person }) {
  const { d, jobs, r, open } = useDesk();
  return (
    <>
      <Hours p={p} />
      <p>期初已用 {p.initialUsed} 小时 · 本期核对 {balance(d, p).used - p.initialUsed} 小时</p>
      <Tasks list={jobs.filter((t) => t.sid === p.id && t.kind === "预约")} />
      {has(r, "senior", "supervisor") && (
        <button className="soft" onClick={() => open("预约", p.id)}>
          安排一对一
        </button>
      )}
      {r === "student" && (
        <button className="soft" onClick={() => open("联系", p.id)}>
          课时有疑问，联系老师
        </button>
      )}
      <small>{d.day} · 按当前已确认记录计算</small>
    </>
  );
}
export function Booking() {
  const { view, d, save, people, me, open } = useDesk();
  const cls = view.kind === "班课";
  const old = view.arg.startsWith("C-") ? taskBy(d, view.arg) : undefined;
  const choices = people.filter(
    (p) => p.active && !p.ended && (cls ? p.service.includes("班课") : true),
  );
  const [id, I] = useState(view.id || choices[0]?.id);
  const [checked, A] = useState<string[]>([]);
  const [discipline, G] = useState("经济学");
  const [required, setRequired] = useState<Material[]>(["课件", "视频"]);
  const teacher = faculty(d);
  const [subject, H] = useState(
    old?.course?.subject ||
      (cls ? "经济学基础班" : view.arg === "面试" ? subjects[1] : subjects[0]),
  );
  const [date, D] = useState(
    old?.course?.slot.slice(0, 10) ||
      (/^\d{4}-\d\d-\d\d$/.test(view.arg) ? view.arg : addDays(d.day, 3)),
  );
  const [room, R] = useState(old?.course?.room || "线上");
  const [hour, F] = useState(""),
    [reason, T] = useState(""),
    [preview, Q] = useState("");
  const eligible = choices.filter((p) => !classIssue(p, discipline, date));
  const selected = cls ? checked.filter((id) => eligible.some((p) => p.id === id)) : [id];
  const titleDiscipline = disciplines.find((s) => subject.includes(s)) ||
    (/算法|编程/.test(subject) ? "计算机" : "");
  const mismatch = cls && !!titleDiscipline && titleDiscipline !== discipline;
  const teacherMatch = teacher.disciplines.includes(discipline);
  const signature = JSON.stringify([subject, discipline, selected, date, hour, room, reason, required]);
  const request = preview === signature;
  const p = lookup(d, id);
  const restricted =
    !cls &&
    p.service.startsWith("SGU") &&
    (p.service.includes("A")
      ? !subject.includes("面试")
      : p.service.includes("B")
        ? subject !== subjects[0]
        : false);
  const held = old?.stage === "待上课" ? old.course : old?.course?.held;
  const available =
    cls ||
    (balance(d, p).free >= (held ? 0 : 1) &&
      !!p.expiry &&
      date <= p.expiry &&
      !restricted);
  const conflicts = (time: string) =>
    bookingConflicts(d, selected, date + "T" + time, room, old?.id);
  const issue = (time: string) => !!conflicts(time).length;
  const noTeacher = !cls && subject === subjects[3] && !teacher.disciplines.includes("计算机");
  const missing =
    !subject.trim() ? "请填写班课名称" :
    mismatch ? "班名与科目不符，请核对" :
    cls && !teacherMatch ? "暂无匹配讲师，请机构管理员核实师资方向" :
    !selected.length ? "请选择符合条件的学生" :
    !available ? "请核对学生的课时与权益" :
    date < d.day ? "请选择今天或之后的日期" :
    !hour || issue(hour) ? "请选择可用时段" :
    old && old.course!.slot === date + "T" + hour ? "请选择新的时间" :
    old && !reason.trim() ? "请填写改期原因" : "";
  const slot = date + "T" + hour;
  function reserve(s: Store) {
    const j = old
      ? taskBy(s, old.id)
      : create(
          s,
          selected[0],
          cls ? "班课" : "预约",
          cls ? subject : "确认一对一上课时间",
          cls ? "teacher" : "student",
          cls ? "待上课" : "待确认时间",
          date,
          { checker: "senior" },
        );
    if (old)
      record(
        s,
        me,
        "原时间 " + slotText(j.course!.slot) + " · " + reason,
        j,
        true,
      );
    j.course = {
      slot,
      held: held
        ? { slot: held.slot, teacher: held.teacher, room: held.room }
        : undefined,
      subject,
      room,
      teacher: "王老师",
      roster: cls ? selected : undefined,
      discipline: cls ? discipline : undefined,
      required: cls ? required : undefined,
    };
    j.due = date;
    j.assigned = ["teacher"];
    j.answer = "";
    j.note = "";
    if (cls)
      for (const key of selected) {
        lookup(s, key).enroll = true;
        notify(s, me, "student", key, "班课已安排 · " + subject, j.id);
      }
    route(
      s,
      j,
      me,
      cls ? "teacher" : "student",
      cls ? "待上课" : "待确认时间",
      "已安排 " + slotText(slot) + " · " + subject,
    );
    return {
      role: cls ? ("teacher" as const) : ("student" as const),
      sid: j.sid,
      job: j.id,
    };
  }
  return (
    <>
      {cls ? (
        <>
          <Pick label="班课科目" options={disciplines} value={discipline}
            set={(v) => {
              G(v);
              H(v + "基础班");
              A([]);
              F("");
            }} />
          <TextField single label="班课名称" value={subject} set={(v) => { H(v); A([]); }} />
          {mismatch && <p className="warning">班名涉及{titleDiscipline}，请先修改科目，再重新选人。</p>}
          <label>本次交付要求</label>
          <div className="chips">
            {(["课件", "视频"] as Material[]).map((k) =>
              <button key={k} aria-pressed={required.includes(k)} className={required.includes(k) ? "picked" : ""}
                onClick={() => setRequired(required.includes(k) ? required.filter((m) => m !== k) : [...required, k])}>
                {k} · {required.includes(k) ? "需交" : "无需"}
              </button>)}
          </div>
        </>
      ) : (
        <>
          {old ? (
            <strong>
              {p.name} · 原时间 {slotText(old.course!.slot)}
            </strong>
          ) : (
            <StudentPick list={choices} id={id} set={I} />
          )}
          <Hours p={p} />
          <Pick label="指导内容" options={subjects} value={subject} set={H} />
        </>
      )}
      {!available ? (
        <p className="warning">
          {restricted
            ? "本次课程超出签约服务范围。"
            : "课时不足、已过期或期限未确认。请先核对已购服务。"}
        </p>
      ) : null}
      <DateField
        label="上课日期（日本时间）"
        value={date}
        min={d.day}
        set={(s) => {
          D(s);
          A([]);
          F("");
        }}
      />
      {cls && <>
        <p>{teacherMatch ? "王老师 · 已匹配" + discipline : "王老师未授权该科目，请管理员核对"} · 可选 {eligible.length} 人</p>
        {!mismatch && teacherMatch && eligible.map((a) => (
          <button key={a.id} className={"option " + (checked.includes(a.id) ? "selected" : "")}
            aria-pressed={checked.includes(a.id)}
            onClick={() => A(checked.includes(a.id) ? checked.filter((i) => i !== a.id) : [...checked, a.id])}>
            {a.name} · {a.discipline} · {a.serviceUntil} 前 {checked.includes(a.id) ? "已选择" : "加入"}
          </button>
        ))}
        {choices.filter((a) => !eligible.includes(a)).map((a) => (
          <Row key={a.id} title={a.name + " · " + classIssue(a, discipline, date)}
            sub="暂不可加入 · 大教务核对订单" click={() => open("订单", a.id)} />
        ))}
        <small>更换科目、班名或日期后需重新选择学生。资料按合同开放期授权。</small>
      </>}
      {noTeacher ? (
        <>
          <p className="warning">
            机构内暂无计算机方向老师。可申请屿浠讲师，机构确认费用后才会安排。
          </p>
          <TextField
            label="需要的指导和可共享资料"
            value={reason}
            set={T}
            hint="只提供本次模拟所需的内容"
          />
          <Primary
            disabled={!reason.trim() || date < d.day || !available || !!old}
            click={() =>
              save("申请已交给机构管理员", (s) => {
                const j = create(
                  s,
                  id,
                  "委托",
                  subject,
                  "admin",
                  "待审批",
                  date,
                  { note: reason, checker: "senior" },
                );
                route(
                  s,
                  j,
                  me,
                  "admin",
                  "待审批",
                  "待确认专业、服务范围与费用",
                  false,
                );
                return { role: "admin", sid: id, job: j.id };
              })
            }
          >
            申请屿浠讲师
          </Primary>
          {old && <small>改期请保持原课程，外部支援从新预约发起。</small>}
        </>
      ) : (
        <>
          <Pick
            label={"授课方式 · 王老师（" + teacher.disciplines.join(" / ") + "）"}
            options={["线上", "教室 A"]}
            value={room}
            set={R}
          />
          <label>选择 1 小时时段</label>
          <div className="chips">
            {times.map((a) => (
              <button
                disabled={issue(a)}
                className={a === hour ? "picked" : ""}
                key={a}
                onClick={() => F(a)}
              >
                {a}
                {issue(a) ? " · 冲突" : ""}
              </button>
            ))}
          </div>
          {times.filter(issue).map((v) => <small className="urgent" key={v}>
            {v} · {conflicts(v).join("、")} · 无法安排
          </small>)}
          {old && <TextField label="改期原因" value={reason} set={T} />}
          <div className="submit-bar">
            {request ? (
              <p className="info">
                {cls ? selected.map((id) => lookup(d, id).name).join("、") + " · " + discipline : p.name} · {subject} ·{" "}
                {slotText(slot)}（日本时间） · {room} · 王老师
              </p>
            ) : <small aria-live="polite">{missing || "请核对学生、老师及时间，确认后才会发送"}</small>}
          <Primary disabled={!!missing}
            click={() => request
              ? save(cls ? "已发布课表" : "已请学生确认时间", reserve)
              : Q(signature)}
          >
            {request
              ? cls
                ? "确认发布课表"
                : "发送给" + p.name + "确认"
              : "核对预约信息"}
          </Primary>
          </div>
        </>
      )}
    </>
  );
}
export function CourseAction({ t }: { t: Job }) {
  const { d, r, open, save, sid } = useDesk();
  const { by, move } = useAction(t);
  const p = lookup(d, t.sid),
    c = t.course!,
    cls = t.kind === "班课";
  const [text, T] = useState(""),
    [work, W] = useState(""),
    [duration, H] = useState(String(c.actual || "")),
    [attendance, A] = useState("全勤");
  const [files, setFiles] = useState<Partial<Record<Material, Evidence>>>({});
  const [simulate, setSimulate] = useState(false);
  const future = upcoming(d, t);
  const required = requiredMaterials(t);
  const missing = cls ? required.filter((k) => !materialFile(t, k) && !files[k]) : [];
  const published = t.stage === "已完成";
  const access = r !== "student" || (published && materialsOpen(d, lookup(d, sid)));
  const [correct, C] = useState(false);
  const ok = +duration > 0 && +duration <= 12;
  const allowed = has(r, "senior", "supervisor");
  const free = balance(d, p).free;
  const confirmable =
    free >= (c.held ? 0 : 1) &&
    d.day <= c.slot.slice(0, 10) &&
    p.expiry >= c.slot.slice(0, 10) &&
    !conflict(d, p.id, c.slot, t.id, c.room);
  return (
    <>
      <small><CalendarDays size={17} /> {c.subject} · 计划时长 1 小时</small>
      {cls && r !== "student" && (
        <small>
          上课学生 · {c.roster?.map((id) => lookup(d, id).name).join("、")}
        </small>
      )}
      {cls && r !== "student" && <small>核验后按资料开放期授权 · {(c.roster || []).map((id) => {
        const a = lookup(d, id);
        return a.name + "（" + (a.materialsUntil || "开放期待确认") + "）";
      }).join("、")}</small>}
      {cls && required.map((k) => {
        const file = materialFile(t, k);
        return <div className="entry" key={k}>
          <strong>{k} · {published || file?.verified ? "已核验" : file ? "待检查" : t.stage === "待上课" ? "课后待交" : "待补传"}</strong>
          {file && access && <EvidenceRow item={file} />}
          {allowed && !published && file && !file.verified && (
            <button className="link" onClick={() => save(k + "已核验，暂未发布", (s) => {
              const j = taskBy(s, t.id);
              materialFile(j, k)!.verified = true;
              record(s, by, "核验" + k + " · " + file.name, j);
            }, () => {})}>单独核验{k}</button>
          )}
        </div>;
      })}
      {cls && published && !access && <small>资料开放期未确认或已结束，请联系教务核对。</small>}
      {!cls && (allowed || r === "student") && <Hours p={p} />}
      {c.held && (
        <p className="info">
          原时间 {slotText(c.held.slot)} 仍占用 1
          小时。新时间确认后自动替换，不重复占用。
        </p>
      )}
      {c.feedback && (r !== "student" || done(t)) && (
        <p>
          老师反馈 · {c.feedback}
          <br />
          {c.work && "作业 · " + c.work}
          {c.actual && "　实际上课 " + c.actual + " 小时"}
          {c.attendance && " · " + c.attendance}
        </p>
      )}
      {t.stage === "待确认时间" && r === "student" && (
        <>
          <small>
            {confirmable
              ? c.held
                ? "确认后改用新时间。"
                : "确认仅占用 1 小时，课后核对再扣减。"
              : "当前时段或权益有变化，请申请重新安排。"}
          </small>
          <Primary
            disabled={!confirmable}
            click={() =>
              move("teacher", "待上课", "学生已确认时间，等待上课", (j) => {
                j.due = c.slot.slice(0, 10);
              })
            }
          >
            确认上课时间
          </Primary>
          <button
            className="soft"
            onClick={() => move("senior", "申请改期", "学生申请调整时间")}
          >
            时间不合适，申请改期
          </button>
        </>
      )}
      {t.stage === "待上课" && !cls && r === "student" && (
        <details className="history">
          <summary>上课时间有变？申请改期</summary>
          <TextField
            label="原因和方便的时间"
            value={text}
            set={T}
            hint="如，和考试冲突，周五下午可以"
          />
          <small>由教务重新安排，新时间确认前原预约仍保留。</small>
          <Primary
            disabled={!text.trim()}
            click={() =>
              move("senior", "申请改期", "已向教务申请改期", (j) => {
                j.note = text;
              })
            }
          >
            申请改期
          </Primary>
        </details>
      )}
      {allowed &&
        !cls &&
        ["待确认时间", "待上课", "申请改期"].includes(t.stage) && (
          <>
            <Primary click={() => open("预约", p.id, t.id)}>
              重新安排时间
            </Primary>
            <details className="history">
              <summary>取消预约</summary>
              <TextField label="取消原因与处理依据" value={text} set={T} />
              <small>
                请先人工核实本次适用免扣规则。其他情况保留预约并交负责人处理。
              </small>
              <button
                disabled={!text.trim()}
                className="soft"
                onClick={() =>
                  move(by, "已取消", "人工确认免扣并取消 · " + text)
                }
              >
                确认免扣并取消
              </button>
            </details>
          </>
        )}
      {r === "teacher" && future && !simulate && (
        <>
          <p>课程尚未开始。请先核对安排，课后再填写反馈。</p>
          <button className="soft" onClick={() => setSimulate(true)}>演示专用 · 模拟下课</button>
        </>
      )}
      {r === "teacher" && (!future || simulate) && ["待上课", "待补课件", "待补资料"].includes(t.stage) && (
        <>
          {t.stage === "待上课" && (
            <>
              {cls ? (
                <Pick
                  label="考勤"
                  value={attendance}
                  set={A}
                  options={["全勤", "有人缺席（在反馈中注明）"]}
                />
              ) : (
                <TextField
                  single
                  label="实际上课时长（小时）"
                  value={duration}
                  set={H}
                />
              )}
              <TextField
                label="授课内容与反馈"
                value={text}
                set={T}
                hint="例如，已完成研究方法讲解，建议补充对照组"
              />
              <TextField single label="课后作业（选填）" value={work} set={W} />
            </>
          )}
          {cls && required.filter((k) => !materialFile(t, k)).map((k) => (
            <div key={k}>
              <label>{k} · {files[k] ? "已选择" : "待上传"}</label>
              <FileField sample={k} value={files[k]} set={(v) => setFiles({ ...files, [k]: { ...v, material: k } })} />
            </div>
          ))}
          <div className="submit-bar">
          <small>{future && "模拟下课 · "}
            {t.stage === "待上课" && !text.trim() ? "请填写授课内容与反馈" :
              !cls && !ok ? "请填写实际时长（0–12 小时，不含 0）" :
              missing.length ? "待补传 " + missing.join("、") + "，补齐后交林老师核对" : "提交后由林老师核对"}</small>
          <Primary
            disabled={t.stage === "待上课" ? !text.trim() || (!cls && !ok) : !Object.keys(files).length && !!missing.length}
            click={() =>
              move(
                missing.length ? "teacher" : "senior",
                cls ? (missing.length ? "待补资料" : "待检查") : "待核对课时",
                (future ? "模拟下课 · " : "") + (missing.length ? "已记录反馈，待补传" + missing.join("、") : "已交给教务核对"),
                (j) => {
                  if (text)
                    Object.assign(j.course!, {
                      actual: cls ? undefined : +duration,
                      work,
                      feedback: text,
                      attendance: cls ? attendance : undefined,
                    });
                  j.versions.push(...Object.values(files));
                },
              )
            }
          >
            {missing.length ? "保存并稍后补传" : "提交给教务核对"}
          </Primary>
          </div>
        </>
      )}
      {allowed && t.stage === "待检查" && cls && !classReady(t) && (
        <Primary click={() => move("teacher", "待补资料", "请补齐本课资料")}>退回补传</Primary>
      )}
      {allowed && t.stage === "待检查" && cls && classReady(t) && (
        <Primary
          click={() =>
            save("已发布给有权限的学生", (s) => {
              const j = taskBy(s, t.id);
              for (const k of required) {
                const file = materialFile(j, k)!;
                if (!file.verified) record(s, by, "核验" + k + " · " + file.name, j);
                file.verified = true;
              }
              route(s, j, by, by, "已完成", "课程资料和反馈已核验", false);
              for (const id of c.roster!)
                notify(s, by, "student", id, "课后反馈已发布，课程资料按合同开放。", j.id);
              return { role: "student", sid: c.roster![0], job: t.id };
            })
          }
        >
          核对并发布课程资料
        </Primary>
      )}
      {allowed && t.stage === "待核对课时" && (
        <>
          <p>
            释放 1 小时占用，实际使用 {c.actual} 小时，核对后可用{" "}
            {free + 1 - c.actual!} 小时。
          </p>
          {free + 1 < c.actual! && (
            <p className="warning">余额不足，请先核对时长或补充权益。</p>
          )}
          <Primary
            disabled={free + 1 < c.actual!}
            click={() =>
              save("已核对并写入课时记录", (s) => {
                settle(s, taskBy(s, t.id), by);
                return { role: "student", sid: t.sid, job: t.id };
              }, () => C(false))
            }
          >
            确认使用 {c.actual} 小时
          </Primary>
          <button
            className="soft"
            onClick={() =>
              move("teacher", "待上课", "请老师重新核对实际时长", (j) => {
                j.note = "教务退回，请核对时长和反馈。";
              })
            }
          >
            退回给老师核实
          </button>
        </>
      )}
      {allowed && !cls && t.stage === "已完成" && (
        <>
          <Row title="已核对 · 查看课时明细" sub={t.id + " · 本次使用 " + c.actual + " 小时"} click={() => open("课时", p.id)} />
          <button className="link" onClick={() => C(!correct)}>
            课时记错了？登记冲正
          </button>
          {correct && (
            <>
              <TextField label="实际时长" value={duration} set={H} single />
              <p className="info">本次 {c.actual} → {ok ? +duration : "待填写"} 小时 · 可约 {free} → {ok ? free + c.actual! - +duration : "待计算"} 小时</p>
              {ok && +duration > free + c.actual! && <small className="urgent">可用余额不足</small>}
              <TextField label="修正原因" value={text} set={T} />
              <Primary
                disabled={
                  !text.trim() ||
                  !ok ||
                  +duration === c.actual ||
                  +duration > free + c.actual!
                }
                click={() =>
                  save("已冲正并保留原记录", (s) => {
                    const j = taskBy(s, t.id);
                    record(
                      s,
                      by,
                      "冲正 −" +
                        c.actual +
                        " 小时，重新登记 " +
                        duration +
                        " 小时 · " +
                        text,
                      j,
                      true,
                    );
                    j.course!.actual = +duration;
                  })
                }
              >
                确认冲正
              </Primary>
            </>
          )}
        </>
      )}
    </>
  );
}
