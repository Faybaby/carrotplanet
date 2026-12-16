// The night painting is a single, local 1438 × 810 illustration. Draw the
// occluded edges and cut out the three foreground silhouettes once, at the
// original resolution. Only the compositor moves them, never the photo or text.
function cast(image: HTMLImageElement) {
  const stage = document.createElement("div");
  stage.className = "sky-cast";
  function layer(name: string, x: number, y: number, w: number, h: number) {
    const c = document.createElement("canvas");
    c.className = name;
    c.width = w;
    c.height = h;
    c.style.cssText = `left:${100*x/1438}%;top:${100*y/810}%;width:${100*w/1438}%`;
    const ctx = c.getContext("2d")!;
    ctx.translate(-x, -y);
    stage.append(c);
    return ctx;
  }
  function cut(ctx: CanvasRenderingContext2D, outline: string) {
    ctx.clip(new Path2D(outline));
    ctx.drawImage(image, 0, 0);
  }

  // Back the silhouettes with sky and a continuation of the curved rail.
  // Nothing outside these outlines changes when a head lifts.
  const left = "M986 416C990 389 1004 362 1021 362C1046 362 1056 425 1033 470Q1060 510 1045 535Q1033 569 990 568Q921 561 907 512C849 543 852 516 905 478Q917 454 940 445Q934 424 958 418Q975 411 986 416Z";
  const right = "M1115 460C1094 402 1112 322 1137 322C1163 322 1180 399 1167 451L1187 454C1178 393 1200 329 1233 329C1275 329 1285 433 1248 487Q1291 538 1271 575Q1251 609 1197 605C1151 599 1076 577 1079 515Q1081 480 1115 460Z";
  const hull = "M1099 339C1102 289 1135 248 1177 224C1138 164 1103 34 1132 25C1155 12 1210 120 1223 204Q1261 194 1300 198Q1326 83 1385 0H1437C1430 56 1397 144 1351 210Q1416 239 1438 297V377C1410 459 1326 495 1254 489C1173 482 1105 418 1099 354L1105 354V339Z";
  const back = layer("scenery", 852, 0, 586, 620);
  function sky(path: string, from: number, to: number, colors: string[]) {
    const shape = new Path2D(path);
    const gradient = back.createLinearGradient(0,from,0,to);
    colors.forEach((color,i) => gradient.addColorStop(i/(colors.length-1),color));
    back.fillStyle = back.strokeStyle = gradient;
    back.lineWidth = path === hull ? 11 : 6;
    back.fill(shape);
    back.stroke(shape);
  }
  sky(hull,0,500,["#000314","#01081c","#02152b","#092947","#10315b","#104272"]);
  sky(left,360,535,["#0c334e","#0c2e45","#10344e","#10415c","#14516b"]);
  sky(right,430,575,["#123653","#0d3356","#10395a","#0e365c"]);
  back.save();
  // Continue the narrow rim and its shadow under both chins.
  back.clip(new Path2D("M906 530H1044V555Q1002 586 934 560Z M1083 541Q1206 569 1278 563L1261 596Q1239 616 1180 608L1129 595L1090 565Z"));
  const track = new Path2D("M890 539Q1090 549 1288 609");
  back.fillStyle = "#35254b";
  back.fill(new Path2D("M890 539Q1090 549 1288 609V632H890Z"));
  back.strokeStyle = "#928e7f";
  back.lineWidth = 9;
  back.stroke(track);
  back.strokeStyle = "#afaaa0";
  back.lineWidth = 1;
  back.stroke(new Path2D("M890 535Q1090 545 1288 605"));
  back.restore();
  function shoulder(ctx: CanvasRenderingContext2D, path: string, color: string) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }
  shoulder(back, "M946 567Q970 530 994 574Z","#d6c7bc");
  shoulder(back, "M1132 602Q1164 559 1201 609Z","#cebcb4");

  const ship = layer("mothership", 1088, 0, 350, 500);
  cut(ship, hull);
  // Fill the sections of hull behind the ears without stretching the lights.
  ship.save();
  ship.clip(new Path2D("M1100 358Q1138 281 1168 356L1197 345Q1232 309 1265 344L1300 348V492H1100Z"));
  ship.drawImage(image,1109,316,58,6,1109,316,58,23);
  ship.drawImage(image,1262,326,40,9,1197,326,72,10);
  for (let x = 1100; x < 1300; x += 20) {
    ship.drawImage(image,1281,336,20,21,x,336,20,21);
  }
  ship.drawImage(image,1295,357,22,102,1100,357,200,102);
  ship.drawImage(image,1287,459,12,29,1100,459,200,33);
  const shade = ship.createLinearGradient(1110, 0, 1300, 0);
  shade.addColorStop(0, "#0c162720");
  shade.addColorStop(.7, "#101d3e62");
  shade.addColorStop(1, "#101d3e00");
  ship.fillStyle = shade;
  ship.fillRect(1099,357,201,135);
  ship.restore();
  // The pivot for each suit is near the waist. Their heads lift on different
  // cycles, while the foreground, including the carrots, remains stationary.
  const suit = layer("pilot-suit", 892, 544, 164, 132);
  cut(suit, "M929 591L948 565Q966 563 996 571L1022 620L1049 649Q1050 675 1020 660L1010 672L932 670L921 645Q891 654 897 626Z");

  const pilot = layer("pilot", 855, 350, 205, 224);
  cut(pilot, left);
  const body = layer("bot-suit",1092,583,205,174);
  cut(body, "M1122 617L1137 595L1205 607L1226 631L1250 680L1292 725Q1292 760 1262 744L1237 723L1229 755L1182 750L1148 687L1120 667L1165 636L1124 623Z");

  const bot = layer("bunnybot",1071,315,214,300);
  cut(bot, right);
  const leaves = layer("leaves", 913,539,90,120);
  cut(leaves, "M921 552Q939 543 951 555L961 553L963 590Q973 586 981 600L995 649Q954 620 953 599L959 592Z");
  const carrot = layer("tip", 1260,553,36,37);
  cut(carrot, "M1264 555Q1282 560 1294 566L1292 580Z");
  return stage;
}

export function initSky(scene: HTMLElement) {
  const banner = scene.closest<HTMLElement>(".hero-keyart")!;
  const image = scene.querySelector("img")!;
  const toggle = banner.querySelector<HTMLButtonElement>(".sky-toggle")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;
  let ready = false;
  let paused = false;
  try { paused = localStorage.getItem("carrot:sky") === "paused"; } catch {}
  function updateToggle() {
    toggle.title = paused ? "Play sky animation" : "Pause sky animation";
    toggle.setAttribute("aria-label", toggle.title);
    toggle.toggleAttribute("data-still", paused);
  }
  updateToggle();
  toggle.hidden = false;
  const sync = () => {
    const playing = !paused && visible && !document.hidden && !reduced.matches && document.documentElement.dataset.theme === "dark";
    banner.toggleAttribute("data-paused", !playing);
    if (!playing || ready || !image.complete || image.naturalWidth !== 1438 || image.naturalHeight !== 810) return;
    ready = true;
    if (window.Path2D && CSS.supports("width","1cqh") && document.createElement("canvas").getContext("2d")) scene.append(cast(image));
  };
  toggle.addEventListener("click", () => {
    paused = !paused;
    try { localStorage.setItem("carrot:sky", paused ? "paused" : "playing"); } catch {}
    updateToggle();
    sync();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(banner);
  }
  image.addEventListener("load", sync, { once: true });
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  new MutationObserver(sync).observe(document.documentElement, { attributes:true, attributeFilter:["data-theme"] });
  sync();
}
