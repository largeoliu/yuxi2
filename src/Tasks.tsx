import { useState } from "react";
import {
  confirmProof,
  addDays,
  actorName,
  applies,
  canFollow,
  create,
  current,
  dateText,
  done,
  has,
  lookup,
  notify,
  promiseDate,
  record,
  remind,
  roles,
  route,
  taskBy,
  slotText,
  type Actor,
  type Job,
  type Evidence,
  type Stage,
} from "./model";
import {
  DateField,
  EvidenceRow,
  FileField,
  jobTitle,
  Pick,
  Primary,
  StudentPick,
  TextField,
  Timeline,
  useDesk,
  type Next,
  Row,
} from "./ui";
import { answerInvite, canInvite, followLimits, materialsOpen, review } from "./workflow";
import { CourseAction } from "./Courses";
import { BusinessAction } from "./Business";

import { useAction } from "./desk";
export function TaskDetail({ t }: { t: Job }) {
  const { d, r, open, sid, save, me } = useDesk();
  const mine = has(r, t.actor);
  const person = lookup(d, t.sid);
  const student = r === "student";
  const last = t.versions.at(-1);
  const contact = d.jobs.find((j) => j.source === t.id && !done(j));
  const [progress, setProgress] = useState("");
  const [nextCheck, setCheck] = useState(addDays(d.day, 1));
  const { by } = useAction(t);
  const schools = person.schools.filter(
    (s) => t.schools?.includes(s.name) && current(s),
  );
  const canContact = canFollow(r, t);
  const canAssign =
    !contact && has(r, "head", "supervisor", "senior") &&
    !done(t) &&
    !t.private &&
    !t.suspended &&
    ["任务", "推荐信", "成绩", "答疑", "计划书", "收件"].includes(t.kind);
  const owner = actorName(d, t.actor, t.sid);
  const message =
    student && mine
      ? [...d.messages]
          .reverse()
          .find(
            (m) =>
              m.job === t.id && m.to === "student" && m.body === t.reminder,
          )
      : null;
  const delivered = t.events.find((e) => e.by !== t.actor);
  const showRisk =
    !done(t) &&
    d.escalation > 0 &&
    !!t.due &&
    d.day >= addDays(t.due, d.escalation);
  const shown = !student || !t.course || t.stage === "已完成";
  return (
    <>
      <div className="summary">
        {t.course && <strong>上课 · {slotText(t.course.slot)}（日本时间） · {t.course.room} · {t.course.teacher}</strong>}
        <strong>
          {t.kind === "班课"
            ? "班课"
            : t.kind === "截止变更"
              ? "院校"
              : person.name}{" "}
          · {t.stage}
          {!done(t) && !mine ? " · 等" + owner + "处理" : ""}
        </strong>
        <small>
          {t.id}{" "}
          {t.due && (!t.course || t.stage === "待确认时间" || (!student && t.due !== t.course.slot.slice(0, 10)))
            ? " · " +
              (t.course ? t.stage === "待确认时间" ? "确认期限" : "内部处理日" : "内部到期") +
              " " +
              dateText(t.due)
            : ""}
          {t.due && !done(t) && d.day > t.due ? " · 已逾期" : ""}
        </small>
        {schools.map((s) => (
          <small key={s.name}>
            {s.name} · {dateText(s.deadline)}
            {t.kind === "推荐信" ? "前原件寄达" : "申请截止"}
          </small>
        ))}
        {!student && !has(r, "resource", "assistant") && (
          <small>
            {mine && t.actor === t.checker && delivered
              ? "提交人 " + actorName(d, delivered.by, t.sid)
              : "当前经办 " + owner}
            {t.stage === "待教务核对"
              ? " · 王老师已初审"
              : t.actor !== t.checker
                ? " · 检查人 " + roles[t.checker][1]
                : " · 负责核对"}
          </small>
        )}
        {t.checkOn && !student && <small>下次检查 {dateText(t.checkOn)} · {roles[t.checker][1]}</small>}
        {t.promise && (
          <small className={t.due && t.promise > t.due ? "urgent" : ""}>
            学生承诺 {dateText(t.promise)} 完成{" "}
            {t.due && t.promise > t.due &&
              " · 比原计划晚 " +
                Math.round(
                  (Date.parse(t.promise) - Date.parse(t.due)) / 86400000,
                ) +
                " 天"}
          </small>
        )}
        {!student && t.follow && (
          <small>
            下次跟进 {dateText(t.follow.on)} · {roles[t.follow.by][1]}
          </small>
        )}
      </div>
      {message && (
        <p className="info">
          {actorName(d, message.operator || message.from, t.sid)}的提醒 · {message.body}
        </p>
      )}
      {!student && canAssign && showRisk && (
        <p className="warning">
          已达到机构升级提醒时间，请核对是否需要统管协助。
        </p>
      )}
      {t.kind === "答疑" && (
        <>
          <strong>原问题</strong>
          <p>{t.note || t.title}</p>
          {!student && t.internalNote && <p className="info">内部转交说明 · {t.internalNote}</p>}
        </>
      )}
      {t.kind !== "答疑" && t.note &&
        t.note !== t.title &&
        t.note !== t.answer &&
        (!done(t) || t.private) &&
        !(
          t.kind === "计划书" &&
          (t.note === last?.text || t.stage === "待教务核对")
        ) && <p>{t.note}</p>}
      {t.answer &&
        shown &&
        (!done(t) || t.answer !== t.events[0]?.text) &&
        t.answer !== last?.text &&
        (!done(t) || t.kind !== "计划书") && <p className="info">{t.answer}</p>}
      {t.kind === "委托" && (
        <>
          {!student && <strong>机构授权资料</strong>}
          {!student && t.versions.filter((f) => f.by !== "resource").map((v, i) =>
            <EvidenceRow key={i} item={v} index={i + 1} />)}
          <strong>{r === "resource" ? "我的交付" : "模拟反馈"}</strong>
          {t.versions.filter((f) => f.by === "resource").map((v, i) =>
            <EvidenceRow key={i} item={v} index={i + 1} />)}
        </>
      )}
      {last && shown && !t.course && t.kind !== "委托" && (
        <EvidenceRow
          item={last}
          task={t}
          index={t.kind === "计划书" ? t.versions.length : undefined}
        />
      )}
      {t.versions.length > 1 && !t.course && t.kind !== "委托" && (
        <details className="history">
          <summary>查看以前的版本</summary>
          {t.versions.slice(0, -1).map((v, i) => (
            <EvidenceRow key={i} item={v} index={i + 1} task={t} />
          ))}
        </details>
      )}
      {!student && t.kind === "联系" && t.source && (
        <Row title="查看关联任务" sub={taskBy(d, t.source).title} click={() => open("任务", t.source)} />
      )}
      {contact && <Row title={"等" + person.name + "回复 · " + dateText(contact.follow?.on || contact.due) + "再跟进"}
        sub={contact.note} click={() => open("任务", contact.id)} />}
      {mine && t.kind === "任务" && !done(t) && !student && !t.suspended && (
        <>
          {canInvite(t, by) && <button className="soft" onClick={() => open("联系", t.sid, t.id)}>联系学生</button>}
          <details className="history">
            <summary>记进展</summary>
            <TextField label="内部进展" value={progress} set={setProgress} />
            <Primary disabled={!progress.trim()} click={() => save("进展已记录，任务继续办理", (s) => {
              record(s, by, "进展 · " + progress, taskBy(s, t.id));
            })}>保存进展</Primary>
          </details>
        </>
      )}
      {!mine && has(r, t.checker) && t.checkOn && !done(t) && !t.suspended && (
        <details className="history" open={t.checkOn <= d.day}>
          <summary>检查会议进展</summary>
          <TextField label={"给" + owner + "的检查意见"} value={progress} set={setProgress} />
          <DateField label="下次检查" value={nextCheck} set={setCheck} min={d.day} />
          <Primary disabled={!progress.trim() || nextCheck < d.day}
            click={() => save("已通知经办人，保留原执行承诺日", (s) => {
              const j = taskBy(s, t.id);
              j.checkOn = nextCheck;
              record(s, j.checker, "检查意见 · " + progress + " · 下次检查 " + nextCheck, j);
              notify(s, j.checker, j.actor, j.sid, j.title + " · " + progress, j.id);
              return { role: j.actor, sid: j.sid, job: j.id };
            })}>通知{owner}并安排复查</Primary>
        </details>
      )}
      {t.suspended ? (
        <>
          <p>{t.suspended}</p>
          {has(r, "supervisor", "senior") && (
            <Primary
              click={() =>
                save("已继续办理", (s) => {
                  const j = taskBy(s, t.id);
                  j.suspended = undefined;
                  record(s, me, "已继续办理", j, true);
                })
              }
            >
              继续办理
            </Primary>
          )}
        </>
      ) : t.course ? (
        <CourseAction t={t} />
      ) : done(t) ? (
        <p className="success">
          {t.events.find((e) => !student || e.student)?.text || t.stage}
        </p>
      ) : ["交接", "分配", "截止变更", "委托", "权益变更", "结项"].includes(
          t.kind,
        ) ? (
        <BusinessAction t={t} />
      ) : mine && !contact ? (
        <DoTask t={t} />
      ) : null}
      {canContact && (
        <>
          {t.promise && (
            <button className="soft" onClick={() => open("进度", t.id)}>
              安排下次跟进
            </button>
          )}
          <Primary click={() => open("提醒", t.id)}>提醒{owner}</Primary>
          <button className="soft" onClick={() => open("登记", t.id)}>
            登记电话回复
          </button>
        </>
      )}
      {canAssign && (
        <button className="link" onClick={() => open("转派", t.id)}>
          {t.kind === "任务"
            ? "调整分工与进度"
            : has(r, "supervisor")
              ? "暂停任务"
              : r === "head"
                ? "请统管协助"
                : "升级或暂停"}
        </button>
      )}
      {student &&
        !done(t) &&
        !mine &&
        t.stage === "待检查" &&
        t.kind !== "答疑" && (
          <button
            className="link"
            onClick={() =>
              save("已撤回，可重新提交", (s) => {
                const j = taskBy(s, t.id);
                j.answer = "";
                route(s, j, "student", "student", "待提交", "学生撤回提交");
              })
            }
          >
            撤回并重新提交
          </button>
        )}
      {student &&
        t.kind === "报考意向" &&
        t.stage === "已完成" &&
        person.schools.some(
          (a) =>
            a.name === t.schools?.[0] &&
            !a.closed &&
            !a.steps["网上提交"] &&
            a.choice !== "已停止",
        ) && (
          <button
            className="soft"
            onClick={() =>
              save("可以重新选择报考意向", (s) => {
                const j = taskBy(s, t.id);
                lookup(s, j.sid).schools.find(
                  (a) => a.name === j.schools![0],
                )!.choice = "待确认";
                route(s, j, "student", "student", "待决定", "重新选择报考意向");
              })
            }
          >
            修改报考意向
          </button>
        )}
      {student && (
        <button className="link" onClick={() => open("联系", sid)}>
          有疑问？联系老师
        </button>
      )}
      <Timeline t={t} />
    </>
  );
}
function DoTask({ t }: { t: Job }) {
  const { d, r, save } = useDesk();
  const { by, move } = useAction(t);
  const student = r === "student";
  const [text, set] = useState(""),
    [choice, pick] = useState(""),
    [date, setDate] = useState(addDays(d.day, 2));
  const [file, F] = useState<Evidence>();
  const [scores, V] = useState(["", "", "", ""]);
  const [exam, E] = useState("");
  const [note, N] = useState("");
  const p = lookup(d, t.sid);
  function submit(
    msg: string,
    next: Actor = t.checker,
    stage: Stage = "待检查",
    attachment = file,
  ) {
    move(next, stage, "已交给" + roles[next][1] + "处理", (j) => {
      j.answer = msg;
      if (j.kind === "计划书") j.note = "";
      j.promise = undefined;
      if (attachment) j.versions.push({ ...attachment, text: msg });
    });
  }
  if (t.previous && by === "supervisor")
    return (
      <>
        <TextField
          label="处理决定"
          value={text}
          set={set}
          hint="告诉原经办人如何继续"
        />
        <Primary
          disabled={!text.trim()}
          click={() =>
            move(t.previous!, "待处理", "已回复处理决定", (j) => {
              j.note = text;
              j.previous = undefined;
            })
          }
        >
          交回经办人
        </Primary>
      </>
    );
  if (t.stage === "等待帮助" || (t.stage === "暂缓" && !student)) {
    return (
      <>
        <TextField
          label="给学生的建议"
          value={text}
          set={set}
          hint="告诉学生下一步该怎么做"
        />
        <DateField label="下次跟进" value={date} set={setDate} min={d.day} />
        <Primary
          disabled={!text.trim() || date < d.day}
          click={() => {
            move(
              "student",
              t.kind === "报考意向" ? "待决定" : "待回复",
              "已回复学生 · " + text,
              (j) => {
                j.note = text;
                j.answer = "";
                j.proposed = date;
              },
            );
          }}
        >
          回复并请学生继续
        </Primary>
      </>
    );
  }
  if (t.stage === "待检查" || t.stage === "待教务核对") {
    const proof = t.kind === "计划书";
    return (
      <>
        <Primary
          click={() =>
            move(
              by,
              "已完成",
              proof
                ? "已核对第 " + t.versions.length + " 版最终稿"
                : t.kind === "成绩"
                  ? "成绩已核验，正式送分另行跟进"
                  : "已核对并完成",
              (j, s) => {
                if (j.kind === "成绩") lookup(s, j.sid).score = j.answer;
                confirmProof(s, j);
              },
            )
          }
        >
          {proof ? "确认这版为最终稿" : "核对通过"}
        </Primary>
        <details className="history">
          <summary>退回修改</summary>
          <TextField
            label="需要修改的地方"
            value={text}
            set={set}
            hint="例如，成绩单截图缺少姓名"
          />
          <DateField
            label="再次提交日期"
            value={date}
            set={setDate}
            min={d.day}
          />
          <Primary
            disabled={!text.trim() || date < d.day}
            click={() =>
              move(
                proof ? "teacher" : "student",
                proof ? "待专业反馈" : "待修改",
                "已退回 · " + text,
                (j) => {
                  j.note = text + " · 请在" + dateText(date) + "前重新提交";
                  j.answer = "";
                  j.due = date;
                },
              )
            }
          >
            退回给{proof ? "文书老师" : p.name}
          </Primary>
        </details>
      </>
    );
  }
  if (t.kind === "联系" && student)
    return (
      <>
        <TextField label="回复邀约" value={text} set={set} hint="确认时间或告诉老师其他方便的时间" />
        <Primary disabled={!text.trim()} click={() =>
          save("已回复老师，后续安排由老师跟进", (s) => {
            const source = answerInvite(s, taskBy(s, t.id), text);
            return { role: t.checker, sid: t.sid, job: source?.id };
          })
        }>发送回复</Primary>
      </>
    );
  if (t.kind === "答疑" && student)
    return (
      <>
        <TextField label="补充信息" value={text} set={set} />
        <Primary disabled={!text.trim()} click={() =>
          move(t.previous || "assistant", "待回复", "学生补充 · " + text, (j) => {
            j.answer = "补充信息 · " + text;
            j.previous = undefined;
          })
        }>补充并交回{roles[t.previous || "assistant"][1]}</Primary>
      </>
    );
  if (t.kind === "答疑" || t.kind === "收件") {
    const courses = d.jobs.filter((j) => j.course && applies(j, t.sid) && j.stage !== "已取消");
    return (
      <>
        {t.kind === "答疑" && by === "assistant" && (
          <details className="history">
            <summary>本次可查的课次与资料状态</summary>
            {courses.map((j) => <small key={j.id}>{slotText(j.course!.slot)} · {j.course!.subject} ·
              {j.stage === "已完成" && j.versions.length
                ? materialsOpen(d, p) ? "已发布" : "已核验，资料开放期需核实" : "暂无已发布资料"}</small>)}
            {!courses.length && <small>未找到关联课次，请学生补充日期。</small>}
          </details>
        )}
        <TextField
          label={t.kind === "收件" ? "原件清单与核对结果" : "回复内容"}
          value={text}
          set={set}
          hint="填写处理结果"
        />
        <Primary
          disabled={!text.trim()}
          click={() =>
            move(by, "已完成", text, (j) => {
              j.answer = text;
            })
          }
        >
          {t.kind === "收件" ? "确认收件并通知学生" : "回复学生并标为已解决"}
        </Primary>
        {t.kind === "答疑" && (
          <button className="soft" disabled={!text.trim()} onClick={() =>
            move("student", "待补充", "请补充 · " + text, (j) => {
              j.previous = by;
              j.answer = roles[by][1] + "请你补充 · " + text;
            })
          }>请学生补充</button>
        )}
        {by === "assistant" && t.kind === "答疑" && (
          <details className="history">
            <summary>转交专业老师</summary>
            <strong>将{p.name}的原问题转给王老师</strong>
            <p>{t.note || t.title}</p>
            <small>仅开放本问题、答疑记录和相关附件（{t.versions.length} 份）。王老师将直接回复学生。</small>
            <TextField label="内部转交说明（选填，学生不可见）" value={note} set={N} />
            <Primary click={() =>
              move("teacher", "待回复", "已转给王老师，等待回复", (j) => {
                j.internalNote = note;
              })
            }>确认转给王老师</Primary>
          </details>
        )}
      </>
    );
  }
  if (t.kind === "计划书" && t.stage === "待确认最终稿")
    return (
      <>
        <p>确认第 {t.versions.length} 版后，教务还会核对院校要求。</p>
        <Primary
          click={() =>
            move(
              "senior",
              "待教务核对",
              "学生已确认第 " + t.versions.length + " 版",
            )
          }
        >
          确认最终稿
        </Primary>
        <TextField label="还有需要调整的地方？" value={text} set={set} />
        <button
          disabled={!text.trim()}
          className="soft"
          onClick={() =>
            move("teacher", "待专业反馈", "学生提出修改", (j) => {
              j.answer = text;
            })
          }
        >
          请老师再修改
        </button>
      </>
    );
  if (t.kind === "计划书" && r === "teacher") {
    return (
      <>
        <TextField
          label="给学生的意见"
          value={text}
          set={set}
          hint="例如，研究方法已补全，请核对个人信息"
        />
        <FileField sample="修订稿" value={file} set={F} />
        <Primary
          click={() =>
            move("student", "待确认最终稿", "请学生核对最终稿", (j, s) => {
              review(s, j, text.trim() || "专业审核通过，请确认这份稿件。", file);
              j.answer = "";
              j.note = "请核对姓名与研究方向。";
            })
          }
        >
          通过并请学生确认
        </Primary>
        <DateField
          label="如需修改，再交日期"
          value={date}
          set={setDate}
          min={d.day}
        />
        <button
          className="soft"
          disabled={!text.trim() || date < d.day}
          onClick={() =>
            move("student", "待修改", "已退回 · " + text, (j, s) => {
              review(s, j, text, file);
              j.note = "请按专业意见修改后再提交。";
              j.due = date;
              j.answer = "";
            })
          }
        >
          退回修改
        </button>
      </>
    );
  }
  if (t.kind === "成绩" && student) {
    const ok =
      file &&
      exam &&
      exam <= d.day &&
      scores.every(
        (v) => v !== "" && Number.isInteger(+v) && +v >= 0 && +v <= 30,
      );
    const total = scores.reduce((s, i) => s + Number(i), 0);
    return (
      <>
        <FileField
          sample="成绩单"
          value={file}
          set={(f) => {
            F(f);
            V(f.file ? ["", "", "", ""] : ["27", "25", "25", "26"]);
            E(f.file ? "" : "2026-12-05");
          }}
        />
        {file && (
          <>
            <DateField label="考试日期" value={exam} set={E} max={d.day} />
            <p>
              {file.file ? "填写各项分数（0–30）" : "请核对示例分数"} · 总分{" "}
              {total}
            </p>
            <div className="scores">
              {["阅读", "听力", "口语", "写作"].map((s, i) => (
                <label key={s}>
                  {s}
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={scores[i]}
                    onChange={(e) =>
                      V(scores.map((v, a) => (i === a ? e.target.value : v)))
                    }
                  />
                </label>
              ))}
            </div>
          </>
        )}
        <small>文件只保存在本浏览器。演示请使用示例资料。</small>
        <div className="submit-bar">
        {!ok && <small className="urgent">{!file ? "请先上传成绩单或使用示例" : !exam || exam > d.day ? "请填写不晚于今天的考试日期" : "四项分数均须填写 0–30 的整数"}</small>}
        <Primary
          disabled={!ok}
          click={() =>
            submit(
              "托福 " +
                total +
                " 分 · " +
                exam +
                " · 阅读 " +
                scores[0] +
                "，听力 " +
                scores[1] +
                "，口语 " +
                scores[2] +
                "，写作 " +
                scores[3],
            )
          }
        >
          提交给老师
        </Primary>
        </div>
      </>
    );
  }
  if (t.kind === "报考意向" && student) {
    return (
      <>
        <p>这一步只记录意向。选定后，老师会核对申请条件和服务范围。</p>
        {["确认报考", "再想想", "暂不报考"].map((s) => (
          <button
            className={"option " + (s === choice ? "selected" : "")}
            key={s}
            onClick={() => pick(s)}
          >
            {s}
          </button>
        ))}
        {choice && choice !== "确认报考" && (
          <TextField label="原因（可选）" value={text} set={set} />
        )}
        <Primary
          disabled={!choice}
          click={() =>
            move(
              t.checker,
              choice === "再想想" ? "暂缓" : "已完成",
              "已记录意向 · " + choice,
              (j, s) => {
                j.answer = choice + " " + text;
                const a = lookup(s, j.sid).schools.find(
                  (x) => x.name === j.schools![0],
                )!;
                a.choice =
                  choice === "再想想"
                    ? choice
                    : choice === "确认报考"
                      ? "已确认报考"
                      : "暂不报考";
                if (choice !== "再想想")
                  notify(s, by, t.checker, j.sid, j.answer, j.id);
              },
            )
          }
        >
          提交意向
        </Primary>
      </>
    );
  }
  if (t.kind === "推荐信" && student) return <Letter t={t} />;
  if (t.kind === "计划书" && student)
    return (
      <>
        <FileField sample="研究计划书" value={file} set={F} />
        <TextField label="提交说明（选填）" value={text} set={set} />
        <div className="submit-bar">
        {!file && <small>请先上传研究计划书或使用示例稿。</small>}
        <Primary
          disabled={!file}
          click={() =>
            submit(
              text.trim() || "请老师核对第 " + (t.versions.length + 1) + " 版",
              "teacher",
              "待专业反馈",
            )
          }
        >
          提交第 {t.versions.length + 1} 版
        </Primary>
        </div>
      </>
    );
  return (
    <>
      <TextField
        label="完成情况"
        value={text}
        set={set}
        hint="告诉检查人你做了什么"
      />
      <FileField sample={t.evidenceFor || "附件"} value={file} set={F} />
      <Primary
        disabled={t.evidenceFor ? !file : !text.trim() && !file}
        click={() => submit(text || file!.name)}
      >
        提交给{roles[t.checker][1]}
      </Primary>
    </>
  );
}
function Letter({ t }: { t: Job }) {
  const { save, d } = useDesk();
  const { move } = useAction(t);
  const [choice, C] = useState(t.promise ? "已拿到推荐信" : ""),
    [date, D] = useState(t.promise || addDays(d.day, 5)),
    [text, T] = useState("");
  const [file, F] = useState<Evidence>();
  const late = choice === "约定完成日期",
    help = choice === "需要老师帮忙";
  return (
    <>
      {["已拿到推荐信", "约定完成日期", "需要老师帮忙"].map((s) => (
        <button
          key={s}
          className={"option " + (choice === s ? "selected" : "")}
          onClick={() => C(s)}
        >
          {t.promise && s === "约定完成日期" ? "调整约定日期" : s}
        </button>
      ))}
      {late ? (
        <>
          <DateField
            label="预计哪天能拿到？"
            value={date}
            set={D}
            min={d.day}
          />
          {date > t.due && (
            <p className="warning">
              晚于内部计划，老师会收到提示。学校的截止时间不变。
            </p>
          )}
        </>
      ) : help ? (
        <TextField label="遇到了什么困难？（选填）" value={text} set={T} />
      ) : (
        choice && <FileField sample="证明" value={file} set={F} />
      )}
      <Primary
        disabled={
          !choice || (late && date < d.day) || (!late && !help && !file)
        }
        click={() =>
          late
            ? save("已告知老师预计完成时间", (s) => {
                const j = taskBy(s, t.id);
                promiseDate(s, j, date);
                return { role: j.follow!.by, sid: j.sid, job: j.id };
              })
            : move(
                t.checker,
                help ? "等待帮助" : "待检查",
                help ? "老师会收到求助" : "已交给老师核对",
                (j) => {
                  j.answer = choice + " " + text;
                  if (file && !help) j.versions.push(file);
                  j.promise = undefined;
                },
              )
        }
      >
        {t.promise && !late && !help ? "上传推荐信" : "回复" + roles[t.checker][1]}
      </Primary>
    </>
  );
}
export function Follow({ t }: { t: Job }) {
  const { d, view, save } = useDesk();
  const { by } = useAction(t);
  const who = actorName(d, t.actor, t.sid);
  const phone = view.kind === "登记",
    schedule = view.kind === "进度";
  const [text, T] = useState(
    phone
      ? ""
      : who +
          (t.kind === "推荐信"
            ? "，教授的推荐信拿到了吗？如果还需要时间，请告诉我预计哪天能拿到。"
            : "，请在" +
              dateText(t.due) +
              "前完成「" +
              jobTitle(t) +
              "」，需要帮忙可以直接回复我。"),
  );
  const [date, D] = useState(d.interval ? addDays(d.day, d.interval) : "");
  const [promised, P] = useState(t.promise || "");
  const [reason, setReason] = useState("");
  const limits = followLimits(d, t, date);
  const exception = limits.some((l) => l.late > 0);
  const phoneInvite = phone && t.kind === "联系";
  return (
    <>
      <strong>
        {who} · {jobTitle(t)}
      </strong>
      <small>
        {t.sid} · {t.id}
        {t.promise && " · 承诺 " + dateText(t.promise)}
      </small>
      {!schedule && (
        <>
          <TextField
            label={phone ? "对方的回复" : "站内消息"}
            value={text}
            set={T}
          />
          {phone && !phoneInvite && (
            <DateField
              label="承诺日（未约定可留空）"
              value={promised}
              set={P}
            />
          )}
        </>
      )}
      {!phoneInvite && <>
      <DateField label="下次跟进日期" value={date} set={D} min={d.day} />
      <div className="chips">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            className={date === addDays(d.day, n) ? "picked" : ""}
            onClick={() => D(addDays(d.day, n))}
          >
            {n === 1 ? "明天" : n + " 天后"}
          </button>
        ))}
      </div>
      {limits.map(({ day, label, late }) => (
        <div key={label} className={late ? "warning" : "entry"}>
          {label} · {day || "待确认"}{late > 0 && " · 晚 " + late + " 天"}
          {late > 0 && day >= d.day && <button className="link" onClick={() => D(day)}>改到当天</button>}
        </div>
      ))}
      {exception && <TextField label="仍要延后跟进的原因（必填）" value={reason} set={setReason} />}
      <small>到时回到你的待办，原计划和学校截止时间保持不变。</small>
      </>}
      <div className="submit-bar">
      <Primary
        disabled={(!schedule && !text.trim()) || (!phoneInvite && (date < d.day || (exception && !reason.trim())))}
        click={() =>
          save(
            phoneInvite ? "已记录回复，原任务继续办理" : schedule
              ? "已安排下次跟进"
              : phone
                ? "已记录，下次跟进 " + dateText(date)
                : "已发送 · " + dateText(date) + "再跟进",
            (s) => {
              const j = taskBy(s, t.id);
              if (phoneInvite) {
                answerInvite(s, j, text, by);
                return;
              }
              if (exception) record(s, by, "例外跟进 " + date + " · " + reason, j);
              if (schedule) {
                j.follow = { by, on: date };
                record(s, by, "已安排 " + dateText(date) + " 再跟进", j);
              } else if (phone) {
                j.promise = promised;
                j.lastContact = s.day;
                if (j.kind === "推荐信") j.stage = promised ? "已约定" : "待回复";
                j.follow = { by, on: date };
                record(
                  s,
                  by,
                  "电话回复 · " + text + " · " + dateText(date) + "再跟进",
                  j,
                );
              } else {
                remind(s, j, by, date, text);
                return { role: j.actor, sid: j.sid, job: j.id };
              }
            },
          )
        }
      >
        {schedule ? "保存跟进日期" : phone ? "保存回复" : "发送给" + who}
      </Primary>
      </div>
    </>
  );
}
export function Transfer({ t }: { t: Job }) {
  const { save, d } = useDesk();
  const { by, move } = useAction(t);
  const [text, T] = useState("");
  const generic = t.kind === "任务";
  const [to, S] = useState("专业老师");
  return (
    <>
      <strong>
        {jobTitle(t)} · {actorName(d, t.actor, t.sid)}负责
      </strong>
      <TextField label="处理原因" value={text} set={T} />
      {generic && (
        <>
          <Pick
            label="新执行人"
            options={["专业老师", "小助手", "学生"]}
            value={to}
            set={S}
          />
          <Primary
            disabled={!text.trim()}
            click={() =>
              move(
                to === "学生"
                  ? "student"
                  : to === "小助手"
                    ? "assistant"
                    : "teacher",
                "待处理",
                "已转交 · " + text,
                (j) => {
                  j.note = text;
                },
              )
            }
          >
            确认转交
          </Primary>
        </>
      )}
      {by !== "supervisor" && (
        <button
          className="soft"
          disabled={!text.trim()}
          onClick={() =>
            move(
              "supervisor",
              "待处理",
              "请统管协助 · " + text,
              (j) => {
                j.previous = j.actor;
                j.note = text;
              },
              false,
            )
          }
        >
          请统管协助
        </button>
      )}
      {has(by, "supervisor", "senior") && (
        <button
          className="soft"
          disabled={!text.trim()}
          onClick={() =>
            save("任务已暂停", (s) => {
              const j = taskBy(s, t.id);
              j.suspended = "已暂停 · " + text;
              record(s, by, j.suspended, j, true);
            })
          }
        >
          暂停并保留记录
        </button>
      )}
    </>
  );
}
export function NewTask() {
  const { people, view, d, save, me, open, jobs } = useDesk();
  const list = people.filter((p) => p.active);
  const [id, I] = useState(view.id || list[0]?.id);
  const [title, T] = useState(view.arg.split("|")[0] || "");
  const [due, D] = useState(view.arg.split("|")[1] || addDays(d.day, 3));
  const [who, W] = useState("学生");
  const [kind, K] = useState("普通任务");
  const other = jobs.find(
    (t) =>
      !done(t) &&
      applies(t, id) &&
      title.trim() &&
      (t.title === title.trim() ||
        (t.kind === "成绩" && title.includes("成绩单"))),
  );
  if (!list.length) return <p>接收交接并分配学生后即可布置任务。</p>;
  return (
    <>
      <StudentPick list={list} id={id} set={I} />
      <TextField
        label="要做什么"
        single
        value={title}
        set={T}
        hint="例如，提交本周学习计划"
      />
      {other && (
        <Row
          title="已有相同任务，查看进展"
          sub={other.title}
          click={() => open("任务", other.id)}
        />
      )}
      <Pick
        label="由谁执行"
        value={who}
        set={W}
        options={["学生", "专业老师", "小助手"]}
      />
      {who === "小助手" && (
        <Pick
          label="办理事项"
          value={kind}
          set={K}
          options={["普通任务", "收件", "答疑"]}
        />
      )}
      <DateField label="完成日期" value={due} set={D} min={d.day} />
      <small>检查人 · {roles[me][1]}</small>
      <Primary
        disabled={!title.trim() || due < d.day || !!other}
        click={() =>
          save("已布置任务", (s) => {
            const role =
              who === "学生"
                ? "student"
                : who === "专业老师"
                  ? "teacher"
                  : "assistant";
            const j = create(
              s,
              id,
              who === "小助手" && kind !== "普通任务"
                ? (kind as "答疑" | "收件")
                : "任务",
              title,
              role,
              "待提交",
              due,
              { checker: me, assigned: [role], note: roles[me][1] + "布置" },
            );
            route(s, j, me, role, "待提交", "请在" + dateText(due) + "前完成");
            return { role, sid: id, job: j.id } as Next;
          })
        }
      >
        确认布置
      </Primary>
    </>
  );
}
