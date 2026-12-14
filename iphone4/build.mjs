import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8");
const encode = (p, mime) => "data:image/" + mime + ";base64," + readFileSync(p).toString("base64");
const assets = Object.fromEntries(
  readdirSync("assets")
    .filter((f) => /\.(png|jpg)$/i.test(f))
    .map((f) => [f, encode("assets/" + f, f.endsWith(".jpg") ? "jpeg" : "png")])
);
const css = read("style.css")
  .replaceAll(/url\(["']?grain.svg["']?\)/g, () => "url(" + encode("grain.svg", "svg+xml") + ")")
  .replaceAll(/url\("assets\/([^"]+)"\)/g, (_, name) => 'url("' + assets[name] + '")');
const html = read("index.html")
  .replace('<link rel="stylesheet" href="../power.css" />', () => '<style>' + read('../power.css') + '</style>')
  .replace('<script src="../power.js" data-system="phone"></script>', () => '<script data-system="phone">' + read('../power.js') + '</script>')
  .replace('<script src="music.js"></script>', () => '<script>' + read('music.js') + '</script>')
  .replace('<script src="videos.js"></script>', () => '<script>' + read('videos.js') + '</script>')
  .replace('<script src="calendar.js"></script>', () => '<script>' + read('calendar.js') + '</script>')
  .replace('<script src="stocks.js"></script>', () => '<script>' + read('stocks.js') + '</script>')
  .replace('<script src="compass.js"></script>', () => '<script>' + read('compass.js') + '</script>')
  .replace('<script src="interactions.js"></script>', () => '<script>' + read('interactions.js') + '</script>')
  .replace('<script src="springboard.js"></script>', () => '<script>' + read('springboard.js') + '</script>')
  .replace(
    '<script src="../webview.js"></script>',
    () => "<script>" + read("../webview.js") + "</script>"
  )
  .replace(/<link [^>]*style.css[^>]*>/, () => "<style>" + css + "</style>")
  .replace(
    '<script src="main.js"></script>',
    () =>
      "<script>window.embeddedAssets=" +
      JSON.stringify(assets) +
      ";\n" +
      read("main.js") +
      "</script>"
  );
writeFileSync("iPhone4.html", html);
