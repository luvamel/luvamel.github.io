const $ = s => document.querySelector(s);
document.title = $("h1").textContent = SITE.name;
$("#yt").href = SITE.youtubeChannel;
$("#spotify").href = SITE.spotify;
$("#shop").href = SITE.shop;
if (!SITE.youtubeChannelId.includes("YOUR")) {
  const list = "UULF" + SITE.youtubeChannelId.slice(2);
  $("#video").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=${list}" title="latest video" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
}

const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Query } = Matter;
const canvas = $("#toy"), ctx = canvas.getContext("2d");
const dpr = window.devicePixelRatio || 1;
canvas.dataset.pixelRatio = dpr;
const engine = Engine.create();
let W, H, walls = [];
function resize() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  Composite.remove(engine.world, walls);
  const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true });
  walls = [wall(W/2, H+100, W+400, 200), wall(W/2, -100, W+400, 200),
           wall(-100, H/2, 200, H+400), wall(W+100, H/2, 200, H+400)];
  Composite.add(engine.world, walls);
}
resize();
addEventListener("resize", resize);

const scale = Math.min(1, W / 800 + 0.2);
const colors = ["#f6c1c7", "#f8d5b0", "#f5eab0", "#c4e6c3", "#bfd9ee", "#d8c8ea"];
const things = [];
function add(x, y, w, h, extra) {
  const body = Bodies.rectangle(x, y, w, h, { restitution: 0.6, frictionAir: 0.02, chamfer: { radius: 6 } });
  Object.assign(body, { w, h }, extra);
  things.push(body);
  Composite.add(engine.world, body);
}
const letters = [...SITE.name];
const L = Math.min(90, (W - 20) / letters.length);
letters.forEach((ch, i) => {
  if (ch !== " ") add(W/2 + (i - (letters.length-1)/2) * L, H * 0.3, L * 0.9, L * 1.1, { ch, color: colors[i % 6] });
});
SITE.items.forEach((item, i) => {
  const img = new Image(); img.src = item.img;
  const s = item.size * scale;
  add(W * (i + 0.5) / SITE.items.length, H * (0.55 + 0.1 * (i % 2)), s, s, { img });
});

// 2d physics
let last = null, touching = false;
const local = p => {
  const r = canvas.getBoundingClientRect();
  return { x: p.clientX - r.left, y: p.clientY - r.top };
};
function shove(p) {
  const dx = last ? p.x - last.x : 0, dy = last ? p.y - last.y : 0;
  last = p;
  for (const b of things) {
    const ox = b.position.x - p.x, oy = b.position.y - p.y;
    const d = Math.hypot(ox, oy) || 1, reach = 20 + Math.max(b.w, b.h) / 2;
    if (d > reach) continue;
    const k = 1 - d / reach;
    Body.setVelocity(b, { x: b.velocity.x + ox/d*k*2 + dx*k*0.3, y: b.velocity.y + oy/d*k*2 + dy*k*0.3 });
    Body.setAngularVelocity(b, b.angularVelocity + (dx - dy) * k * 0.002);
  }
}
canvas.addEventListener("pointermove", e => { if (e.pointerType !== "touch") shove(local(e)); });
canvas.addEventListener("pointerleave", () => last = null);
// phone physics
canvas.addEventListener("touchstart", e => {
  last = local(e.touches[0]);
  touching = Query.point(things, last).length > 0;
}, { passive: true });
canvas.addEventListener("touchmove", e => {
  if (!touching) return;
  e.preventDefault();
  shove(local(e.touches[0]));
}, { passive: false });
canvas.addEventListener("touchend", () => last = null);


// gravity & tilt
engine.gravity.x = engine.gravity.y = 0;
things.forEach(b => Body.setVelocity(b, { x: Math.random()*2-1, y: Math.random()*2-1 }));
function onTilt(e) {
  if (e.gamma === null) return;
  const clamp = v => Math.max(-1, Math.min(1, v / 45));
  const x = clamp(e.gamma), y = clamp(e.beta);
  const a = screen.orientation?.angle || 0;
  [engine.gravity.x, engine.gravity.y] = a === 90 ? [y, -x] : a === 270 ? [-y, x] : [x, y];
}
if (window.DeviceOrientationEvent && matchMedia("(pointer: coarse)").matches) {
  const btn = $("#tilt");
  btn.hidden = false;
  btn.onclick = async () => {
    // iPhones ask permission, and only after a tap
    if (DeviceOrientationEvent.requestPermission &&
        await DeviceOrientationEvent.requestPermission() !== "granted") return;
    addEventListener("deviceorientation", onTilt);
    btn.hidden = true;
  };
}

function frame() {
  Engine.update(engine, 1000 / 60);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  for (const b of things) {
    const { x, y } = b.position;
    if (b.speed > 30) Body.setVelocity(b, { x: b.velocity.x * 30 / b.speed, y: b.velocity.y * 30 / b.speed });
    if (x < -50 || x > W+50 || y < -50 || y > H+50) Body.setPosition(b, { x: W/2, y: H/2 });
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.angle);
    if (b.img) {
      if (b.img.naturalWidth) ctx.drawImage(b.img, -b.w/2, -b.h/2, b.w, b.h);
    } else {
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w/2, -b.h/2, b.w, b.h);
      ctx.fillStyle = "#3b3445";
      ctx.font = `${b.h * 0.8}px "Times New Roman", serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(b.ch, 0, 2);
    }
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

frame();
