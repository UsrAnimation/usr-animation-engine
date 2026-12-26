import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, normalize } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = { ".js": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8" };

test("Chromium renders a real Scene Graph mesh into WebGL2 canvas pixels", async () => {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
      const relative = pathname === "/" ? "tests/browser/webgl2-rendering.html" : pathname.slice(1);
      const file = resolve(root, normalize(relative));
      if (!file.startsWith(root + "/")) throw new Error("Invalid path.");
      const body = await readFile(file);
      response.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end("Not found");
    }
  });
  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader"
    ]
  });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}/`);
    await page.waitForFunction(() => window.webgl2TestResult || window.webgl2TestError, null, { timeout: 30000 });
    const result = await page.evaluate(() => ({
      result: window.webgl2TestResult,
      error: window.webgl2TestError
    }));
    assert.equal(result.error, undefined, result.error);
    assert.ok(result.result, "Browser did not publish WebGL2 rendering evidence.");
    assert.match(result.result.contextVersion, /WebGL 2/);
    assert.equal(result.result.drawCalls, 2);
    assert.deepEqual(result.result.renderedNodeIds, ["box", "floor"]);
    assert.ok(result.result.directionalLuminance > result.result.ambientLuminance, "Directional light should increase visible surface luminance.");
    assert.ok(result.result.changedPixels > 100, "Expected lighting to change a substantial number of real canvas pixels.");
    assert.ok(result.result.sampledTextureColorCount >= 3, "Expected multiple sampled texture colors in real canvas pixels.");
    assert.equal(result.result.shadowFramebufferComplete, true, "Expected a complete WebGL2 shadow depth framebuffer.");
    assert.equal(result.result.imageTextureReused, true, "Expected browser image texture upload to be reused.");
    assert.equal(result.result.shadowDepthDrawCalls, 2, "Expected both Scene Graph meshes to participate in the shadow depth pass.");
    assert.ok(result.result.writtenShadowDepthPixels > 0, "Expected the real shadow depth pass to write depth pixels.");
    console.log("REAL_WEBGL2_RENDER_EVIDENCE", JSON.stringify(result.result));
  } finally {
    await browser.close();
    await new Promise((resolveClose, rejectClose) => server.close((error) => error ? rejectClose(error) : resolveClose()));
  }
});
