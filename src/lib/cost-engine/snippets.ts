import type {
  FixSnippet,
  LineAuditResult,
} from "./types";

export function generateFixSnippet(
  lines: LineAuditResult[],
): FixSnippet {
  if (lines.length === 0) {
    return {
      title: "Enable Prompt Caching (Static Top, Dynamic Bottom)",
      lever: "Prompt Caching",
      language: "typescript",
      code: `// Place static instructions at the top with cache_control\nconst res = await anthropic.messages.create({\n  model: "claude-sonnet-5-5",\n  system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],\n  messages: [{ role: "user", content: userQuery }],\n});`,
    };
  }

  // Pick the line with the highest dollar savings
  const topLine = [...lines].sort(
    (a, b) => b.totalSavingsMonthlyUsd - a.totalSavingsMonthlyUsd,
  )[0];

  const { cachingUsd, batchUsd, downgradeUsd, routingUsd } = topLine.levers;
  const maxLever = Math.max(cachingUsd, batchUsd, downgradeUsd, routingUsd);

  if (maxLever === cachingUsd && cachingUsd > 0) {
    return {
      title: `Enable Prompt Caching on "${topLine.line.label}"`,
      lever: "Prompt Caching",
      language: "typescript",
      code: `// Static instructions FIRST, dynamic user input LAST (avoids cache misses)\nconst response = await fetch("https://api.openai.com/v1/responses", {\n  method: "POST",\n  headers: { Authorization: \`Bearer \${process.env.OPENAI_API_KEY}\`, "Content-Type": "application/json" },\n  body: JSON.stringify({\n    model: "${topLine.recommendedModel.id}",\n    prompt_cache_key: "${topLine.line.id}-static-prefix",\n    input: [{ role: "system", content: STATIC_SYSTEM_PROMPT }, { role: "user", content: dynamicInput }],\n  }),\n});`,
    };
  }

  if (maxLever === batchUsd && batchUsd > 0) {
    return {
      title: `Shift ${Math.round(topLine.line.batchablePct * 100)}% Async Traffic to Batch API`,
      lever: "Batch Pricing",
      language: "typescript",
      code: `// Queue non-urgent requests for 50% off via 24h Batch API\nconst jsonl = jobs.map((j, idx) => JSON.stringify({\n  custom_id: \`job-\${idx}\`,\n  method: "POST",\n  url: "/v1/chat/completions",\n  body: { model: "${topLine.recommendedModel.id}", messages: j.messages },\n})).join("\\n");\nawait openai.batches.create({ input_file_id: uploaded.id, endpoint: "/v1/chat/completions", completion_window: "24h" });`,
    };
  }

  if (maxLever === routingUsd && routingUsd > 0 && topLine.routedEasyModel) {
    return {
      title: `Route ${Math.round(topLine.routingEasyShare * 100)}% Easy Queries to ${topLine.routedEasyModel.name}`,
      lever: "Smart Routing",
      language: "typescript",
      code: `// Route at session start (never mid-loop) to avoid KV cache flapping\nfunction selectModel(prompt: string, hasTools: boolean): string {\n  const isSimple = !hasTools && prompt.length < 600;\n  return isSimple ? "${topLine.routedEasyModel.id}" : "${topLine.recommendedModel.id}";\n}`,
    };
  }

  return {
    title: `Switch "${topLine.line.label}" to ${topLine.recommendedModel.name}`,
    lever: "Model Downgrade",
    language: "typescript",
    code: `// Drop-in model switch meeting "${topLine.line.qualityRequirement}" quality\nconst MODEL_ID = "${topLine.recommendedModel.id}"; // Saves $${topLine.levers.downgradeUsd.toFixed(0)}/mo\nconst completion = await client.chat.completions.create({\n  model: MODEL_ID,\n  messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: userPrompt }],\n});`,
  };
}
