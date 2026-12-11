const apiUrl = (process.env.API_INTERNAL_URL || "http://127.0.0.1:4000").replace(/\/$/, "");
const healthUrl = `${apiUrl}/api/health`;
const deadline = Date.now() + 60_000;

while (Date.now() < deadline) {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2_000) });
    if (response.ok) {
      const health = await response.json();
      if (health.ok) process.exit(0);
    }
  } catch {
    // The API may still be starting its database and applying migrations.
  }

  await new Promise((resolve) => setTimeout(resolve, 500));
}

console.error(`[dev] La API no estuvo lista a tiempo (${healthUrl}).`);
process.exit(1);
