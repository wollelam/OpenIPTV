import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { expect, test } from "vitest";

const widget = resolve("build/OpenIPTV-Guest.wgt");

test("packaged guest widget identity is separate from the stock manifest", () => {
  if (!existsSync(widget)) return;
  const manifest = execFileSync(
    "python3",
    [
      "-c",
      "import sys, zipfile; print(zipfile.ZipFile(sys.argv[1]).read('config.xml').decode())",
      widget,
    ],
    { encoding: "utf8" },
  );
  const stock = readFileSync(resolve("public/config.xml"), "utf8");
  expect(manifest).toContain('id="5mzc7dQsGQ.OpenIPTVGuest" package="5mzc7dQsGQ"');
  expect(manifest).toContain('id="http://openiptv.local/OpenIPTVGuest"');
  expect(manifest).toContain('version="2.1.3"');
  expect(manifest).toContain("<name>TV</name>");
  expect(manifest).not.toContain('id="5mzc7dQsGK.OpenIPTV" package="5mzc7dQsGK"');
  expect(manifest).not.toContain('id="http://openiptv.local/OpenIPTV"');
  expect(manifest).not.toContain("<name>OpenIPTV</name>");
  expect(stock).toContain('id="5mzc7dQsGK.OpenIPTV" package="5mzc7dQsGK"');
});
