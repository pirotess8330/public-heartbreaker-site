// Local review only. Missing unchanged media is read from the pinned public Git tree on demand.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { execFileSync } from "node:child_process";
const root = resolve(process.argv[2] || "."),
  port = Number(process.env.PORT || 4178);
const tracked = new Set(
  execFileSync("git", ["ls-tree", "-r", "--name-only", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  })
    .trim()
    .split("\n"),
);
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};
createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    ).replace(/^\//, "");
    if (!path || path.endsWith("/")) path += "index.html";
    if (
      path.split("/").some((part) => part.startsWith(".")) &&
      path !== ".nojekyll"
    )
      throw Error();
    const file = resolve(root, path);
    if (!file.startsWith(root + "/")) throw Error();
    let bytes;
    try {
      bytes = await readFile(file);
    } catch {
      if (!tracked.has(path)) throw Error();
      bytes = execFileSync("git", ["show", "HEAD:" + path], {
        cwd: root,
        maxBuffer: 20 * 1024 * 1024,
      });
    }
    res.writeHead(200, {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Review server http://127.0.0.1:" + port),
);
