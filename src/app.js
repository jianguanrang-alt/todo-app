/* 今日清单 · 待办与习惯打卡
 * 数据优先写入 Tiana SQLite（浏览器直连、账号鉴权），不可用时自动降级为本地保存。
 */
import { createTianaFetch } from '@tianacloud/serverless';

/* ---------------- 通用工具 ---------------- */
const $ = (sel, el = document) => el.querySelector(sel);
const el = (tag, cls) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
};
const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
function dayKey(d = new Date()) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function parseDay(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function shiftDay(s, delta) {
  const d = parseDay(s);
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
function humanDate(s) {
  const d = parseDay(s);
  return d.getMonth() + 1 + '月' + d.getDate() + '日 ' + WEEK[d.getDay()];
}
function localStamp(d = new Date()) {
  return dayKey(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
}
function relDay(s, today = dayKey()) {
  if (s === today) return '今天';
  if (s === shiftDay(today, 1)) return '明天';
  if (s === shiftDay(today, -1)) return '昨天';
  return humanDate(s);
}

/* ---------------- 样式 ---------------- */
const STYLE = `
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;background:#080b14;color:#eaf0ff;overflow:hidden;
  font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,-apple-system,sans-serif}
#app{height:100%}
.app{position:fixed;inset:0;display:flex;flex-direction:column;
  background:
    radial-gradient(70% 40% at 85% -5%,rgba(96,120,255,.22),transparent 60%),
    radial-gradient(60% 40% at 0% 8%,rgba(0,214,180,.14),transparent 62%),
    linear-gradient(180deg,#0c1120,#070a13 60%,#05070d);
  padding:env(safe-area-inset-top) 0 0}
header.top{padding:14px 18px 8px;flex:none}
.date{font-size:12px;letter-spacing:.16em;color:#7f8fb5;font-weight:700}
.hi{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:4px}
.hi h1{margin:0;font-size:clamp(21px,6.2vw,27px);font-weight:900;letter-spacing:.02em}
.hi .sub{font-size:12px;color:#8ea3c9}
.bar{height:6px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin:10px 0 0}
.bar > i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#38e8c6,#61b6ff 60%,#9b8bff);
  transition:width .35s ease}
main{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 16px 92px}
section[hidden]{display:none}
.card{background:linear-gradient(160deg,rgba(30,38,64,.86),rgba(16,20,36,.9));border:1px solid rgba(120,150,220,.16);
  border-radius:18px;padding:14px;margin-bottom:12px}
.sec-title{display:flex;align-items:center;justify-content:space-between;margin:16px 2px 8px;
  font-size:12px;letter-spacing:.14em;color:#7f8fb5;font-weight:800}
.sec-title span{color:#5f6d90}
/* 输入 */
.add{display:flex;gap:8px;align-items:center;background:rgba(24,31,54,.9);border:1px solid rgba(120,150,220,.18);
  border-radius:16px;padding:8px 8px 8px 14px}
.add input{flex:1;min-width:0;background:none;border:none;outline:none;color:#eaf0ff;font-size:15px;padding:6px 0}
.add input::placeholder{color:#67748f}
.add button{border:none;cursor:pointer;border-radius:12px;padding:9px 14px;font-size:13px;font-weight:800;color:#04121c;
  background:linear-gradient(100deg,#4ef0d0,#7cc8ff)}
/* 任务行 */
.task{display:flex;align-items:flex-start;gap:11px;padding:11px 2px;border-bottom:1px solid rgba(255,255,255,.055)}
.task:last-child{border-bottom:none}
.check{flex:none;width:23px;height:23px;border-radius:50%;border:2px solid rgba(140,200,255,.45);
  background:transparent;cursor:pointer;margin-top:1px;display:grid;place-items:center;transition:all .16s}
.check.on{background:linear-gradient(140deg,#38e8c6,#5fd0ff);border-color:transparent}
.check.on::after{content:"";width:9px;height:5px;border-left:2px solid #04231f;border-bottom:2px solid #04231f;
  transform:rotate(-45deg) translate(1px,-1px)}
.t-main{flex:1;min-width:0}
.t-title{font-size:15px;line-height:1.35;word-break:break-word}
.task.done .t-title{color:#6b7796;text-decoration:line-through}
.t-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;font-size:11px;color:#8595b8}
.tag{padding:1.5px 7px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.06)}
.tag.over{color:#ff9db0;background:rgba(255,90,120,.12);border-color:rgba(255,90,120,.2)}
.tag.p2{color:#ffd166;background:rgba(255,209,102,.12);border-color:rgba(255,209,102,.22)}
.tag.p3{color:#ff8fae;background:rgba(255,143,174,.12);border-color:rgba(255,143,174,.22)}
.del{border:none;background:none;color:#5b6784;font-size:15px;cursor:pointer;padding:2px 4px;flex:none}
.del:active{color:#ff7a97}
/* 习惯 */
.habit{display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.055)}
.habit:last-child{border-bottom:none}
.h-emoji{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;font-size:17px;
  background:rgba(120,150,255,.12);border:1px solid rgba(120,150,255,.16);flex:none}
.h-main{flex:1;min-width:0}
.h-name{font-size:15px;font-weight:600}
.h-sub{font-size:11px;color:#8595b8;margin-top:2px}
.h-btn{flex:none;border-radius:999px;padding:8px 14px;font-size:12.5px;font-weight:800;cursor:pointer;border:1px solid rgba(140,200,255,.35);
  background:rgba(30,40,68,.9);color:#cfe4ff;transition:all .16s}
.h-btn.on{background:linear-gradient(100deg,#38e8c6,#5fd0ff);color:#04231f;border-color:transparent}
.h-btn:disabled{opacity:.5}
/* 空态 */
.empty{text-align:center;color:#6b7796;font-size:13px;padding:26px 10px;line-height:1.7}
/* 统计 */
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:12px}
.stat{background:linear-gradient(160deg,rgba(30,38,64,.86),rgba(16,20,36,.9));border:1px solid rgba(120,150,220,.16);
  border-radius:16px;padding:12px 14px}
.stat b{display:block;font-size:22px;font-weight:900}
.stat em{font-style:normal;font-size:11px;letter-spacing:.1em;color:#8291b5}
.chart{display:flex;align-items:flex-end;gap:7px;height:120px;padding:6px 2px 0}
.chart .col{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%;justify-content:flex-end}
.chart .fill{width:100%;max-width:26px;border-radius:6px 6px 3px 3px;background:linear-gradient(180deg,#61d4ff,#5b7cff);
  min-height:3px;transition:height .3s}
.chart .fill.zero{background:rgba(255,255,255,.07)}
.chart .lab{font-size:10px;color:#7a88ab}
.chart .val{font-size:10px;color:#9fb0d4;font-weight:700}
/* 底部导航 */
nav.tabbar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:2px;padding:8px 10px calc(8px + env(safe-area-inset-bottom));
  background:linear-gradient(180deg,rgba(8,11,20,.55),rgba(8,11,20,.96));backdrop-filter:blur(14px);
  border-top:1px solid rgba(120,150,220,.12)}
nav.tabbar button{flex:1;border:none;background:none;cursor:pointer;color:#6f7d9e;font-size:11px;font-weight:700;
  padding:6px 0 4px;display:flex;flex-direction:column;align-items:center;gap:3px;border-radius:12px;transition:color .15s}
nav.tabbar button i{font-style:normal;font-size:18px;line-height:1}
nav.tabbar button.on{color:#6ff0d6}
/* 弹层 */
.sheet{position:fixed;inset:0;z-index:20;display:flex;align-items:flex-end;background:rgba(4,6,12,.62);backdrop-filter:blur(2px)}
.sheet[hidden]{display:none}
.sheet-box{width:100%;background:#12182a;border-radius:20px 20px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom));
  border-top:1px solid rgba(120,150,220,.2);animation:up .2s ease}
@keyframes up{from{transform:translateY(14px);opacity:.6}to{transform:none;opacity:1}}
.sheet-box h3{margin:0 0 12px;font-size:15px}
.field{margin-bottom:12px}
.field label{display:block;font-size:11px;letter-spacing:.12em;color:#8291b5;margin-bottom:6px;font-weight:700}
.field input,.field select{width:100%;background:rgba(255,255,255,.05);border:1px solid rgba(120,150,220,.22);border-radius:12px;
  padding:11px 12px;color:#eaf0ff;font-size:15px;outline:none}
.seg{display:flex;gap:6px}
.seg button{flex:1;border:1px solid rgba(120,150,220,.22);background:rgba(255,255,255,.04);color:#b9c8e6;border-radius:11px;
  padding:9px 6px;font-size:12.5px;font-weight:700;cursor:pointer}
.seg button.on{background:linear-gradient(100deg,#4ef0d0,#7cc8ff);color:#04231f;border-color:transparent}
.row{display:flex;gap:8px}
.row .btn-main{flex:1;border:none;border-radius:13px;padding:13px;font-size:15px;font-weight:800;cursor:pointer;color:#04231f;
  background:linear-gradient(100deg,#4ef0d0,#7cc8ff)}
.row .btn-ghost{border:1px solid rgba(120,150,220,.24);background:rgba(255,255,255,.04);color:#b9c8e6;border-radius:13px;
  padding:13px 18px;font-size:14px;font-weight:700;cursor:pointer}
.toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:rgba(20,28,46,.96);color:#dbe9ff;
  padding:10px 18px;border-radius:999px;font-size:13px;border:1px solid rgba(120,150,220,.25);z-index:30;
  opacity:0;transition:opacity .2s;pointer-events:none;max-width:86vw;text-align:center}
.toast.show{opacity:1}
.sync{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#7f8fb5}
.dotw{width:6px;height:6px;border-radius:50%;background:#6ff0d6}
.dotw.local{background:#ffd166}
`;

/* ---------------- 数据层 ---------------- */
const LOCAL_KEY = 'todaylist.v1';

function uidFromLocal(arr) {
  return arr.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
}

async function waitForTiana(timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const t = window.tiana;
    if (t && typeof t.connection === 'function') return t;
    await new Promise((r) => setTimeout(r, 120));
  }
  return window.tiana || null;
}

const localStore = {
  data: { tasks: [], habits: [], logs: [] },
  load() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) this.data = JSON.parse(raw);
    } catch (e) {}
    if (!this.data.tasks) this.data = { tasks: [], habits: [], logs: [] };
  },
  save() {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(this.data));
    } catch (e) {}
  },
};

const db = {
  mode: 'local', // 'cloud' | 'local'
  note: '',
  sql: null,
  async init() {
    localStore.load();
    try {
      const t = await waitForTiana();
      if (!t || typeof t.connection !== 'function' || typeof t.auth?.getAccessToken !== 'function') {
        this.note = '未检测到账号运行环境，先用本地保存';
        return;
      }
      const conn = await t.connection();
      if (!conn || !conn.origin) {
        this.note = '连接信息不可用，先用本地保存';
        return;
      }
      if (conn.sql_api && conn.sql_api !== 'hrana-v3') {
        this.note = '此环境的数据库通道暂不支持写入，已用本地保存';
        return;
      }
      const sqlFetch = createTianaFetch({ origin: conn.origin, auth: t.auth, requestBodyMode: 'buffered' });
      const call = async (sql, args = []) => {
        const r = await sqlFetch(conn.origin + '/v3/pipeline', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            requests: [
              { type: 'execute', stmt: { sql, args, want_rows: true } },
              { type: 'close' },
            ],
          }),
        });
        if (!r.ok) throw new Error('SQL HTTP ' + r.status);
        const body = await r.json();
        const st = body.results && body.results[0];
        if (!st || st.type === 'error') throw new Error('SQL rejected');
        if (st.type !== 'ok' || !st.response || st.response.type !== 'execute') throw new Error('SQL unknown');
        return st.response.result || {};
      };
      this.sql = call;
      // 自建表（幂等）
      await call(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, note TEXT, due_date TEXT NOT NULL,
        priority INTEGER NOT NULL DEFAULT 1, done INTEGER NOT NULL DEFAULT 0, done_at TEXT,
        created_at TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0)`);
      await call(`CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, emoji TEXT, created_at TEXT NOT NULL,
        archived INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL DEFAULT 0)`);
      await call(`CREATE TABLE IF NOT EXISTS habit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, habit_id INTEGER NOT NULL, day TEXT NOT NULL,
        UNIQUE(habit_id, day))`);
      await call('SELECT 1 AS ready');
      this.mode = 'cloud';
      this.note = '已连接云端数据库';
    } catch (e) {
      this.mode = 'local';
      this.note = '云端暂不可用，已切到本地保存';
    }
  },
};

function rows(result) {
  const out = [];
  if (!result || !result.cols) return out;
  const names = result.cols.map((c) => c.name);
  (result.rows || []).forEach((r) => {
    const o = {};
    names.forEach((n, i) => {
      const cell = r[i];
      if (!cell || cell.type === 'null') o[n] = null;
      else if (cell.type === 'integer') o[n] = Number(cell.value);
      else if (cell.type === 'float') o[n] = Number(cell.value);
      else o[n] = cell.value;
    });
    out.push(o);
  });
  return out;
}
const T = (v) => ({ type: 'text', value: v == null ? null : String(v) });
const I = (v) => ({ type: 'integer', value: String(Math.trunc(Number(v) || 0)) });

/* 任务操作 */
const api = {
  async tasks() {
    if (db.mode === 'cloud') {
      const r = await db.sql(
        'SELECT id,title,note,due_date,priority,done,created_at FROM tasks ORDER BY done ASC, due_date ASC, priority DESC, id DESC'
      );
      return rows(r);
    }
    return localStore.data.tasks
      .slice()
      .sort((a, b) => (a.done - b.done) || (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : (b.priority - a.priority) || (b.id - a.id)));
  },
  async addTask(t) {
    const now = localStamp();
    if (db.mode === 'cloud') {
      const r = await db.sql(
        'INSERT INTO tasks(title,note,due_date,priority,created_at) VALUES(?,?,?,?,?) RETURNING id',
        [T(t.title), T(t.note || ''), T(t.due), I(t.priority), T(now)]
      );
      const got = rows(r);
      return got[0] ? got[0].id : 0;
    }
    const id = uidFromLocal(localStore.data.tasks);
    localStore.data.tasks.push({ id, title: t.title, note: t.note || '', due_date: t.due, priority: t.priority, done: 0, done_at: null, created_at: now, position: 0 });
    localStore.save();
    return id;
  },
  async setDone(id, done) {
    const at = done ? localStamp() : null;
    if (db.mode === 'cloud') {
      await db.sql('UPDATE tasks SET done=?, done_at=? WHERE id=?', [I(done ? 1 : 0), T(at), I(id)]);
      return;
    }
    const t = localStore.data.tasks.find((x) => x.id === id);
    if (t) {
      t.done = done ? 1 : 0;
      t.done_at = at;
      localStore.save();
    }
  },
  async delTask(id) {
    if (db.mode === 'cloud') {
      await db.sql('DELETE FROM tasks WHERE id=?', [I(id)]);
      return;
    }
    localStore.data.tasks = localStore.data.tasks.filter((x) => x.id !== id);
    localStore.save();
  },
  async habits(today) {
    if (db.mode === 'cloud') {
      const r = await db.sql(
        `SELECT h.id, h.name, h.emoji,
          (SELECT COUNT(*) FROM habit_logs l WHERE l.habit_id=h.id AND l.day=?) AS today_done
         FROM habits h WHERE h.archived=0 ORDER BY h.position ASC, h.id ASC`,
        [T(today)]
      );
      return rows(r);
    }
    return localStore.data.habits
      .filter((h) => !h.archived)
      .map((h) => ({
        id: h.id,
        name: h.name,
        emoji: h.emoji,
        today_done: localStore.data.logs.some((l) => l.habit_id === h.id && l.day === today) ? 1 : 0,
      }));
  },
  async addHabit(name, emoji) {
    if (db.mode === 'cloud') {
      const r = await db.sql('INSERT INTO habits(name,emoji,created_at) VALUES(?,?,?) RETURNING id', [T(name), T(emoji || '✨'), T(localStamp())]);
      const got = rows(r);
      return got[0] ? got[0].id : 0;
    }
    const id = uidFromLocal(localStore.data.habits);
    localStore.data.habits.push({ id, name, emoji: emoji || '✨', created_at: localStamp(), archived: 0, position: 0 });
    localStore.save();
    return id;
  },
  async toggleHabit(habitId, day) {
    if (db.mode === 'cloud') {
      const has = rows(await db.sql('SELECT id FROM habit_logs WHERE habit_id=? AND day=?', [I(habitId), T(day)]));
      if (has.length) await db.sql('DELETE FROM habit_logs WHERE habit_id=? AND day=?', [I(habitId), T(day)]);
      else await db.sql('INSERT INTO habit_logs(habit_id,day) VALUES(?,?)', [I(habitId), T(day)]);
      return;
    }
    const idx = localStore.data.logs.findIndex((l) => l.habit_id === habitId && l.day === day);
    if (idx >= 0) localStore.data.logs.splice(idx, 1);
    else localStore.data.logs.push({ habit_id: habitId, day });
    localStore.save();
  },
  async delHabit(id) {
    if (db.mode === 'cloud') {
      await db.sql('DELETE FROM habit_logs WHERE habit_id=?', [I(id)]);
      await db.sql('DELETE FROM habits WHERE id=?', [I(id)]);
      return;
    }
    localStore.data.habits = localStore.data.habits.filter((h) => h.id !== id);
    localStore.data.logs = localStore.data.logs.filter((l) => l.habit_id !== id);
    localStore.save();
  },
  async logsSince(day) {
    if (db.mode === 'cloud') {
      const r = await db.sql('SELECT habit_id, day FROM habit_logs WHERE day>=?', [T(day)]);
      return rows(r);
    }
    return localStore.data.logs.filter((l) => l.day >= day);
  },
  async doneByDay(sinceDay) {
    if (db.mode === 'cloud') {
      const r = await db.sql(
        "SELECT substr(done_at,1,10) AS d, COUNT(*) AS n FROM tasks WHERE done=1 AND done_at IS NOT NULL AND substr(done_at,1,10)>=? GROUP BY d",
        [T(sinceDay)]
      );
      return rows(r);
    }
    const map = {};
    localStore.data.tasks.forEach((t) => {
      if (!t.done || !t.done_at) return;
      const d = t.done_at.slice(0, 10);
      if (d >= sinceDay) map[d] = (map[d] || 0) + 1;
    });
    return Object.keys(map).map((d) => ({ d, n: map[d] }));
  },
};

/* ---------------- 界面 ---------------- */
const app = document.getElementById('app');
const state = {
  tab: 'today',
  tasks: [],
  habits: [],
  logs: [],
  done7: [],
  busy: false,
};

function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 1800);
}

function streakOf(habitId, today) {
  const days = new Set(state.logs.filter((l) => Number(l.habit_id) === Number(habitId)).map((l) => l.day));
  let n = 0;
  let cur = days.has(today) ? today : shiftDay(today, -1);
  while (days.has(cur)) {
    n++;
    cur = shiftDay(cur, -1);
  }
  return n;
}

function render() {
  const today = dayKey();
  const todayTasks = state.tasks.filter((t) => t.due_date === today);
  const overdue = state.tasks.filter((t) => !t.done && t.due_date < today);
  const doneCount = todayTasks.filter((t) => t.done).length;
  const pct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0;
  const habitDone = state.habits.filter((h) => h.today_done).length;

  const taskRow = (t, opts = {}) => `
    <div class="task ${t.done ? 'done' : ''}" data-id="${t.id}">
      <button class="check ${t.done ? 'on' : ''}" data-act="toggle" aria-label="完成"></button>
      <div class="t-main">
        <div class="t-title">${esc(t.title)}</div>
        <div class="t-meta">
          ${opts.showDate ? `<span class="tag ${t.due_date < today && !t.done ? 'over' : ''}">${relDay(t.due_date, today)}</span>` : ''}
          ${Number(t.priority) >= 3 ? '<span class="tag p3">重要</span>' : Number(t.priority) === 2 ? '<span class="tag p2">优先</span>' : ''}
        </div>
      </div>
      <button class="del" data-act="del" aria-label="删除">✕</button>
    </div>`;

  const habitRow = (h) => {
    const s = streakOf(h.id, today);
    return `
    <div class="habit" data-hid="${h.id}">
      <div class="h-emoji">${esc(h.emoji || '✨')}</div>
      <div class="h-main">
        <div class="h-name">${esc(h.name)}</div>
        <div class="h-sub">${s > 0 ? '连续 ' + s + ' 天' : '还没开始，今天来一次'}</div>
      </div>
      <button class="h-btn ${h.today_done ? 'on' : ''}" data-act="htoggle">${h.today_done ? '已打卡' : '打卡'}</button>
      <button class="del" data-act="hdel" aria-label="删除">✕</button>
    </div>`;
  };

  const max7 = Math.max(1, ...state.done7.map((d) => Number(d.n) || 0));
  const days7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = shiftDay(today, -i);
    const hit = state.done7.find((x) => x.d === d);
    days7.push({ d, n: hit ? Number(hit.n) : 0 });
  }

  app.innerHTML = `
  <div class="app">
    <header class="top">
      <div class="date">${humanDate(today)}</div>
      <div class="hi">
        <h1>今天要做什么</h1>
        <div class="sub">完成 ${doneCount}/${todayTasks.length}${state.habits.length ? ' · 打卡 ' + habitDone + '/' + state.habits.length : ''}</div>
      </div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </header>

    <main>
      <section id="view-today" ${state.tab === 'today' ? '' : 'hidden'}>
        <div class="add">
          <input id="quick" placeholder="添加今天要做的事，回车保存" maxlength="80" />
          <button id="quick-add">添加</button>
        </div>

        ${overdue.length ? `<div class="sec-title">逾期待办<span>${overdue.length} 项</span></div>
        <div class="card">${overdue.map((t) => taskRow(t, { showDate: true })).join('')}</div>` : ''}

        <div class="sec-title">今天的任务<span>${todayTasks.length ? doneCount + '/' + todayTasks.length : '还没有'}</span></div>
        <div class="card">${
          todayTasks.length ? todayTasks.map((t) => taskRow(t)).join('') : '<div class="empty">今天还没有任务<br>在上面的输入框写一句就能加进来</div>'
        }</div>

        <div class="sec-title">习惯打卡<span>${state.habits.length ? habitDone + '/' + state.habits.length : '还没有习惯'}</span></div>
        <div class="card">${
          state.habits.length ? state.habits.map(habitRow).join('') : '<div class="empty">还没有习惯<br>去「习惯」页添加一个每天想做的事</div>'
        }</div>
      </section>

      <section id="view-list" ${state.tab === 'list' ? '' : 'hidden'}>
        <div class="sec-title">全部任务<span>${state.tasks.length} 项</span></div>
        <div class="card">${
          state.tasks.length
            ? state.tasks.filter((t) => !t.done).map((t) => taskRow(t, { showDate: true })).join('') ||
              '<div class="empty">没有未完成的任务，都做完了</div>'
            : '<div class="empty">还没有任务</div>'
        }</div>
        ${
          state.tasks.some((t) => t.done)
            ? `<div class="sec-title">已完成<span>${state.tasks.filter((t) => t.done).length} 项</span></div>
        <div class="card">${state.tasks.filter((t) => t.done).map((t) => taskRow(t, { showDate: true })).join('')}</div>`
            : ''
        }
      </section>

      <section id="view-habits" ${state.tab === 'habits' ? '' : 'hidden'}>
        <div class="add">
          <input id="hname" placeholder="新习惯，比如「背 10 个单词」" maxlength="20" />
          <button id="hadd">添加</button>
        </div>
        <div class="sec-title">每天坚持<span>${state.habits.length} 个</span></div>
        <div class="card">${
          state.habits.length ? state.habits.map(habitRow).join('') : '<div class="empty">还没有习惯<br>添加一个想每天坚持的小事</div>'
        }</div>
      </section>

      <section id="view-stats" ${state.tab === 'stats' ? '' : 'hidden'}>
        <div class="stats">
          <div class="stat"><b>${doneCount}/${todayTasks.length}</b><em>今日完成</em></div>
          <div class="stat"><b>${pct}%</b><em>今日完成率</em></div>
          <div class="stat"><b>${habitDone}/${state.habits.length || 0}</b><em>今日打卡</em></div>
          <div class="stat"><b>${state.tasks.filter((t) => !t.done).length}</b><em>待办总数</em></div>
        </div>
        <div class="sec-title">最近 7 天完成数</div>
        <div class="card">
          <div class="chart">
            ${days7
              .map(
                (x) => `<div class="col">
              <div class="val">${x.n || ''}</div>
              <div class="fill ${x.n ? '' : 'zero'}" style="height:${x.n ? Math.max(6, (x.n / max7) * 82) : 3}%"></div>
              <div class="lab">${Number(x.d.slice(5, 7))}/${Number(x.d.slice(8, 10))}</div>
            </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="sec-title">数据</div>
        <div class="card">
          <div class="sync"><span class="dotw ${db.mode === 'cloud' ? '' : 'local'}"></span>${esc(db.note || '')}${
            db.mode === 'cloud' ? '（换手机登录同一账号即可继续）' : '（仅保存在这台设备上）'
          }</div>
        </div>
      </section>
    </main>

    <nav class="tabbar">
      <button data-tab="today" class="${state.tab === 'today' ? 'on' : ''}"><i>☀</i>今天</button>
      <button data-tab="list" class="${state.tab === 'list' ? 'on' : ''}"><i>☑</i>待办</button>
      <button data-tab="habits" class="${state.tab === 'habits' ? 'on' : ''}"><i>◎</i>习惯</button>
      <button data-tab="stats" class="${state.tab === 'stats' ? 'on' : ''}"><i>▤</i>数据</button>
    </nav>
    <div class="toast" id="toast"></div>
  </div>`;

  bind();
}

async function refresh() {
  const today = dayKey();
  try {
    const [tasks, habits, logs, done7] = await Promise.all([
      api.tasks(),
      api.habits(today),
      api.logsSince(shiftDay(today, -60)),
      api.doneByDay(shiftDay(today, -6)),
    ]);
    state.tasks = tasks;
    state.habits = habits;
    state.logs = logs;
    state.done7 = done7;
  } catch (e) {
    toast('读取失败，稍后重试');
  }
  render();
}

async function act(fn, okMsg) {
  if (state.busy) return;
  state.busy = true;
  try {
    await fn();
    if (okMsg) toast(okMsg);
  } catch (e) {
    toast('保存失败，请重试');
  } finally {
    state.busy = false;
  }
  await refresh();
}

function bind() {
  const today = dayKey();

  document.querySelectorAll('nav.tabbar button').forEach((b) => {
    b.onclick = () => {
      state.tab = b.dataset.tab;
      render();
      $('main').scrollTop = 0;
    };
  });

  const quick = $('#quick');
  const quickAdd = $('#quick-add');
  const addToday = () => {
    const v = (quick.value || '').trim();
    if (!v) return;
    quick.value = '';
    act(() => api.addTask({ title: v, due: today, priority: 1 }), '已加入今天');
  };
  if (quickAdd) quickAdd.onclick = addToday;
  if (quick)
    quick.onkeydown = (e) => {
      if (e.key === 'Enter') addToday();
    };

  const hname = $('#hname');
  const hadd = $('#hadd');
  const addHabit = () => {
    const v = (hname.value || '').trim();
    if (!v) return;
    hname.value = '';
    act(() => api.addHabit(v, ''), '习惯已添加');
  };
  if (hadd) hadd.onclick = addHabit;
  if (hname)
    hname.onkeydown = (e) => {
      if (e.key === 'Enter') addHabit();
    };

  document.querySelectorAll('.task').forEach((row) => {
    const id = Number(row.dataset.id);
    const t = state.tasks.find((x) => x.id === id);
    row.querySelector('[data-act="toggle"]').onclick = () =>
      act(() => api.setDone(id, !(t && t.done)), t && t.done ? '已恢复为未完成' : '完成一件 ✓');
    row.querySelector('[data-act="del"]').onclick = () => {
      if (confirm('删除这条任务？')) act(() => api.delTask(id), '已删除');
    };
  });

  document.querySelectorAll('.habit').forEach((row) => {
    const id = Number(row.dataset.hid);
    const h = state.habits.find((x) => x.id === id);
    row.querySelector('[data-act="htoggle"]').onclick = () =>
      act(() => api.toggleHabit(id, today), h && h.today_done ? '已取消今天的打卡' : '打卡成功 ✓');
    row.querySelector('[data-act="hdel"]').onclick = () => {
      if (confirm('删除这个习惯和它的打卡记录？')) act(() => api.delHabit(id), '已删除');
    };
  });
}

/* ---------------- 启动 ---------------- */
function injectStyle() {
  const s = document.createElement('style');
  s.textContent = STYLE;
  document.head.append(s);
}

injectStyle();
render();
db.init().then(() => refresh());
