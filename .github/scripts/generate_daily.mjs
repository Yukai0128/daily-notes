#!/usr/bin/env node
// Generate the next Daily Notes article through the DeepSeek API and write it to the repo.
// Required env: DEEPSEEK_API_KEY. Optional: GENERATE_DATE, GENERATE_DRY_RUN, GENERATE_FORCE, DEEPSEEK_MODEL.
import fs from "node:fs/promises"
import path from "node:path"
import { createRequire } from "node:module"

const ROOT = process.cwd()
const NOTES_DIR = path.join(ROOT, "20_学习", "每日认知拓展")
const SITE_DIR = path.join(ROOT, ".site")
const SITE_CONTENT_DIR = path.join(SITE_DIR, "content", "daily")
const STATE_DIR = path.join(ROOT, ".github", "state")
const PROFILE_FILE = path.join(NOTES_DIR, "00_学习者画像与进度.md")
const SITE_BASE = "https://yukai0128.github.io/daily-notes"
const require = createRequire(path.join(SITE_DIR, "package.json"))
const matter = require("gray-matter")

const args = process.argv.slice(2)
const getArg = (name) => { const p = name + "="; const a = args.find((x) => x.startsWith(p)); return a ? a.slice(p.length) : undefined }
const dryRun = process.env.GENERATE_DRY_RUN === "true" || args.includes("--dry-run")
const force = process.env.GENERATE_FORCE === "true"
const dateArg = process.env.GENERATE_DATE || getArg("--date")
const hktDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
const targetDate = dateArg || hktDate()
const model = process.env.DEEPSEEK_MODEL || "deepseek-flash"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function normDate(d) {
  if (!d) return ""
  if (d instanceof Date) return d.toISOString().slice(0, 10)
  return String(d).slice(0, 10)
}

async function readArticles() {
  const files = (await fs.readdir(NOTES_DIR)).filter((f) => f.endsWith(".md") && f !== path.basename(PROFILE_FILE)).sort()
  const articles = []
  for (const f of files) {
    const full = path.join(NOTES_DIR, f)
    const raw = await fs.readFile(full, "utf8")
    const parsed = matter(raw)
    const data = parsed.data || {}
    const dayMatch = String(data.title || "").match(/Day\s*(\d+)/i) || f.match(/Day\s*(\d+)/i)
    const day = Number(data.day || (dayMatch ? dayMatch[1] : 0))
    const date = normDate(data.date || f.slice(0, 10))
    const theme = data.theme || String(data.title || f).replace(/^每日认知拓展\s*·\s*Day\s*\d+\s*[｜|]\s*/, "")
    articles.push({ file: f, full, raw, data, body: parsed.content, day, date, theme })
  }
  articles.sort((a, b) => a.date.localeCompare(b.date) || a.day - b.day)
  return articles
}

async function setOutputs(obj) {
  if (!process.env.GITHUB_OUTPUT) return
  let text = ""
  for (const [k, v] of Object.entries(obj)) text += k + "=" + String(v ?? "").replace(/\r?\n/g, " ") + "\n"
  await fs.appendFile(process.env.GITHUB_OUTPUT, text)
}

function renderYamlList(items) {
  return items.map((x) => "  - " + JSON.stringify(String(x))).join("\n")
}

function buildFrontmatter(data) {
  return [
    "---",
    "title: " + JSON.stringify(data.title),
    "theme: " + JSON.stringify(data.theme),
    "day: " + data.day,
    "date: " + JSON.stringify(data.date),
    "tags:",
    renderYamlList(data.tags),
    "description: " + JSON.stringify(data.description),
    "slug: " + JSON.stringify(data.slug),
    "difficulty: " + JSON.stringify(data.difficulty),
    "concepts:",
    renderYamlList(data.concepts),
    "---",
  ].join("\n")
}

function stripFirstH1(md) {
  return md.replace(/^\s*#\s+[^\n]+\r?\n/, "").trimStart()
}

function validateArticle(meta, body) {
  const errors = []
  if (!meta.title || !meta.theme) errors.push("缺少 title 或 theme")
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug || "")) errors.push("slug 必须是短英文 kebab-case（小写字母/数字/连字符）")
  if (!Array.isArray(meta.tags) || meta.tags.length === 0) errors.push("缺少 tags")
  if (!Array.isArray(meta.concepts) || meta.concepts.length === 0) errors.push("缺少 concepts")
  if (!body.includes("参考来源")) errors.push("缺少 参考来源 章节")
  if (!body.includes("三个检验问题") && !body.includes("三个问题")) errors.push("缺少 三个检验问题 章节")
  if (!body.includes("参考答案")) errors.push("缺少 参考答案 章节")
  const urls = body.match(/https?:\/\/[^\s)\]]+/g) || []
  if (urls.length < 4) errors.push("参考链接少于 4 个")
  return errors
}

const SYSTEM_PROMPT = [
  "你是一位跨学科导师与学术写作者，为一位中国电机控制工程师写「每日认知拓展」文章。方法：维果茨基最近发展区（ZPD）。",
  "目标：每天只讲透一个用户尚未掌握、但借助引导和独立思考能理解的核心概念；用案例、反问、反例和跨学科联想，把新知识锚定在用户已有经验上，并用三个具体问题检验理解。",
  "",
  "硬性要求：",
  "1. 只输出文章 Markdown，不要任何前言、解释或代码围栏。文章必须以 YAML frontmatter 开头，且包含以下全部字段：",
  "---",
  "title: \"每日认知拓展 · Day N｜主题\"",
  "theme: \"主题（2–10 个汉字）\"",
  "day: N",
  "date: \"YYYY-MM-DD\"",
  "tags:",
  "  - 每日认知拓展",
  "  - <1–2 个学科标签>",
  "description: \"一句话摘要（≤60 字）\"",
  "slug: \"short-english-kebab-case\"",
  "difficulty: \"中\"",
  "concepts:",
  "  - \"关键概念 1\"",
  "  - \"关键概念 2\"",
  "---",
  "其中 day、date 必须使用用户消息给定的值；slug 为短英文 kebab-case，用于文章 URL；concepts 写 3–6 个本篇覆盖的关键概念。",
  "2. 正文开头用 `# 每日认知拓展 · Day N`，随后是日期/主题/难度/阅读时间的引用块，并按与既有文章一致的结构展开：",
  "   - ## 今天的“最近发展区”在哪",
  "   - ## 一、…… 到 ## 七、……（核心概念支架式讲解：案例、公式/物理意义、反问、反例、工程取舍）",
  "   - 2–3 个跨学科联想",
  "   - 3 条可带走的结论",
  "   - ## 八、三个检验问题（先作答，再看末尾答案）",
  "   - ## 参考答案与评分要点（做完再看）",
  "   - ## 参考来源",
  "3. 必须包含至少一个具体工程案例、反问、反例；必须恰好 3 个具体、可回答、非开放性的检验问题，并为每题给出参考答案与评分要点。",
  "4. 参考来源必须真实、可核实：写作前先用 deepseek_web_search 检索关键主题、论文、教材或官方文档，再用 deepseek_read_url 打开并阅读权威来源；优先原始论文、经典教材、标准、官方文档。文末以 [1][2]… 编号列出，附真实 DOI 或 URL；至少 5 条（建议 5–8 条），不得编造或引用未核实的链接。优先 DOI、arXiv、出版社、标准、官方文档等稳定来源，避免临时课程页/个人主页；每一条来源都必须是本次 deepseek_web_search 中实际出现过并确认可访问的链接，发现 404 就删除或换成可访问的权威来源。正文关键观点后直接用内联 Markdown 链接指向来源，不要单独使用 [1] 数字引用标记。",
  "5. 不要重复已发布文章或已覆盖概念。从学习者档案的“后续候选”与 ZPD 中选一个概念，但后续候选仅作参考：若某候选已被『已发布文章』或『已覆盖概念』覆盖，绝不选它；一律以已发布文章列表与已覆盖概念为准。如果答题记录为空，默认保持“中”难度（或只微调半级）。不得虚构用户的经历：只能使用学习者档案中明确写出的基础与工作，不要断言用户做过档案没有记录的事（例如未记录用过的具体算法或读过的书）。",
  "6. 中文、清晰、有深度、不灌水；数学公式用 LaTeX（$...$ 或 $$...$$）；工程解释要落到物理意义与取舍；关键观点后直接附 Markdown 内联链接指向来源（例如 `（见 [Kalman, 1960](https://doi.org/...)）`），正文不要单独使用 [1] 这类数字引用标记，以免与文末编号错位；文末仍按编号列出参考来源。",
  "7. 输出必须完整，包含参考答案与参考来源，不要中途截断。文章第一行必须是 YAML frontmatter 的 ---，不要输出任何前言、解释、道歉或“以下是文章”之类的文字。",
].join("\n")

function buildUserPrompt(profile, articles, nextDay) {
  const last = articles[articles.length - 1]
  const list = articles.map((a) => "- " + a.date + " · Day " + a.day + "｜" + a.theme).join("\n")
  return [
    "今天是 " + targetDate + "（Asia/Hong_Kong）。请写 Day " + nextDay + " 的文章。",
    "",
    "【学习者档案与进度（当前 Obsidian 文件全文）】",
    profile,
    "",
    "【已发布文章（避免重复）】",
    list,
    "",
    "【最近一篇文章全文（用于把握风格，不要重复其内容）】",
    last ? last.body : "",
    "",
    "写作要求：先检索并阅读可靠来源，再完成文章。frontmatter 的 day 必须是 " + nextDay + "，date 必须是 " + targetDate + "。只输出文章本身。",
  ].join("\n")
}

async function callModel(messages) {
  if (!process.env.DEEPSEEK_API_KEY) throw new Error("DEEPSEEK_API_KEY is not set")
  const body = {
    model,
    thinking: { type: "enabled" },
    tools: [{ type: "deepseek_web_search" }, { type: "deepseek_read_url" }],
    messages,
    max_tokens: 16000,
    stream: false,
  }
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.DEEPSEEK_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20 * 60 * 1000),
  })
  const text = await res.text()
  if (!res.ok) throw new Error("DeepSeek API HTTP " + res.status + ": " + text.slice(0, 400))
  let json
  try { json = JSON.parse(text) } catch { throw new Error("DeepSeek API returned non-JSON") }
  const choice = json.choices && json.choices[0]
  if (!choice || !choice.message || typeof choice.message.content !== "string") throw new Error("DeepSeek response has no message content")
  return { content: choice.message.content, finish: choice.finish_reason, usage: json.usage || {} }
}

function parseArticle(raw) {
  let text = raw.trim()
  text = text.replace(/^```(?:markdown|md)?\s*\r?\n/i, "").replace(/\r?\n```\s*$/i, "").trim()
  if (!text.startsWith("---")) {
    const lines = text.split(/\r?\n/)
    let start = -1
    for (let i = 0; i < Math.min(lines.length, 100); i++) {
      if (lines[i].trim() !== "---") continue
      let hasTitle = false, end = -1
      for (let j = i + 1; j < Math.min(lines.length, i + 80); j++) {
        if (lines[j].trim() === "---") { end = j; break }
        if (/^title\s*:/.test(lines[j])) hasTitle = true
      }
      if (hasTitle && end > 0) { start = i; break }
    }
    if (start < 0) throw new Error("找不到有效的 YAML frontmatter")
    text = lines.slice(start).join("\n")
  }
  const parsed = matter(text)
  const d = parsed.data || {}
  let theme = String(d.theme || "").trim()
  let title = String(d.title || "").trim()
  if (!theme && title.includes("｜")) theme = title.split("｜").slice(1).join("｜").trim()
  if (!title && theme) title = "每日认知拓展 · Day " + d.day + "｜" + theme
  const tags = Array.isArray(d.tags) ? d.tags.map(String) : String(d.tags || "").split(",").map((s) => s.trim()).filter(Boolean)
  if (!tags.includes("每日认知拓展")) tags.unshift("每日认知拓展")
  const concepts = Array.isArray(d.concepts) ? d.concepts.map(String) : [theme].filter(Boolean)
  const meta = {
    title, theme, day: Number(d.day) || 0, date: normDate(d.date) || targetDate,
    tags, description: String(d.description || "每日认知拓展 · Day " + d.day + "｜" + theme).trim(),
    slug: String(d.slug || "").trim(), difficulty: String(d.difficulty || "中").trim(), concepts,
  }
  return { meta, body: parsed.content.trim() }
}


async function checkReferenceUrls(body) {
  const rawUrls = body.match(/https?:\/\/[^\s<>"'）】」，。；、]+/g) || []
  const urls = [...new Set(rawUrls.map((u) => u.replace(/[).,;:!?]+$/, "")))]
  const bad = []
  for (const url of urls.slice(0, 30)) {
    try {
      if (url.startsWith("https://doi.org/")) {
        const doi = url.slice("https://doi.org/".length)
        const res = await fetch("https://api.crossref.org/works/" + encodeURIComponent(doi), { headers: { "User-Agent": "daily-notes-check/1.0" }, signal: AbortSignal.timeout(20000) })
        if (res.status === 404) bad.push(url + " (DOI not found)")
        continue
      }
      const res = await fetch(url, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (compatible; daily-notes-check/1.0)" }, signal: AbortSignal.timeout(20000) })
      if (res.status === 404 || res.status === 410) bad.push(url + " (HTTP " + res.status + ")")
    } catch {
      // Network errors from a specific site are treated as unverifiable, not fatal.
    }
  }
  return bad
}

function updateProfile(profile, meta, url) {
  let text = profile.replace(/最后更新：\d{4}-\d{2}-\d{2}/, "最后更新：" + meta.date)
  const lines = text.split(/\r?\n/)
  // Add a row to the published-articles table.
  let head = lines.findIndex((l) => l.startsWith("| 日期 | 主题 | 难度 |"))
  if (head >= 0) {
    let j = head + 2
    while (j < lines.length && lines[j].startsWith("|")) j++
    lines.splice(j, 0, "| " + meta.date + " | " + meta.theme + " | " + meta.difficulty + " | 见文章第八节 | 待作答 | " + url + " |")
  }
  // Append covered concepts to the list in that section.
  let cov = lines.findIndex((l) => l.startsWith("## 已覆盖概念"))
  if (cov >= 0) {
    let k = cov + 1, lastBullet = -1
    while (k < lines.length && !lines[k].startsWith("## ")) { if (lines[k].startsWith("- ")) lastBullet = k; k++ }
    if (lastBullet >= 0) lines.splice(lastBullet + 1, 0, "- " + meta.date + " Day " + meta.day + "（" + meta.theme + "）：" + meta.concepts.join(" / "))
  }
  // Add an open-answer record.
  let ans = lines.findIndex((l) => l.startsWith("## 答题记录"))
  if (ans >= 0) {
    let k = ans + 1, last = ans
    while (k < lines.length && !lines[k].startsWith("## ")) { if (lines[k].trim()) last = k; k++ }
    lines.splice(last + 1, 0, "- " + meta.date + "：Day " + meta.day + " 三题，待用户作答；尚未记录得分与误概念。")
  }
  return lines.join("\n")
}

async function main() {
  const articles = await readArticles()
  const profile = await fs.readFile(PROFILE_FILE, "utf8")
  const existing = articles.find((a) => a.date === targetDate)
  if (existing && !force) {
    console.log("Article for " + targetDate + " already exists (" + existing.file + "); skipping generation.")
    await setOutputs({ generated: "false", date: targetDate, reason: "already_exists" })
    return
  }
  const nextDay = articles.reduce((m, a) => Math.max(m, a.day || 0), 0) + 1
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(profile, articles, nextDay) },
  ]
  let result, parsed, errors = []
  for (let attempt = 1; attempt <= 4; attempt++) {
    console.log("Calling DeepSeek model=" + model + " attempt=" + attempt + " ...")
    result = await callModel(messages)
    console.log("Model finish_reason=" + result.finish + " usage=" + JSON.stringify({ prompt_tokens: result.usage.prompt_tokens, completion_tokens: result.usage.completion_tokens, total_tokens: result.usage.total_tokens }))
    try {
      parsed = parseArticle(result.content)
    } catch (e) {
      errors = ["无法解析文章 frontmatter: " + e.message]
      console.log("Attempt " + attempt + " parse error: " + e.message)
      messages.push({ role: "user", content: "上一版无法解析：" + errors[0] + "。请从头重新输出完整文章，第一行必须是 ---（YAML frontmatter 开始），包含全部字段、全部章节与参考来源；不要解释，不要续写上一版。" })
      continue
    }
    // Enforce the known date/day, then validate.
    parsed.meta.date = targetDate
    parsed.meta.day = nextDay
    if (!parsed.meta.title) parsed.meta.title = "每日认知拓展 · Day " + nextDay + "｜" + parsed.meta.theme
    if (!parsed.meta.title.includes("Day")) parsed.meta.title = "每日认知拓展 · Day " + nextDay + "｜" + parsed.meta.theme
    errors = validateArticle(parsed.meta, parsed.body)
    if (errors.length === 0) {
      const badUrls = await checkReferenceUrls(parsed.body)
      if (badUrls.length > 0) errors.push("以下参考链接返回 404/DOI 不存在：" + badUrls.join("；"))
    }
    if (errors.length === 0) break
    console.log("Attempt " + attempt + " validation errors: " + errors.join("; "))
    messages.push({ role: "user", content: "上一版不符合要求：" + errors.join("；") + "。请从头重新输出完整文章：第一行必须是 ---（YAML frontmatter 开始），包含全部字段、全部章节与参考来源；不要解释，不要续写上一版。" })
  }
  if (!parsed || errors.length > 0) throw new Error("Article validation failed after 4 attempts: " + errors.join("; "))
  const meta = parsed.meta
  if (!meta.title.includes("Day " + nextDay)) meta.title = "每日认知拓展 · Day " + nextDay + "｜" + meta.theme
  const safeTheme = meta.theme.replace(/[\\/:*?"<>|\r\n]/g, "").trim().slice(0, 40) || "未命名主题"
  const noteFile = targetDate + "_" + safeTheme + ".md"
  const siteFile = targetDate + "-" + meta.slug + ".md"
  const url = SITE_BASE + "/daily/" + targetDate + "-" + meta.slug
  const front = buildFrontmatter(meta)
  const noteText = front + "\n\n" + parsed.body + "\n"
  const siteBody = stripFirstH1(parsed.body)
  const siteText = matter.stringify(siteBody, { title: meta.title, date: meta.date, tags: meta.tags, description: meta.description })
  const lastRun = { generated: true, date: targetDate, day: nextDay, slug: meta.slug, title: meta.title, theme: meta.theme, description: meta.description, difficulty: meta.difficulty, url, noteFile, siteFile }
  await fs.mkdir(STATE_DIR, { recursive: true })
  if (dryRun) {
    await fs.writeFile(path.join(STATE_DIR, "preview.md"), noteText, "utf8")
    await fs.writeFile(path.join(STATE_DIR, "preview.json"), JSON.stringify(lastRun, null, 2), "utf8")
    console.log("DRY RUN: preview written to .github/state/preview.md; nothing in the vault or site content was changed.")
    console.log("Preview meta: " + JSON.stringify(lastRun))
    await setOutputs({ generated: "false", dry_run: "true", date: targetDate, day: nextDay, slug: meta.slug, title: meta.title, url })
    return
  }
  await fs.writeFile(path.join(NOTES_DIR, noteFile), noteText, { encoding: "utf8", flag: "wx" })
  await fs.mkdir(SITE_CONTENT_DIR, { recursive: true })
  await fs.writeFile(path.join(SITE_CONTENT_DIR, siteFile), siteText, { encoding: "utf8", flag: "wx" })
  const newProfile = updateProfile(profile, { ...meta, day: nextDay, date: targetDate }, url)
  await fs.writeFile(PROFILE_FILE, newProfile, "utf8")
  await fs.writeFile(path.join(STATE_DIR, "last_run.json"), JSON.stringify(lastRun, null, 2), "utf8")
  console.log("Generated Day " + nextDay + " | " + meta.title)
  console.log("Note: " + path.join("20_学习", "每日认知拓展", noteFile))
  console.log("Site: " + path.join(".site", "content", "daily", siteFile))
  console.log("URL: " + url)
  await setOutputs({ generated: "true", date: targetDate, day: nextDay, slug: meta.slug, title: meta.title, note_file: noteFile, site_file: siteFile, url })
}

main().catch((err) => {
  console.error("ERROR: " + err.message)
  process.exit(1)
})