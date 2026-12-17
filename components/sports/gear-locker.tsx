import { useState } from "react";
import { sportById } from "../../lib/sports/registry";
import { emptyMeta, type Store } from "../../lib/sports/storage";
import type { GearBuild, LockerData } from "../../lib/sports/domain";
import { Summary } from "./racket-builder";
type Props = {
  store: Store;
  update: (s: Store) => void;
  edit: (b: GearBuild) => void;
  save: (b: GearBuild) => void;
  compare: (b: GearBuild) => void;
  maintenance: boolean;
};
export default function GearLocker({
  store,
  update,
  edit,
  save,
  compare,
  maintenance,
}: Props) {
  const [selected, choose] = useState(""),
    [action, A] = useState(""),
    [date, D] = useState(new Date().toLocaleDateString("en-CA")),
    [next, N] = useState(""),
    [error, E] = useState("");
  const b = store.builds.find((x) => x.id === selected) || store.builds[0];
  if (!b) return <article>装备柜为空。先在配置器中保存一件装备。</article>;
  const meta = store.locker[b.id] || emptyMeta();
  const set = (patch: Partial<LockerData>) =>
    update({
      ...store,
      locker: { ...store.locker, [b.id]: { ...meta, ...patch } },
    });
  return (
    <div className="workbench">
      <section className="panel">
        <h3>已保存的装备</h3>
        {store.builds.map((x) => (
          <button
            key={x.id}
            className={x.id === b.id ? "picked" : ""}
            onClick={() => choose(x.id)}
          >
            {sportById(x.sportId).name} / {x.name}
          </button>
        ))}
      </section>
      <section className="panel">
        <h3>{b.name}</h3>
        {!maintenance && (
          <>
            <Summary b={b} />
            <button onClick={() => edit(b)}>编辑配置</button>
            <button
              onClick={() => save({ ...b, id: "", name: b.name + " 副本" })}
            >
              复制装备
            </button>
            <button onClick={() => compare(b)}>加入对比</button>
            <div className="formgrid">
              {(
                [
                  "purchase",
                  "price",
                  "actual",
                  "hours",
                  "distance",
                  "notes",
                ] as const
              ).map((k, i) => (
                <label key={k}>
                  {
                    [
                      "购买日期",
                      "购买价格 ¥",
                      "实测重量 g",
                      "使用时长 h",
                      "累计里程 km",
                      "使用感受",
                    ][i]
                  }
                  <input
                    type={i === 0 ? "date" : i === 5 ? "text" : "number"}
                    min="0"
                    value={meta[k]}
                    onChange={(e) => set({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <label>
              装备照片
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 1500000) {
                    E("请选择小于 1.5 MB 的照片");
                    return;
                  }
                  const r = new FileReader();
                  r.onload = () => {
                    set({ photo: String(r.result) });
                    E("");
                  };
                  r.readAsDataURL(f);
                }}
              />
            </label>
            {error && <p>{error}</p>}
            {meta.photo && (
              <img src={meta.photo} width="200" alt="已保存的装备照片" />
            )}
          </>
        )}
        <h3>维护与耗材</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!action.trim()) return;
            set({
              history: [
                { id: crypto.randomUUID(), date, action: action.trim(), next },
                ...meta.history,
              ],
            });
            A("");
            N("");
          }}
        >
          <label>
            维护项目
            <input
              value={action}
              required
              placeholder="例如：更换球线"
              onChange={(e) => A(e.target.value)}
            />
          </label>
          <label>
            维护 / 耗材更换日期
            <input
              required
              type="date"
              value={date}
              onChange={(e) => D(e.target.value)}
            />
          </label>
          <label>
            下次提醒日期
            <input
              type="date"
              min={date}
              value={next}
              onChange={(e) => N(e.target.value)}
            />
          </label>
          <button>记录维护</button>
        </form>
        {meta.history.map((h) => (
          <p key={h.id}>
            {h.date} · {h.action}
            {h.next && "　提醒 " + h.next}
          </p>
        ))}
        {!meta.history.length && <p>暂无维护记录</p>}
      </section>
    </div>
  );
}
