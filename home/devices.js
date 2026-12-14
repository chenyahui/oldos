// Draw on a low-resolution grid so the three machines share the same pixel scale.
function paint(canvas, draw) {
  const ctx = canvas.getContext("2d");
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  function box(x, y, w, h, r, color) {
    rect(x + r, y, w - r * 2, h, color);
    rect(x, y + r, w, h - r * 2, color);
    for (let i = 1; i < r; i++) {
      rect(x + r - i, y + i, w - 2 * (r - i), 1, color);
      rect(x + r - i, y + h - i - 1, w - 2 * (r - i), 1, color);
    }
  }
  function image(src, x, y, w, h) {
    const img = new Image();
    img.src = src;
    ctx.imageSmoothingQuality = "high";
    return img.decode().then(() => ctx.drawImage(img, x, y, w, h));
  }
  function shadow(radius) {
    for (let x = -radius; x <= radius; x++) {
      const height = Math.round(4 * Math.sqrt(1 - (x / radius) ** 2));
      for (let y = -height; y <= height; y++)
        if ((x + y) % 2 === 0) rect(60 + x, 91 + y, 1, 1, "#9999ab");
    }
  }
  draw(rect, box, image, shadow);
}

const ink = "#101017";
paint(document.querySelector("#xp"), async (r, b, img, shadow) => {
  shadow(50);
  // CRT swivel base, case and recessed bezel
  b(31, 81, 58, 12, 2, ink);
  b(33, 82, 54, 9, 1, "#a49e92");
  r(34, 87, 51, 2, "#eeeade");
  b(39, 79, 42, 9, 2, ink);
  r(41, 81, 38, 5, "#837f78");
  b(12, 7, 96, 77, 4, ink);
  b(14, 9, 92, 73, 3, "#99978f");
  b(14, 9, 90, 71, 2, "#e2dfce");
  r(17, 9, 85, 2, "#fffef1");
  r(14, 12, 2, 66, "#fffef1");
  b(19, 14, 81, 58, 3, "#fffef6");
  b(19, 14, 80, 57, 3, "#87847b");
  b(21, 16, 77, 54, 3, ink);
  await img("winxp/assets/Bliss.bmp", 23, 18, 73, 50);
  r(23, 65, 73, 3, "#1953cf");
  r(23, 65, 13, 3, "#45ac30");
  r(24, 66, 7, 1, "white");
  for (let i = 0; i < 3; i++) {
    r(25, 20 + i * 8, 3, 3, ["#dceeff", "#6ca6c8", "#f7d460"][i]);
    r(24, 24 + i * 8, 5, 1, "#fff");
  }
  r(20, 75, 11, 3, "#77766e");
  for (let x = 67; x < 83; x += 4) r(x, 76, 2, 2, "#797970");
  b(88, 74, 9, 6, 1, ink);
  r(89, 75, 7, 3, "#bab9ad");
  r(91, 76, 3, 1, "#62ff35");
});

paint(document.querySelector("#leopard"), async (r, b, img, shadow) => {
  shadow(43);
  for (let i = 0; i < 14; i++) {
    const x = 49 - Math.floor((i * i) / 26);
    r(x, 78 + i, 120 - 2 * x, 1, ink);
    r(
      x + 2,
      78 + i,
      116 - 2 * x,
      1,
      ["#676876", "#999aa8", "#c2c4ce", "#edf0f6"][i >> 2]
    );
  }
  r(41, 91, 38, 2, ink);
  b(2, 9, 116, 71, 4, ink);
  b(4, 11, 112, 67, 3, "#b6b7c1");
  b(4, 11, 112, 56, 2, "#212029");
  r(4, 64, 112, 3, "#17161d");
  r(4, 67, 112, 1, "#f3f5ff");
  r(4, 68, 112, 7, "#d4d5de");
  r(59, 12, 2, 1, "#62626b");
  b(57, 71, 6, 5, 1, ink);
  r(61, 69, 2, 2, ink);
  r(62, 72, 1, 2, "#d4d5de");
  await img("osx-Leopard/assets/Aurora.jpg", 8, 15, 104, 48);
  r(8, 15, 104, 2, "#eee6f1");
  r(10, 15, 2, 2, ink);
  for (let i = 14; i < 44; i += 6) r(i, 16, 4, 1, "#62626b");
  r(29, 60, 62, 3, "#ddddee88");
  const icons =
    "Finder Mail Safari Address iCal-empty iTunes iPhoto Preferences Trash".split(
      " "
    );
  icons.forEach((name, i) =>
    img("osx-Leopard/assets/" + name + ".png", 30 + i * 7, 56, 6, 6)
  );
});

paint(document.querySelector("#phone"), async (r, b, img, shadow) => {
  shadow(31);
  r(72, 1, 8, 2, ink);
  r(34, 15, 3, 7, ink);
  r(34, 26, 3, 4, ink);
  r(34, 34, 3, 4, ink);
  b(36, 2, 48, 91, 5, ink);
  b(37, 3, 46, 89, 5, "#a5a5af");
  b(38, 4, 44, 87, 4, "#15151d");
  r(55, 9, 10, 2, "#51515b");
  r(49, 9, 2, 2, "#4f5481");
  b(55, 79, 10, 10, 3, "#35353e");
  b(56, 80, 8, 8, 2, ink);
  b(58, 82, 4, 4, 1, "#ccc");
  r(59, 83, 2, 2, ink);
  await img("iphone4/assets/100.png", 40, 16, 40, 60);
  r(40, 16, 40, 3, "#111a");
  r(42, 17, 5, 1, "white");
  r(57, 17, 6, 1, "white");
  r(74, 17, 4, 1, "white");
  r(40, 65, 40, 11, "#ddd9");
  const icons =
    "Messages Calendar Photos Camera Weather Clock Maps Videos Notes Reminders Stocks Game_Center Settings Calculator Contacts App_Store Phone Mail Safari Music".split(
      " "
    );
  icons.forEach((name, i) =>
    img(
      "iphone4/assets/" + name.replace("_", " ") + ".PNG",
      42 + 10 * (i % 4),
      i >= 16 ? 66 : 21 + 10 * Math.floor(i / 4),
      7,
      7
    )
  );
});

paint(document.querySelector("#mac"), (r, b, img, shadow) => {
  shadow(42);
  b(32, 80, 56, 13, 2, ink);
  r(34, 83, 52, 8, "#a09887");
  r(34, 87, 52, 2, "#d3cab7");
  b(28, 2, 64, 84, 3, ink);
  b(30, 4, 60, 80, 2, "#ac9f88");
  b(30, 4, 58, 78, 1, "#e2d8be");
  r(31, 4, 56, 2, "#fff9e1");
  r(30, 6, 2, 75, "#fff9e1");
  b(34, 10, 51, 43, 3, "#fffae9");
  b(34, 10, 50, 42, 3, "#887e6c");
  b(36, 12, 47, 39, 4, ink);
  b(38, 14, 43, 35, 4, "#eeeede");
  // Happy Mac
  r(52, 21, 15, 19, ink);
  r(53, 22, 13, 17, "#fff");
  r(54, 23, 11, 9, ink);
  r(55, 24, 9, 7, "#fff");
  r(57, 25, 1, 2, ink);
  r(61, 25, 1, 2, ink);
  r(57, 28, 1, 1, ink);
  r(61, 28, 1, 1, ink);
  r(58, 29, 3, 1, ink);
  r(60, 35, 5, 1, ink);
  r(53, 40, 13, 2, ink);
  r(57, 65, 26, 3, "#fff9e1");
  r(57, 64, 26, 3, ink);
  r(81, 69, 2, 2, ink);
  r(35, 67, 9, 10, "#b3a991");
  ["#62a83d", "#eab535", "#f77c24", "#de3835", "#945096", "#169cd4"].forEach(
    (c, i) => r(37, 69 + i, 5, 1, c)
  );
});
