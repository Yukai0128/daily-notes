#!/usr/bin/env node
// After a successful Pages deployment, save the new article URL to Cubox; fall back to a memo.
// Required env: CUBOX_API_URL. The article metadata is read from .github/state/last_run.json.
import fs from "node:fs/promises"
import path from "node:path"

const RUN_FILE = ".github/state/last_run.json"
const SITE_FILE = path.join(".site", "content", "daily")
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForUrl(url) {
  for (let i = 0; i < 30; i++) {
    try { const res = await fetch(url, { redirect: "follow" }); if (res.status === 200) return true } catch {}
    await sleep(10000)
  }
  return false
}

async function postCubox(payload) {
  if (!process.env.CUBOX_API_URL) throw new Error("CUBOX_API_URL is not set")
  const res = await fetch(process.env.CUBOX_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  })
  const text = await res.text()
  let data; try { data = JSON.parse(text) } catch { data = { raw: text } }
  if (res.status !== 200 || data.code !== 200) throw new Error("Cubox API HTTP " + res.status + " code " + (data.code ?? "?") + " " + (data.message ?? ""))
}

function toPlain(md) {
  let t = md
  t = t.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
  t = t.replace(/\$\$([\s\S]*?)\$\$/g, "\n$1\n").replace(/\$([^$\n]+)\$/g, "$1")
  t = t.replace(/^#{1,6}\s+/gm, "").replace(/^>\s?/gm, "").replace(/^\s*-\s+/gm, "• ")
  t = t.replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1")
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)").replace(/<([^>]+)>/g, "$1")
  t = t.replace(/\\\[(\d+)\\\]/g, "[$1]").replace(/\\([a-zA-Z]+)/g, "")
  t = t.replace(/\n{3,}/g, "\n\n").trim()
  return t
}

async function main() {
  let run
  try { run = JSON.parse(await fs.readFile(RUN_FILE, "utf8")) } catch { console.log("No last_run.json; nothing to send."); return }
  if (!run.generated) { console.log("No new article generated; skipping Cubox."); return }
  const urlOk = await waitForUrl(run.url)
  if (urlOk) {
    try {
      await postCubox({ type: "url", content: run.url, title: run.title, description: run.description || "ZPD 每日认知拓展", tags: ["每日认知拓展"], folder: "每日认知拓展" })
      console.log("Cubox OK (url): " + run.url)
      return
    } catch (err) { console.log("Cubox URL mode failed: " + err.message + "; falling back to memo.") }
  } else {
    console.log("Article URL did not return 200 in time; falling back to memo.")
  }
  let raw = ""
  try { raw = await fs.readFile(path.join(SITE_FILE, run.siteFile), "utf8") } catch { raw = "" }
  let plain = toPlain(raw)
  const header = run.title + "\n\n"
  let budget = 2900 - header.length - 120
  if (plain.length > budget) {
    plain = plain.slice(0, budget)
    const cut = Math.max(plain.lastIndexOf("\n"), plain.lastIndexOf("。"))
    if (cut > budget * 0.7) plain = plain.slice(0, cut + 1)
  }
  const memo = header + plain + "\n\n完整文章（若可访问）：" + run.url
  if (memo.length > 3000) throw new Error("Fallback memo exceeds 3000 chars")
  await postCubox({ type: "memo", content: memo, title: run.title, description: run.description || "ZPD 每日认知拓展", tags: ["每日认知拓展"], folder: "每日认知拓展" })
  console.log("Cubox OK (memo fallback), chars=" + memo.length)
}

main().catch((err) => { console.error("ERROR: " + err.message); process.exit(1) })