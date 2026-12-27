import "./style.css";
import { bindView, look, sight, rotate, walking, unlock } from "./look";
import { Client, type Room } from "@colyseus/sdk";
import {
  Game,
  valid,
  STEP,
  BOSS_RADIUS,
  ROOM_NAME,
  elements,
  colors,
  materials,
  forms,
  traits,
  spell,
  effects,
  monsters,
  type Recipe,
  type World,
  type Flash,
} from "@elemental-forge/shared";
import { createScene } from "./scene";
const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const input = (id: string) => el(id) as HTMLInputElement;
const dialog = (id: string) => el(id) as HTMLDialogElement;
const write = (id: string, s: string) => {
  if (el(id).textContent !== s) el(id).textContent = s;
};
const canvas = el("game") as HTMLCanvasElement;
if (
  !canvas.getContext("webgl2", {
    antialias: false,
    alpha: true,
    powerPreference: "low-power",
  })
) {
  write("message", "Cần WebGL 2. Hãy bật tăng tốc đồ họa và tải lại.");
  document.querySelectorAll("button").forEach((b) => (b.disabled = true));
  throw Error("WebGL 2 unavailable");
}
const scene = createScene(canvas);
const archive = "ef-solo-v2";
function readBook() {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(archive) ?? "[]");
    return Array.isArray(data) ? data.slice(0, 4320).filter(valid) : [];
  } catch {
    return [];
  }
}
let lastKills = 0,
  lootTimer = 0;
let solo: Game | undefined,
  room: Room | undefined,
  world: World | undefined,
  id = "",
  busy = false,
  press = false,
  dx = 0,
  dz = 0;
const me = () => world?.players.find((p) => p.id === id);
const keys = new Set<string>();
const book = dialog("book");
const offline = location.protocol === "file:";
el("online").hidden = offline;
const config =
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV ||
  (location.port === "4173" && location.protocol === "http:")
    ? "ws://" + location.hostname + ":2567"
    : location.origin.replace(/^http/, "ws"));
function send(...args: unknown[]) {
  if (solo) solo.command(id, args);
  else room?.send("action", args);
}
let hunting = false,
  mouse = false,
  clicked = false;
bindView(
  canvas,
  () => !!world && !book.open && !el("hud").hidden,
  (down) => {
    mouse = down;
    if (down) clicked = true;
  },
);
function clear() {
  mouse = clicked = false;
  keys.clear();
  tap = false;
  press = false;
  dx = dz = 0;
  el("stick").querySelector("i")!.style.transform = "none";
}
function home(message = "") {
  unlock();
  const old = room;
  room = undefined;
  solo = world = undefined;
  clear();
  book.close();
  el("home").hidden = false;
  el("hud").hidden = true;
  write("message", message);
  if (old) void old.leave();
}
async function play(mode: string) {
  if (busy) return;
  busy = true;
  write("message", "Đang mở cổng…");
  const name = input("name").value.trim() || "Lữ khách";
  try {
    if (mode === "solo") {
      solo = new Game();
      id = "local";
      const player = solo.add(id, name)!;
      const saved = readBook();
      if (saved.length) player.book = saved;
      world = solo.world;
    } else {
      const client = new Client(config);
      const r =
        mode === "join"
          ? await client.joinById(input("room").value.trim(), { name })
          : await client.create(ROOM_NAME, { name });
      room = r;
      id = r.sessionId;
      r.onMessage("world", (snapshot: World) => {
        if (room === r) world = snapshot;
      });
      r.onMessage("fx", (events: Flash[]) => {
        if (room === r) events.forEach(scene.flash);
      });
      r.onLeave(() => {
        if (room === r) {
          room = undefined;
          home("Đã ngắt kết nối. Hãy vào lại bằng mã phòng.");
        }
      });
      r.onDrop(() => {
        if (room === r) {
          unlock();
          clear();
          write("notice", "Đang kết nối lại…");
          world = undefined;
        }
      });
      write("code", "Mã " + r.roomId);
    }
    look.yaw = 0;
    look.pitch = -0.071;
    lastKills = 0;
    el("loot").hidden = true;
    el("code").hidden = !room;
    el("home").hidden = true;
    el("hud").hidden = false;
    write("notice", "");
  } catch {
    home("Không kết nối được. Kiểm tra máy chủ, mã phòng và số chỗ trống.");
  } finally {
    busy = false;
  }
}
el("solo").onclick = () => play("solo");
el("create").onclick = () => play("create");
el("join").onclick = () => dialog("lobby").showModal();
el("connect").onclick = () => {
  dialog("lobby").close();
  play("join");
};
el("back").onclick = () => dialog("lobby").close();
el("code").onclick = async () => {
  if (room)
    try {
      await navigator.clipboard.writeText(room.roomId);
      write("code", "Đã sao chép");
      setTimeout(() => {
        if (room) write("code", "Mã " + room.roomId);
      }, 1200);
    } catch {
      window.prompt("Sao chép mã phòng", room.roomId);
    }
};
el("exit").onclick = () => home();
el("start").onclick = () => {
  const reset = world?.phase !== "camp";
  send(reset ? "reset" : "start");
  if (reset && solo) {
    const saved = readBook();
    if (saved.length) me()!.book = saved;
  }
};
const selects = [elements, elements, materials, forms, traits].map(
  (list, i) => {
    const label = document.createElement("label"),
      select = document.createElement("select");
    label.textContent = [
      "Nguyên tố chính",
      "Nguyên tố phụ",
      "Nguyên liệu",
      "Hình thái",
      "Thuộc tính",
    ][i]!;
    list.forEach((s, j) => select.add(new Option(s, String(j))));
    select.onchange = preview;
    label.append(select);
    el("recipe").append(label);
    return select;
  },
);
const recipe = () => selects.map((s) => s.selectedIndex) as Recipe;
function preview() {
  const p = me();
  if (!p) return;
  const r = recipe(),
    s = spell(r),
    known = p.book.some((k) => k.join() === r.join());
  write(
    "preview",
    s.name +
      " · " +
      effects[r[0]] +
      " + " +
      effects[r[1]] +
      "\n" +
      (s.damage + 3 * (p.level - 1)) +
      " sát thương · " +
      s.mana +
      " mana · " +
      (s.cooldown * STEP) / 1000 +
      "s · tầm " +
      s.range,
  );
  button("make").disabled = world?.phase !== "camp" || (!known && !p.bag[r[2]]);
  write(
    "make",
    world?.phase !== "camp"
      ? "Rèn giữa các đợt"
      : known
        ? "Trang bị"
        : p.bag[r[2]]
          ? "Rèn và trang bị · −1 " + materials[r[2]]
          : "Thiếu nguyên liệu",
  );
}
function openBook() {
  const p = me();
  if (!p) return;
  if (book.open) {
    book.close();
    return;
  }
  unlock();
  clear();
  selects.forEach((s, i) => (s.selectedIndex = p.book[p.slot]![i]!));
  materials.forEach(
    (s, i) => (selects[2]!.options[i]!.text = s + " ×" + p.bag[i]),
  );
  el("known").replaceChildren();
  p.book.forEach((r, i) => {
    const b = document.createElement("button");
    b.textContent =
      (i === p.slot ? "✓ " : "") +
      spell(r).name +
      " / " +
      materials[r[2]] +
      " / " +
      traits[r[4]];
    b.onclick = () => {
      send("equip", i);
      book.close();
    };
    el("known").append(b);
  });
  write(
    "bag",
    "Túi đồ · " + p.bag.map((n, i) => materials[i] + " ×" + n).join(" / "),
  );
  preview();
  book.showModal();
}
el("make").onclick = () => {
  send("craft", recipe());
  book.close();
  if (solo)
    try {
      localStorage.setItem(archive, JSON.stringify(me()?.book));
    } catch {
      write("notice", "Không lưu được sách phép trên thiết bị này.");
    }
};
el("forge").onclick = openBook;
el("close").onclick = () => book.close();
window.addEventListener("keydown", (e) => {
  if (!world) return;
  if (e.code === "Enter" && !book.open && !el("start").hidden && !e.repeat) {
    e.preventDefault();
    button("start").click();
    return;
  }
  if (e.code === "KeyF" && !e.repeat) {
    openBook();
    return;
  }
  if (book.open) return;
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", clear);
const stick = el("stick"),
  cast = el("cast");
function drag(e: PointerEvent) {
  const b = stick.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    z = e.clientY - b.top - b.height / 2,
    d = Math.max(34, Math.hypot(x, z));
  dx = x / d;
  dz = z / d;
  stick.querySelector("i")!.style.transform =
    "translate(" + dx * 30 + "px," + dz * 30 + "px)";
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  drag(e);
};
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) drag(e);
};
stick.onlostpointercapture = () => {
  dx = dz = 0;
  stick.querySelector("i")!.style.transform = "none";
};
cast.onpointerdown = (e) => {
  cast.setPointerCapture(e.pointerId);
  press = true;
  tap = true;
};
cast.onlostpointercapture = () => {
  press = false;
};
const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
let iconKey = "";
let counter = 0,
  tap = false;
setInterval(() => {
  if (!world || (solo && book.open)) return;
  rotate(0.106 * (key("KeyE", "ArrowRight") - key("KeyQ", "ArrowLeft")), 0);
  const x = Number(keys.has("KeyD")) - Number(keys.has("KeyA")) || dx,
    z = key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp") || dz;
  if (solo || ++counter % 2 === 0) {
    const assist = !mouse && !clicked && (tap || press || keys.has("Space"));
    send(
      "input",
      ...walking(x, z),
      assist || mouse || clicked,
      look.yaw,
      look.pitch,
      assist,
    );
    clicked = false;
    tap = false;
  }
  if (solo) {
    solo.tick();
    solo.flashes.splice(0).forEach(scene.flash);
  }
  const p = me();
  if (!p) return;
  const { players, wave, enemies, phase, kills } = world,
    host = players[0] === p,
    end = phase === "lost" || phase === "won";
  if (hunting && phase !== "hunt") unlock();
  hunting = phase === "hunt";
  if (kills > lastKills) {
    write(
      "loot",
      "+" +
        25 * (kills - lastKills) +
        " XP · " +
        Array.from(
          { length: kills - lastKills },
          (_, i) => materials[(lastKills + i + 3) % materials.length],
        ).join(" + "),
    );
    el("loot").hidden = false;
    clearTimeout(lootTimer);
    lootTimer = window.setTimeout(() => (el("loot").hidden = true), 1450);
  }
  lastKills = kills;
  write(
    "party",
    players
      .filter((h) => h !== p)
      .map((h) => h.name + " " + h.hp + " HP")
      .join(" · "),
  );
  write("identity", p.name);
  write("xp", p.xp + " XP");
  write("level", String(p.level));
  write("health", p.hp + " / " + p.max + (p.shield ? " +" + p.shield : ""));
  write("mana", Math.floor(p.mana) + " / 100");
  el("hp").style.width = (p.hp / p.max) * 100 + "%";
  el("mp").style.width = p.mana + "%";
  write(
    "wave",
    end
      ? phase === "won"
        ? "Chiến thắng!"
        : "Thất bại"
      : phase === "camp"
        ? "Đợt tới " + (wave + 1) + "/5"
        : "Đợt " + wave + "/5",
  );
  const boss = enemies.find((e) => e.kind === 3);
  el("boss").hidden = !boss;
  if (boss) {
    el("bossHp").style.width = (100 * boss.hp) / boss.max + "%";
    write("bossValue", boss.hp + " HP");
  }
  write(
    "goal",
    (boss
      ? monsters[3]!
      : phase === "hunt"
        ? enemies.length + " quái"
        : kills + " đã hạ") + (room ? " · " + players.length + "/4" : ""),
  );
  el("start").hidden = !host || phase === "hunt";
  write("start", end ? "Chơi lại" : wave === 4 ? "Gọi boss" : "Bắt đầu đợt");
  const r = p.book[p.slot]!,
    s = spell(r);
  write("spell", s.name);
  write("cost", s.mana + " MP");
  if (iconKey !== s.name) {
    iconKey = s.name;
    const icon = el("icon");
    write("icon", ["♨", "≈", "≋", "◆", "ϟ", "❄"][r[0]]!);
    icon.style.setProperty(
      "--a",
      "#" + colors[r[0]]!.toString(16).padStart(6, "0"),
    );
    icon.style.setProperty(
      "--b",
      "#" + colors[r[1]]!.toString(16).padStart(6, "0"),
    );
  }
  cast.style.setProperty(
    "--cooldown",
    Math.min(100, (p.cd / s.cooldown) * 100) + "%",
  );
  const danger =
    boss?.warning &&
    Math.hypot(p.x - boss.aim.x, p.z - boss.aim.z) < BOSS_RADIUS;
  el("notice").classList.toggle("danger", !!danger && p.hp > 0 && !end);
  write(
    "notice",
    end
      ? host
        ? "Đã hạ " + kills + " quái"
        : "Chờ chủ phòng chơi lại"
      : !p.hp
        ? "Hồi sinh sau đợt này"
        : phase === "camp" && (sight.zoom || p.channel || mouse || p.cd)
          ? ""
          : phase === "camp"
            ? host
              ? wave
                ? "Đã nhận nguyên liệu · Rèn phép trước đợt mới"
                : "Nhấn Enter vào trận · Có thể thử phép tại đây"
              : "Chờ chủ phòng bắt đầu"
            : danger
              ? "Ra khỏi vòng đỏ!"
              : p.mana < s.mana
                ? "Đang hồi mana…"
                : "",
  );
  if (book.open) preview();
}, STEP);
function draw(t: number) {
  scene.draw(t, world, me());
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
