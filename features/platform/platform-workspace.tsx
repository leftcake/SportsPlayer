"use client";
import { useState, useEffect } from "react";
import { Orbit, ArrowUpRight, ArrowRight, SunMoon } from "lucide-react";
import EquipmentIllustration from "../../components/sports/equipment-illustration";
import ProductPhoto from "../../components/sports/product-photo";
import GearLocker from "../../components/sports/gear-locker";
import {
  RacketBuilder,
  Questionnaire,
  Select,
  Summary,
} from "../../components/sports/racket-builder";
import { sports, sportById } from "../../lib/sports/registry";
import { metrics, products, createBuild, part } from "../../lib/sports/engine";
import { emptyStore, loadStore, addComparison } from "../../lib/sports/storage";
import type { GearBuild, SportId } from "../../lib/sports/domain";
import "./platform.css";
import { sportPath } from "../../lib/sports/routes";
import { refreshCatalog, offers } from "../../lib/catalog/client";
const nav = [
  ["lab", "首页"],
  ["sports", "装备配置器"],
  ["fit", "智能推荐"],
  ["library", "器材数据库"],
  ["versus", "配置对比"],
  ["locker", "我的装备"],
  ["care", "维护记录"],
];
const heroIds: SportId[] = ["badminton", "tennis", "bike", "tt"];
export default function PlatformWorkspace({
  initialView = "lab",
}: {
  initialView?: string;
}) {
  const [route, R] = useState(initialView),
    [store, U] = useState(emptyStore),
    [draft, B] = useState<GearBuild>(() => createBuild("badminton")),
    [hero, H] = useState(0),
    [paused, Pause] = useState(false),
    [category, K] = useState("全部"),
    [search, F] = useState(""),
    [limit, Limit] = useState(40),
    [msg, M] = useState(""),
    [dark, D] = useState(false);
  useEffect(() => {
    function change() {
      const hash = location.hash.slice(1);
      if (
        ["builder", "catalog", "recommend", "collection", "compare"].includes(
          hash,
        ) ||
        location.search.includes("build=")
      ) {
        location.replace(
          "/sports/table-tennis" + location.search + location.hash,
        );
        return;
      }
      R(hash || initialView);
      window.scrollTo(0, 0);
    }
    change();
    refreshCatalog().then(() => U(loadStore(localStorage))).catch(() => {});
    try {
      U(loadStore(localStorage));
      D(localStorage.getItem("pl.v1.dark") === "true");
    } catch {
      M("本地记录读取失败，请检查存储空间。");
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [initialView]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (
      paused ||
      route !== "lab" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const t = setInterval(() => H((h) => (h + 1) % 4), 5500);
    return () => clearInterval(t);
  }, [paused, route]);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => M(""), 4000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  function update(s: typeof store) {
    try {
      localStorage.setItem("pl.v2.gear", JSON.stringify(s));
      U(s);
      return true;
    } catch {
      M("本地存储空间不足，修改未保存。");
      return false;
    }
  }
  function go(r: string) {
    location.hash = r;
    R(r);
  }
  function edit(b: GearBuild) {
    if (b.legacy) {
      location.href =
        "/sports/table-tennis?build=" +
        encodeURIComponent(JSON.stringify(b.legacy)) +
        (b.id.startsWith("tt-")
          ? "&edit=" + encodeURIComponent(b.id.slice(3))
          : "") +
        "#builder";
      return;
    }
    B(b);
    go("sport/" + b.sportId);
  }
  function open(id: SportId) {
    location.href = sportPath(id) + (id === "tt" ? "#builder" : "");
  }
  function save(b: GearBuild) {
    if (b.legacy) {
      try {
        const old = JSON.parse(localStorage.getItem("pl.v1.saved") || "[]");
        const id = b.id.startsWith("tt-") ? b.id.slice(3) : crypto.randomUUID();
        localStorage.setItem(
          "pl.v1.saved",
          JSON.stringify([
            ...old.filter((x: { id: string }) => x.id !== id),
            { ...b.legacy, id, name: b.name },
          ]),
        );
        const refreshed = loadStore(localStorage);
        update({ ...store, builds: refreshed.builds });
        M("已保存至我的装备");
      } catch {
        M("本地存储失败");
      }
      return;
    }
    const item = { ...b, id: b.id || crypto.randomUUID() };
    if (
      update({
        ...store,
        builds: [item, ...store.builds.filter((x) => x.id !== item.id)],
      })
    )
      M("已保存至我的装备");
  }
  function compare(b: GearBuild) {
    try {
      if (update({ ...store, comparison: addComparison(store.comparison, b) }))
        M("已加入配置对比");
    } catch (e) {
      M((e as Error).message);
    }
  }
  const sport = sportById(route.split("/")[1] || "badminton"),
    featured = sportById(heroIds[hero]),
    isHome = route === "lab" || route === "home",
    b = draft.sportId === sport.id ? draft : createBuild(sport.id);
  function card(s: typeof sport) {
    return (
      <article className="sportcard" key={s.id}>
        <div className="miniart" style={{ color: s.color }}>
          <EquipmentIllustration id={s.id} />
        </div>
        <small>{s.equipment}</small>
        <h3>{s.name}</h3>
        <p>{s.description}</p>
        <button onClick={() => open(s.id)}>
          {s.available ? "开始配置" : "即将推出 · 查看样例"}{" "}
          <ArrowUpRight size={14} />
        </button>
      </article>
    );
  }
  const upcoming = Object.entries(store.locker)
    .flatMap(([id, v]) =>
      v.history
        .filter((h) => h.next)
        .map((h) => ({
          name: store.builds.find((x) => x.id === id)?.name,
          ...h,
        })),
    )
    .sort((a, b) => a.next.localeCompare(b.next));
  return (
    <>
      <header>
        <div className="bar">
          <a href="#lab" className="logo">
            <Orbit />
            PaddleLab
          </a>
          <nav>
            {nav.map(([r, n]) => (
              <a
                href={"#" + r}
                key={r}
                className={route === r ? "current" : ""}
              >
                {n}
              </a>
            ))}
          </nav>
          <button
            aria-label="切换主题"
            onClick={() => {
              D(!dark);
              localStorage.setItem("pl.v1.dark", JSON.stringify(!dark));
            }}
          >
            <SunMoon size={18} />
          </button>
        </div>
      </header>
      <main className="multi">
        {isHome ? (
          <>
            <div className="labhero">
              <div>
                <small className="eyebrow">
                  <i /> PADDLELAB　/　运动装备实验室
                </small>
                <h1>
                  找到真正适合你的
                  <br />
                  <em>运动装备</em>
                </h1>
                <p>
                  配置、比较并管理你的球拍、球线、整车和训练装备。每一项推荐，都说明为什么适合你。
                </p>
                <button className="primary" onClick={() => go("sports")}>
                  开始配置 <ArrowRight size={16} />
                </button>
                <button onClick={() => go("fit")}>选择我的运动</button>
              </div>
              <div className="showcase">
                <small>结构预览　/　{featured.equipment}</small>
                <EquipmentIllustration id={featured.id} />
                <div>
                  {heroIds.map((id, i) => (
                    <button
                      key={id}
                      className={hero === i ? "picked" : ""}
                      onClick={() => {
                        H(i);
                        Pause(true);
                      }}
                    >
                      {sportById(id).name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="heading">
              <div>
                <small className="eyebrow">SPORT STUDIO</small>
                <h2>热门运动配置器</h2>
              </div>
              <a href="#sports">全部运动 ↗</a>
            </div>
            <div className="sportsgrid">{sports.map(card)}</div>
            <h2>热门配置</h2>
            <div className="cards">
              {[
                "badminton",
                "tennis",
                "bike",
                "skate",
                "inline",
                "run",
                "golf",
                "football",
                "snow",
                "tt",
              ].map((s, i) => (
                <article key={s}>
                  <div className="miniart">
                    <EquipmentIllustration id={s as SportId} />
                  </div>
                  <small>{sportById(s).equipment}</small>
                  <h3>
                    {
                      {
                        badminton: "双打前场轻量拍",
                        tennis: "底线均衡训练拍",
                        bike: "公路与通勤整车",
                        skate: "街式板面与轮组",
                        inline: "城市刷街轮滑",
                        run: "日常训练跑鞋",
                        golf: "球杆与握把适配",
                        football: "人造草场球鞋",
                        snow: "全山地雪板适配",
                        tt: "弧圈快攻训练拍",
                      }[s]
                    }
                  </h3>
                  <button
                    onClick={() => {
                      if (!sportById(s).available) return open(s as SportId);
                      if (s === "tt") return open("tt");
                      const d = createBuild(s as SportId);
                      if (i === 0) {
                        d.settings["平衡点"] = "头轻";
                        d.settings["重量等级"] = "5U";
                      }
                      edit(d);
                    }}
                  >
                    查看搭配
                  </button>
                </article>
              ))}
            </div>
            <h2>最近保存的装备</h2>
            {store.builds.slice(0, 3).map((x) => (
              <button key={x.id} onClick={() => go("locker")}>
                {x.name}
              </button>
            ))}
            {!store.builds.length && <p>保存第一套配置后，可在这里找回。</p>}
            <div className="cards">
              <article>
                <h3>为什么要做装备适配？</h3>
                <p>
                  球拍的线材、整车的尺码、跑鞋的鞋楦都会改变运动体验。结合身体条件、使用场景与预算比较搭配。
                </p>
              </article>
              <article>
                <h3>记录装备的使用周期</h3>
                <p>
                  记录穿线、换胶与累计里程，下次打开装备柜即可查看维护日期。
                </p>
                <a href="#care">查看维护提醒 ↗</a>
              </article>
            </div>
          </>
        ) : (
          <>
            <small className="eyebrow">PADDLELAB　/　运动装备实验室</small>
            <h2>
              {route.startsWith("sport/")
                ? sport.name + " · " + sport.equipment
                : nav.find((x) => x[0] === route)?.[1]}
            </h2>
          </>
        )}
        {route === "sports" && (
          <div className="sportsgrid">{sports.map(card)}</div>
        )}
        {route.startsWith("sport/") &&
          (sport.available ? (
            <RacketBuilder b={b} set={B} save={save} compare={compare} />
          ) : (
            <div className="workbench">
              <div className="gearart">
                <EquipmentIllustration id={sport.id} />
              </div>
              <article>
                <small>配置器即将推出 · 已收录真实器材</small>
                <h3>{sport.description}</h3>
                {products
                  .filter((p) => p.sportId === sport.id)
                  .map((p) => (
                    <details key={p.id}>
                      <summary>
                        {p.brand} · {p.model}
                      </summary>
                      <ProductPhoto src={p.imageUrl!} name={p.model} />
                      {Object.entries(p.specifications).map(([k, v]) => (
                        <p key={k}>
                          {k} · {v ?? "暂无数据"}
                        </p>
                      ))}
                      <a href={p.sourceUrl!} target="_blank" rel="noreferrer">
                        官网规格来源 ↗
                      </a>
                    </details>
                  ))}
                <p>{sport.warning}</p>
                <button onClick={() => go("sports")}>返回运动选择</button>
              </article>
            </div>
          ))}
        {route === "fit" && (
          <Questionnaire edit={edit} save={save} compare={compare} />
        )}
        {route === "library" && (
          <>
            <p>
              已收录 {products.length}{" "}
              款真实器材。每款可查看官网规格、图片和来源；未公布字段显示“暂无数据”。
            </p>
            <p><a href="/admin">管理员数据维护</a></p>
            <div className="filters">
              {sports.map((s) => (
                <button key={s.id} onClick={() => K(s.name)}>
                  {s.name} · {products.filter((p) => p.sportId === s.id).length}
                </button>
              ))}
            </div>
            <div className="filters">
              <Select
                label="运动"
                value={category}
                choices={["全部", ...sports.map((s) => s.name)]}
                onChange={K}
              />
              <label>
                查找器材
                <input
                  value={search}
                  onChange={(e) => F(e.target.value)}
                  placeholder="品牌、型号或部件"
                />
              </label>
            </div>
            <div className="cards">
              {products
                .filter(
                  (p) =>
                    (category === "全部" ||
                      sportById(p.sportId).name === category) &&
                    (p.brand + p.model + p.categoryId)
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                )
                .slice(0, limit)
                .map((p) => (
                  <article key={p.id}>
                    {p.imageUrl ? <ProductPhoto src={p.imageUrl} name={p.model} /> : <div className="miniart">暂无产品图片</div>}
                    <small>
                      {sportById(p.sportId).name} / {p.categoryId}
                    </small>
                    <h3>{p.model}</h3>
                    <a href={"/equipment/" + encodeURIComponent(p.id)}>查看器材详情与报价 ↗</a>
                    <p>
                      {p.brand} · {offers.filter(o => o.equipmentId === p.id).length} 条商家报价
                    </p>
                    <small>
                      {p.dataSource} · {p.verificationStatus}
                    </small>
                    <p className="spec-summary">
                      {Object.entries(p.specifications)
                        .filter(
                          ([k, v]) =>
                            v !== null &&
                            ![
                              "Name",
                              "Code",
                              "Note",
                              "Model Number",
                              "Sport",
                            ].includes(k),
                        )
                        .slice(0, 3)
                        .map(([key, value]) => `${key} ${String(value)}`)
                        .join(" · ") || "暂无规格"}
                    </p>
                    <details>
                      <summary>全部规格与核验日期</summary>
                      {Object.entries(p.specifications).map(([k, v]) => (
                        <p key={k}>
                          {k} · {v ?? "暂无数据"}
                        </p>
                      ))}
                      <p>更新日期 · {p.lastUpdated || "待验证"}</p>
                    </details>
                    {p.sourceUrl && (
                      <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                        查看资料来源 ↗
                      </a>
                    )}
                  </article>
                ))}
            </div>
            {limit < products.length && <button onClick={() => Limit(limit + 40)}>显示更多</button>}
          </>
        )}
        {route === "versus" && (
          <>
            {!store.comparison.length ? (
              <article>对比栏为空，请从配置器或装备柜添加。</article>
            ) : (
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>{sportById(store.comparison[0].sportId).name}</th>
                      {store.comparison.map((b) => (
                        <th key={b.id}>
                          {b.name}
                          <button
                            onClick={() =>
                              update({
                                ...store,
                                comparison: store.comparison.filter(
                                  (x) => x.id !== b.id,
                                ),
                              })
                            }
                          >
                            移除
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(metrics(store.comparison[0])).map((k) => {
                      const values = store.comparison.map((b) => metrics(b)[k]);
                      return (
                        <tr
                          key={k}
                          className={
                            new Set(values).size > 1 ? "different" : ""
                          }
                        >
                          <th>
                            {k}
                            {new Set(values).size > 1 ? " · 差异" : ""}
                          </th>
                          {values.map((v, i) => (
                            <td key={i}>{v}</td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
        {(route === "locker" || route === "care") && (
          <>
            {route === "care" && (
              <article>
                <h3>本地提醒</h3>
                {upcoming.length ? (
                  upcoming.map((h) => (
                    <p key={h.id}>
                      {h.next} · {h.name} · {h.action}
                    </p>
                  ))
                ) : (
                  <p>暂无已设置的维护提醒。</p>
                )}
              </article>
            )}
            <GearLocker
              store={store}
              update={update}
              edit={edit}
              save={save}
              compare={compare}
              maintenance={route === "care"}
            />
          </>
        )}
      </main>
      <footer className="bottom">
        <div>
          <b>PaddleLab　运动装备实验室</b>
          <p>从球拍到整车，为你的打法与身体定制装备。</p>
        </div>
        <small>
          官网规格 · 来源可追溯
          <br />
          价格与重量为 System Estimate。适配建议需结合线下专业检查。
        </small>
      </footer>
      {msg && <aside role="status">{msg}</aside>}
    </>
  );
}
