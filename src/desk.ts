import { createContext, useContext } from "react";
import {
  taskBy,
  route,
  done,
  type Role,
  type Actor,
  type Person,
  type Job,
  type Store,
  type Stage,
} from "./model";
export type Page =
  | "工作台"
  | "我的待办"
  | "整体看板"
  | "日历视图"
  | "我的学生"
  | "跟进记录"
  | "全部操作"
  | "我的任务"
  | "我的院校"
  | "我的课程"
  | "我的材料"
  | "学生名单"
  | "我的课表"
  | "签约交接"
  | "授权任务"
  | "委托订单"
  | "机构管理"
  | "待核对"
  | "会议督办";
export type KindView =
  | "角色"
  | "问 AI"
  | "日程"
  | "个人中心"
  | "重置演示"
  | "消息"
  | "联系"
  | "任务"
  | "学生"
  | "院校"
  | "全部任务"
  | "布置任务"
  | "提醒"
  | "登记"
  | "转派"
  | "预约"
  | "课时"
  | "记录"
  | "交接"
  | "会议"
  | "名单"
  | "配置"
  | "资源"
  | "导入"
  | "班课"
  | "变更"
  | "进度"
  | "帮助"
  | "找人"
  | "申请"
  | "模拟时间"
  | "订单"
  | "审核"
  | "接力";
export type View = { kind: KindView; id: string; arg: string };
export type Open = (kind: KindView, id?: string, arg?: string) => void;
export type Next = { role: Role; sid: string; job?: string };
export type Commit = (
  msg: string,
  change: (state: Store) => Next | void,
  stay?: () => void,
) => void;
export const Desk = createContext<{
  d: Store;
  r: Role;
  sid: string;
  me: Actor;
  name: string;
  page: Page;
  people: Person[];
  meetingIds?: string[];
  setMeetingIds: (ids?: string[]) => void;
  jobs: Job[];
  queue: Job[];
  view: View;
  next?: Next;
  open: Open;
  back: () => void;
  close: () => void;
  nav: (p: Page) => void;
  changeRole: (r: Role, sid?: string, job?: string) => void;
  save: Commit;
  reset: () => void;
}>(null!);
export const useDesk = () => useContext(Desk);
export function useAction(t: Job) {
  const { save, r } = useDesk();
  const by: Actor =
    r === "dual"
      ? t.actor === "senior" || (t.actor !== "supervisor" && t.follow?.by === "senior")
        ? "senior"
        : "supervisor"
      : r;
  function move(
    next: Actor,
    stage: Stage,
    msg: string,
    edit?: (j: Job, s: Store) => void,
    share = true,
  ) {
    save(msg, (s) => {
      const j = taskBy(s, t.id);
      edit?.(j, s);
      route(s, j, by, next, stage, msg, share);
      if (j.actor === "student" && j.proposed) {
        j.follow = { by, on: j.proposed };
        j.proposed = undefined;
      }
      if (!done(j) && next !== by) return { role: next, sid: j.sid, job: j.id };
      if (done(j) && share && !j.private && by !== "student")
        return { role: "student", sid: j.sid, job: j.id };
    });
  }
  return { by, move };
}
