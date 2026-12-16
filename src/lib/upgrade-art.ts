// Original field-guide illustrations. Each item occupies its own 100-unit square.
// Shared materials keep the scale of trim, rubber, glass and soft white shells consistent.
const materials: Record<string, string[]> = {
  shell: ["#fff", "#fff8ed", "#c4d7f0", "#9595c9"],
  metal: ["#fff", "#c5f3ff", "#73acd8", "#6666aa"],
  rim: ["#ecebff", "#a69ee7", "#7c63ca", "#514292"],
  mint: ["#edfff8", "#95f7dc", "#43c7c5", "#287aa6"],
  orange: ["#ffeb75", "#ffa825", "#ff7524", "#ce3e27"],
  gold: ["#fff9a1", "#ffdc59", "#ffa228", "#d76b21"],
  pink: ["#fff0dd", "#ffb6ac", "#ff7f92", "#d64777"],
  blue: ["#b2fdff", "#51cfff", "#2581ee", "#4542a4"],
  grass: ["#eeff75", "#aeeb3c", "#4fc446", "#168861"],
  leaf: ["#a9ff78", "#63da46", "#10aa59", "#087169"],
  tire: ["#817abc", "#504880", "#342c60", "#201e44"],
  glass: ["#516595", "#24284d", "#10132e", "#283670"],
  violet: ["#ffe2ff", "#cfa0ff", "#9565f6", "#6140b3"],
  sand: ["#ffecae", "#f8bb68", "#c27537", "#824339"],
};
const gradients = Object.entries(materials).map(([id, stops]) => {
  const colors = stops.map((c, i) => `<stop offset="${[0, 40, 78, 100][i]}%" stop-color="${c}"/>`).join("");
  return `<linearGradient id="${id}" x2=".24" y2="1">${colors}</linearGradient>
  <radialGradient id="${id}Ball" cx=".29" cy=".21" r=".82">${colors}</radialGradient>`;
}).join("");
const ink = "#292342";
const paint = (value: string) => value.startsWith("#") || value === "none" ? value : `url(#${value})`;
const style = (fill: string, width: number, stroke: string) =>
  `fill="${paint(fill)}" stroke="${width ? paint(stroke) : "none"}" stroke-width="${width}"`;
const p = (d: string, fill: string, width = 2.2, stroke = ink) =>
  `<path d="${d}" ${style(fill, width, stroke)}/>`;
const line = (d: string, color = "#fff", width = 2.5) => p(d, "none", width, color);
const oval = (x: number, y: number, rx: number, ry: number, fill: string, w = 2, s = ink) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${style(fill, w, s)}/>`;
const dot = (x: number, y: number, r: number, fill: string, w = 0) => oval(x, y, r, r, fill, w);
const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, sw = 2.2, stroke = ink) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${style(fill, sw, stroke)}/>`;
const group = (transform: string, art: string) => `<g transform="${transform}">${art}</g>`;
const at = (x: number, y: number, art: string, scale = 1, angle = 0) =>
  group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`, art);
const mirror = (art: string) => art + group("translate(100 0) scale(-1 1)", art);
const star = (x: number, y: number, scale = 1) =>
  at(x, y, p("M0 -11Q1 -2 8 0Q1 2 0 11Q-2 2 -8 0Q-2 -2 0 -11", "#fffbaa", 1.6, "#ffae35"), scale);
const tube = (d: string, width: number, color: string) =>
  line(d, ink, width + 4) + line(d, color, width);
// Organic parts
const leaf = (color: string) =>
  p("M0 1Q-14 -9 -4 -22Q8 -21 6 -11Q6 -6 0 1Z", color, 1.9, "#144e44") +
  line("M-3 -17Q-5 -13 -3 -10", "#ecff8e", 2);
const greens = at(0, 0, leaf("leaf"), 1.1, -44) + at(0, 0, leaf("leaf"), 1, 66) +
  at(0, 0, leaf("grass"), 1.18, 20);
const root = p("M-16 8C-18 -8 17 -8 16 8Q15 24 3 39Q0 43 -3 39Q-15 24 -16 8Z", "orangeBall", 2.1, "#843827") +
  line("M-11 9Q-10 3 -5 2", "#fff39a", 3) +
  line("M14 12L6 13M-11 22L-5 23M6 29L3 29", "#cd4b22", 2.6);
const carrot = root + at(0, -2, greens);
const ear = p("M-5 1C-10 -6 -11 -34 -1 -35C9 -36 10 -10 5 1Z", "shell", 2.1) +
  oval(0, -16, 4.3, 14.8, "pink", 0) + line("M-5 -23Q-5 -31 -1 -32", "#fff", 1.6);
const ears = (x: number, y: number, size = 1) => mirror(at(x, y, ear, size, -12));
const face = rect(-21, -12, 42, 24, 9, "glass", 2) +
  oval(-10, -1, 3.1, 4.4, "#fff", 0) + oval(10, -1, 3.1, 4.4, "#fff", 0) +
  line("M-4 4Q0 8 4 4", "#b4ffff", 2.2);
const wheel = oval(0, 0, 12, 14, "tire", 2.4) + oval(2, 0, 9, 12.5, "tireBall", 1.5) +
  oval(3, 0, 6.5, 8, "shell", 1.6) + dot(4, 0, 3.7, "goldBall", 1) +
  line("M-8 -8L-5 -9M-10 -2L-7 -3", "#aea7d9", 1.6);

// Station console and hand tools
const terminal = ears(39, 34, .82) + rect(21, 77, 58, 14, 6, "rim") +
  rect(28, 62, 44, 23, 5, "shell") + rect(38, 73, 24, 5, 2, "tire", 0) +
  rect(15, 27, 70, 43, 12, "shell") + rect(21, 32, 58, 32, 8, "glass") +
  p("M39 50L50 38L61 50H55V57H45V50Z", "grass", 1.5, "#e7ffa7") +
  mirror(dot(29, 49, 2.2, "#85fff2") + dot(29, 55, 1.6, "#5893c3")) +
  p("M22 66H78L85 77Q86 82 81 82H19Q14 82 15 77Z", "orange") +
  line("M28 73H44", "#fff7cf", 4) + dot(68, 74, 4, "mintBall", 1.2) +
  star(87, 21, .85);
const pitchfork = group("translate(0 3) rotate(-144 50 50)",
  rect(45, 24, 10, 40, 5, "sand") + line("M48 30V59", "#ffe590", 2) +
  p("M46 27Q30 17 36 6Q50 2 64 6Q70 17 54 27ZM50 20Q58 17 58 12H42Q42 17 50 20Z", "mint") +
  rect(42, 54, 16, 12, 4, "gold") + line("M44 57H55") +
  p("M24 90V65Q24 61 30 61H70Q76 61 76 65V90Q73 96 69 90L67 70H62L61 92Q58 97 55 92L54 70H46L45 92Q42 97 39 92L38 70H33L31 90Q27 96 24 90Z", "metal") +
  line("M30 65H70M29 69V79M43 70V81M58 70V81M72 69V79", "#fffef5", 2.1)) + star(23, 29) + star(77, 63, .68);
const vacuum = group("rotate(-43 50 50)",
  tube("M58 41Q78 41 78 50V74Q78 80 65 80", 6, "#55508d") +
  rect(38, 18, 24, 28, 5, "blue") +
  [23,30,37].map(y => rect(35, y, 30, 6, 3, "blue", 1.5)).join("") +
  p("M37 22L30 12Q50 4 70 12L63 22Z", "shell") + oval(50, 12, 21, 6, "blue") +
  oval(50, 11, 16, 3.8, "glass", 0) +
  rect(31, 38, 38, 41, 10, "metal") + rect(36, 45, 28, 25, 5, "blueBall", 1.6) +
  rect(29, 38, 42, 9, 4, "orange") + line("M40 50V61", "#dfffff", 3) +
  rect(26, 64, 48, 22, 8, "shell") + rect(26, 71, 48, 17, 7, "blue") +
  rect(29, 80, 42, 10, 5, "orange") + rect(41, 60, 18, 10, 4, "tire", 1.6) +
  dot(46, 65, 2.7, "#7dffcf") + dot(54, 65, 2.7, "#ffac71")) +
  at(16, 36, carrot, .39, -50) + star(56, 13, .84) + star(18, 60, .54);

// Dark belt lanes with pale rails, and the wheeled Bunnybot family
const conveyor = group("translate(0 5)",
  p("M7 53L67 29L93 38V56L32 82L7 71Z", "rim") +
  p("M7 53L32 63V82L7 71Z", "shell") +
  p("M7 53L68 28L93 38L32 64Z", "glass") +
  [16,29,42,55].map((x, i) => line(`M${x} ${50-i*5.4}l23 9`, "#696e96", 3)).join("") +
  tube("M8 52L68 27", 5, "#fdf4de") + at(64, 28, carrot, .6, 46) + at(33, 42, carrot, .65, 52) +
  tube("M32 63L93 37", 6, "#f6fdff") +
  [0, 1, 2, 3].map(i => dot(42 + 14*i, 68 - 6*i, 4.1, "goldBall", 1.4)).join("") +
  line("M14 61L25 66", "#8174bb", 3));
const splitter = p("M12 30L50 16L88 30V45L63 57V83L50 90L37 83V57L12 45Z", "rim") +
  p("M7 26L22 16L50 32L78 16L93 26L62 47V75L50 82L38 75V47Z", "glass") +
  mirror(tube("M7 28L38 47V76", 5, "#eaf4ff") + tube("M22 16L50 31", 4, "#eaf4ff") +
    p("M14 13L36 15L29 19L42 27L36 33L23 24L20 31Z", "gold", 1.7)) +
  rect(32, 32, 36, 26, 9, "shell") + rect(37, 36, 26, 16, 6, "mint", 1.6) +
  dot(50, 44, 4, "#efffff") + line("M45 70L50 65L55 70", "#ffdb53", 3.5);
const bunnybot = group("rotate(-6 50 52)",
  at(22, 73, wheel, 1.17) + at(77, 68, wheel, .93) + ears(37, 39, .93) +
  p("M15 49Q15 34 29 33L56 30Q83 27 84 45V59Q84 70 70 74L35 79Q13 81 15 63Z", "shellBall") +
  p("M62 46Q82 36 82 45V61Q80 68 62 70Z", "metal", 0) +
  rect(13, 37, 55, 37, 14, "shell") + rect(17, 41, 47, 29, 11, "mint", 0) +
  at(40, 55, face, .99) + dot(74, 52, 4, "orangeBall", 1.2) +
  at(66, 75, wheel, 1.19) + at(33, 80, wheel, .85) + at(15, 64, carrot, .45, 54));
const dock = p("M5 60L50 39L95 60V68L50 92L5 69Z", "blue") +
  p("M5 60L50 38L95 60L50 83Z", "mint") +
  mirror(line("M20 53L65 75M35 45L80 68", "#edffff", 2.2)) +
  p("M24 65V57L37 53L37 59ZM76 65V57L63 53L63 59Z", "rim", 1.5) +
  rect(30, 39, 40, 28, 8, "rim") + rect(29, 36, 42, 23, 8, "shell") +
  at(50, 48, face, .68) + ears(34, 37, .66) +
  rect(38, 15, 24, 23, 7, "#60ded8", 2) + at(50, 23, carrot, .32, 22) +
  line("M42 21V29", "#e2ffff", 2.1) + rect(35, 13, 30, 7, 3, "gold") +
  rect(30, 32, 40, 8, 3, "violet") + star(85, 38, .88);
const rockets = group("rotate(44 50 50)",
  oval(50, 86, 9, 16, "orange", 2, "#fa6a2a") +
  p("M43 81Q43 90 50 98Q57 90 57 81Z", "#fffac5", 0) +
  rect(37, 61, 26, 19, 6, "mint") + rect(42, 70, 16, 11, 3, "metal") +
  mirror(p("M36 49Q19 61 28 80L41 69Z", "grass")) +
  p("M50 3C41 10 26 45 32 65Q50 71 68 65C74 45 59 10 50 3Z", "orange") +
  line("M36 44Q37 34 44 21", "#fff5af", 3.2) +
  line("M57 18L51 19M64 35L56 36", "#d15222", 2.6) +
  rect(30, 53, 40, 6, 2, "gold", 1.5) + rect(30, 64, 40, 7, 3, "gold", 1.6)) +
  star(36, 22) + star(79, 69, .72) + dot(11, 89, 4, "#fff1cb") + dot(8, 78, 3, "#9ce1ff");
const grip = at(50, 43, carrot, 1.31, 6) +
  mirror(p("M32 45Q18 45 12 56L16 73L30 81L39 72L27 65L25 56Z", "metal") +
    oval(19, 66, 11, 11, "mintBall") + dot(19, 66, 5.3, "tire", 1.5) +
    p("M9 74L21 79L16 91L5 83Z", "shell")) + star(85, 29) + star(14, 42, .61);

// Planting actions share the green two-leaf sprout from the tool selector.
const sprout = line("M0 9Q1 -3 -4 -7", "#136546", 6) +
  line("M0 9Q1 -3 -4 -7", "#aadc4d", 2.8) +
  at(-1, 0, leaf("leaf"), 1, -51) + at(0, -2, leaf("grass"), 1.12, 52);
const seed = at(0, 0, p("M0 -9Q14 4 2 9Q-12 9 0 -9Z", "sand") +
  line("M-2 2L-1 0", "#fff0bc", 1.8));
const seeds = group("rotate(-14 47 48)",
  rect(18, 19, 57, 67, 8, "shell") + rect(17, 16, 59, 12, 4, "grass") +
  line("M24 20H67", "#e7ff92", 2) + rect(17, 74, 59, 12, 4, "leaf") +
  dot(46, 51, 20, "goldBall", 1.7) + at(46, 55, sprout, .85) +
  line("M34 63Q46 60 58 63", "#7e4b33", 3.7)) +
  at(79, 64, seed, 1.28, 34) + at(67, 80, seed, 1.22, -26) + at(87, 82, seed, 1, 42) +
  star(11, 55, .65);
const rake = group("rotate(39 50 50)",
  rect(45, -1, 10, 67, 4, "orange") + line("M48 17V51", "#fff683", 2.3) +
  rect(43, -2, 14, 23, 6, "mint") + rect(42, 14, 16, 6, 3, "leaf") +
  p("M26 68L45 51H55L74 68H62L50 59L38 68Z", "metal") +
  rect(43, 44, 14, 11, 4, "grass") +
  [17,28,39,50,61,72,83].map(x => p(`M${x-4} 72h8v10q0 9 -9 8l-1 -3l2 -6Z`, "metal", 2)).join("") +
  rect(11, 64, 78, 12, 5, "mint") + line("M16 68H80", "#eeffde", 2.6) +
  rect(44, 63, 12, 14, 3, "gold")) + at(77, 70, sprout, .73, 12);

// A single tower for placement. Its upgrade highlights the expanded footprint.
const tower = rect(20, 72, 60, 16, 7, "rim") + oval(50, 74, 30, 10, "shell") +
  p("M31 74L39 31H61L69 74Q50 83 31 74Z", "shell") +
  p("M44 41H56L59 68Q50 72 41 68Z", "mint", 1.6) +
  line("M50 47V62", "#edff91", 4) +
  oval(50, 24, 13, 16, "grassBall") + at(50, 19, sprout, .66) +
  rect(30, 28, 40, 10, 5, "leaf") + rect(27, 36, 46, 7, 3, "gold") +
  line("M33 71L39 71M61 71L67 71", "#5e6b99", 2.8);
const planting = tower + at(19, 74, sprout, .8, -12) + at(80, 72, sprout, .67, 13) +
  star(80, 23, .91) + star(19, 46, .72);
const reach = oval(50, 67, 46, 24, "mintBall", 2.4, "#77eff7") +
  oval(50, 67, 32, 16, "leaf", 2.3, "#ddffa9") +
  mirror(p("M2 49L11 34L11 40L26 36L26 45L13 48L15 54Z", "gold") +
    line("M15 57Q7 66 17 72", "#f1fff3", 2.3)) +
  at(14, 6, tower, .72) + line("M40 82L50 88L60 82", "#fff", 2.7);
const solarWing = p("M4 29L13 17H30L37 29L29 48H12Z", "blue", 3) +
  line("M13 18L29 47M29 18L12 47M5 29H36", "#a3c8ff", 1.8) + dot(21, 29, 4, "gold", 1);
const drop = p("M0 -9Q14 9 0 10Q-14 9 0 -9Z", "blueBall", 1.8, "#26417d") +
  line("M-3 2V4", "#d0faff", 2);
const sprinkler = group("rotate(-9 50 50)",
  rect(20, 26, 60, 10, 4, "metal") + mirror(solarWing) +
  rect(34, 16, 32, 34, 11, "shell") + rect(37, 40, 26, 13, 5, "tire") +
  rect(34, 47, 32, 9, 4, "gold") + at(50, 27, drop, .85) +
  mirror(line("M43 60Q30 61 26 68", "#78e6ff", 3.5) + at(22, 80, drop, .8, 23)) +
  line("M50 61V68", "#95f4ff", 3.2) + at(50, 83, drop, 1)) + star(78, 63, .65);
const seedbot = at(0, 0, carrot, 1.15) + rect(-22, 4, 44, 16, 7, "shell") +
  at(0, 12, face, .84) + rect(-10, 30, 20, 8, 3, "orange") +
  rect(-11, 36, 22, 8, 3, "tire") + line("M-7 38H7", "#ffdf8d", 2.1);
const seedbots = at(33, 50, seedbot, .86, -20) + at(69, 31, seedbot, .88, 12) +
  line("M57 77L55 82M69 77L68 88M81 71L83 78", "#9cfaea", 3.5) + star(14, 20, .78) +
  oval(29, 92, 13, 3, "sand", 1.4);
const nest = rect(12, 51, 76, 33, 16, "grass") + oval(50, 68, 38, 19, "mint") +
  oval(50, 52, 38, 18, "tire") + at(32, 34, seedbot, .7, -19) + at(65, 29, seedbot, .75, 14) +
  p("M12 48Q46 75 88 48L87 65Q50 90 13 65Z", "shell") +
  p("M10 44Q48 67 90 44V54Q51 76 10 54Z", "grass") +
  rect(36, 58, 28, 21, 9, "glass") + at(50, 70, sprout, .46) +
  mirror(at(13, 78, leaf("grass"), .74, -31)) + star(83, 15, .62);

// The tracked harvester uses a comb in front of the treads.
const comb = [0, 9, 18, 27, 36].map(x =>
  tube(`M${x} 0q-3 13 -8 12q-4 0 -2 -6`, 3.7, "#8ccae6")).join("") +
  rect(-5, -4, 47, 8, 4, "metal") + dot(-4, 0, 3.6, "goldBall", 1) + dot(40, 0, 3.6, "goldBall", 1);
const rabbitor = group("translate(0 3) skewY(-9)",
  rect(34, 66, 61, 26, 12, "tire") + rect(48, 70, 43, 18, 9, "metal", 1.6) +
  [56, 69, 82].map(x => dot(x, 79, 5.6, "shell", 1.4) + dot(x, 79, 3.3, "orange")).join("") +
  rect(56, 39, 32, 24, 5, "blue") + at(73, 47, carrot, .37, 32) +
  rect(55, 38, 34, 7, 3, "orange") + rect(15, 56, 77, 16, 7, "shell") +
  line("M69 62H80M69 66H80", "#36506a", 2) + rect(19, 33, 44, 29, 8, "shell") +
  at(37, 47, face, .87) + at(29, 36, ear, .83, -9) + at(51, 35, ear, .8, 7) +
  rect(14, 28, 52, 9, 4, "mint") + rect(13, 65, 48, 12, 6, "mint") +
  dot(22, 71, 2.4, "#fffbcd") + dot(52, 71, 2.4, "#fffbcd") +
  tube("M19 72L14 82H51L57 73", 5, "#6bddce") + at(15, 82, comb));

// Garage vehicles
const roller = rect(0, -8, 52, 16, 7, "orange") +
  [12,25,38].map(x => line(`M${x} -7V7`, "#493c69", 3.5)).join("") +
  oval(3, 0, 6, 8, "goldBall");
const pushRaker = tube("M52 51L22 29H10", 4, "#dceeff") + tube("M6 33L22 27", 5, "#f89c33") +
  rect(24, 57, 61, 19, 8, "tire") + at(28, 72, wheel, .91) + at(52, 75, wheel, .86) +
  rect(28, 43, 62, 23, 8, "gold") + rect(23, 31, 38, 20, 6, "shell") +
  at(41, 20, carrot, .35, -25) + rect(20, 29, 45, 9, 4, "orange") +
  at(66, 48, ear, .82, -10) + at(85, 46, ear, .79, -7) +
  at(51, 78, roller, .86, -14) +
  group("translate(75 56) rotate(-9)", rect(-20, -14, 40, 28, 9, "gold") + at(1, 0, face, .7));
const seat = rect(-11, -16, 22, 27, 7, "orange") + rect(-11, 5, 27, 9, 4, "gold");
const steering = tube("M0 0L6 14", 4, "#a4adc9") + oval(0, 0, 8, 3, "tire", 1.8);
const buggy = group("rotate(-7 50 54)",
  tube("M19 52L22 24Q23 20 28 20H56Q61 20 64 26L75 48", 5, "#83eee0") +
  at(28, 39, seat) + at(56, 44, steering, .94, 23) +
  rect(11, 47, 77, 25, 10, "mint") + line("M28 53H58", "#e8fff6", 4) +
  at(25, 71, wheel, 1.3) + at(80, 70, wheel, 1.18) +
  at(74, 51, ear, .68, -17) + at(86, 52, ear, .67, -2) +
  rect(54, 44, 40, 24, 10, "shell") + at(75, 55, face, .65) +
  rect(53, 65, 41, 8, 4, "gold") + at(53, 73, wheel, 1.13));
const tractor = rect(18, 46, 67, 28, 9, "mint") + rect(57, 30, 29, 23, 5, "shell") +
  at(70, 27, carrot, .55, 28) + at(80, 29, carrot, .43, 47) + rect(54, 32, 36, 9, 4, "orange") +
  at(76, 69, wheel, 1.36) + at(42, 37, seat) + at(19, 42, steering, .84, -20) +
  rect(8, 48, 56, 23, 9, "mint") + at(23, 50, ear, .65, -15) + at(41, 49, ear, .64, 10) +
  rect(5, 46, 49, 23, 9, "mint") + at(29, 58, face, .74) +
  at(15, 74, comb, 1.15) + line("M61 51H73M61 56H73", "#366480", 2);
const shuttle = group("rotate(-4 50 50)",
  rect(10, 57, 80, 19, 7, "shell") + line("M15 68H83", "#faa33f", 4) +
  at(24, 75, wheel) + at(73, 74, wheel) + at(21, 43, seat, 1, -6) +
  at(45, 42, seat, 1, -6) + at(63, 43, steering, .89, 19) +
  tube("M12 61V26M77 25L82 59", 4, "#e3ebff") +
  p("M6 26Q6 15 15 15H70Q80 15 85 26L80 29H10Z", "shell") + line("M9 26H78", "#a4e3ff", 3) +
  tube("M11 55H82", 5, "#76cbfa") +
  rect(73, 48, 22, 24, 9, "shell") + at(79, 53, ear, .52, -13) + at(90, 54, ear, .53, 4) +
  dot(80, 59, 1.9, ink) + dot(90, 59, 1.9, ink) + line("M83 64Q85 66 87 64", "#f58167", 1.8));
const express = group("rotate(-9 50 50)",
  line("M9 31H22M6 40H32M10 66H24", "#9cfaff", 4) +
  rect(26, 33, 61, 35, 11, "blue") + rect(21, 59, 70, 13, 5, "metal") +
  at(33, 73, wheel, 1.05) + at(77, 74, wheel, 1.1) + at(58, 36, ear, .84, -34) +
  at(73, 34, ear, .84, -25) + rect(18, 27, 66, 30, 11, "shell") +
  rect(24, 33, 13, 15, 4, "glass", 1.6) + rect(40, 33, 11, 15, 4, "glass", 1.6) +
  rect(55, 33, 27, 17, 6, "glass", 1.8) + line("M58 37L72 37", "#81daf9", 2.7) +
  p("M17 52H80Q94 54 93 67H55L46 60H17Z", "blue") +
  line("M17 57H44L53 63H68", "#ffe97a", 3.5) + dot(84, 61, 4, "goldBall", 1) +
  dot(74, 61, 3.5, "goldBall", 1));

// Three carrots on the reels trigger Safe Harvest. Teleports pair a map pin with a paid route.
const shrine = ears(37, 34, .79) + rect(21, 30, 58, 57, 10, "shell") +
  rect(15, 69, 70, 21, 7, "pink") + rect(16, 25, 68, 14, 5, "violet") +
  rect(23, 24, 54, 11, 5, "gold") + line("M30 28H70", "#fff6b9", 3) +
  rect(16, 40, 68, 30, 5, "tire") +
  [30,50,70].map(x => rect(x - 9, 44, 18, 22, 3, "#fffdeb", 0) + at(x, 53, carrot, .31, 17)).join("") +
  rect(33, 74, 34, 7, 3, "violet", 1.8) + star(11, 32) + star(88, 23, .79);
const teleport = rect(10, 67, 80, 19, 9, "rim") + oval(50, 71, 40, 14, "shell") +
  oval(50, 70, 30, 9, "blue", 2, "#28386e") + oval(50, 69, 24, 6, "mint", 2, "#afffff") +
  mirror(line("M22 57V44M30 53V29", "#6ceeff", 3.5)) +
  p("M50 65C39 55 27 42 27 29A23 23 0 1 1 73 29C73 42 58 59 50 65Z", "violetBall") +
  dot(50, 29, 15, "glass", 1.6) + at(50, 26, carrot, .39, 24) +
  dot(77, 67, 16, "orangeBall", 2.4) + dot(79, 66, 13.5, "goldBall", 1.6) +
  line("M83 60Q74 57 74 63Q74 66 79 66Q84 66 84 70Q84 75 74 72M79 57V75", "#ad541e", 2.7) +
  star(81, 32, .89) + star(13, 29, .68);

// Derive both CSS coordinates and image layout from the same ordered collection.
const items = {
  bunny_terminal: terminal, pitchfork_power: pitchfork, suction_power: vacuum,
  conveyor_belts: conveyor, splitter, bunnybots: bunnybot, dock_zone: dock,
  carrot_rockets: rockets, giant_grip: grip, rabbitor,
  seeds, rake, planting_pylon: planting, pylon_reach: reach,
  sprinkler_satellites: sprinkler, seedbot_nest: nest, seedbots,
  push_raker: pushRaker, buggy, tractor, shuttle, burrow_express: express,
  safe_harvest: shrine, paid_teleports: teleport,
};
const columns = 6;
const rows = Math.ceil(Object.keys(items).length / columns);
const cells = Object.entries(items).map(([id, art], index) => ({
  id, art, x: index % columns, y: Math.floor(index / columns),
}));
const offsets = new Map(cells.map(({ id, x, y }) => [
  id, `${x * 100 / (columns - 1)}% ${Number((y * 100 / (rows - 1)).toFixed(5))}%`,
]));
export const atlasSize = `${columns * 100}% ${rows * 100}%`;
export function iconStyle(id: string) {
  const position = offsets.get(id);
  if (!position) throw new Error(`Missing upgrade illustration for ${id}`);
  return `background-position:${position}`;
}

export const atlasWidth = columns * 160;
export function renderAtlas() {
  // Leave a gutter for subpixel rounding at non-integer browser zoom.
  const sprites = cells.map(({ x, y, art }) => at(x * 100 + 3, y * 100 + 3, art, .94));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${atlasWidth * 2}" height="${rows * 320}"
    viewBox="0 0 ${columns * 100} ${rows * 100}" stroke-linecap="round" stroke-linejoin="round">
    <defs>${gradients}</defs>${sprites.join("")}</svg>`;
}
