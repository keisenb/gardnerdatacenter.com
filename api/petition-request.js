// Emails a "can't sign in person" request to the team.
// Set these in Vercel only. Do not put addresses or keys in the repo.
//   PETITION_NOTIFY_TO  comma-separated recipient addresses
//   PETITION_FROM       verified From address for the email provider
//   RESEND_API_KEY      Resend API key

const LIMITS = {
  name: 100,
  address: 200,
  phone: 40,
  email: 200,
  bestTime: 120,
};

function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
}

function digits(value) {
  return value.replace(/\D/g, "");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};

  if (clean(body.company, 200)) {
    return res.status(200).json({ ok: true });
  }

  const name = clean(body.name, LIMITS.name);
  const address = clean(body.address, LIMITS.address);
  const phone = clean(body.phone, LIMITS.phone);
  const email = clean(body.email, LIMITS.email);
  const bestTime = clean(body.bestTime, LIMITS.bestTime);

  const phoneDigits = digits(phone);
  const emailOk = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!name || !address || phoneDigits.length < 7 || phoneDigits.length > 15 || !emailOk) {
    return res.status(400).json({ ok: false });
  }
  const tooLong = [
    ["name", LIMITS.name],
    ["address", LIMITS.address],
    ["phone", LIMITS.phone],
    ["email", LIMITS.email],
    ["bestTime", LIMITS.bestTime],
  ].some(([key, max]) => typeof body[key] === "string" && body[key].length > max);
  if (tooLong || typeof body.name !== "string" || typeof body.address !== "string" || typeof body.phone !== "string") {
    return res.status(400).json({ ok: false });
  }

  const notify = (process.env.PETITION_NOTIFY_TO || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const from = (process.env.PETITION_FROM || "").trim();
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!notify.length || !from || !apiKey) {
    return res.status(503).json({ ok: false });
  }

  const lines = [
    "Someone asked for help signing the petition in person.",
    "",
    "Name: " + name,
    "Property address: " + address,
    "Phone: " + phone,
    "Email: " + (email || "(not provided)"),
    "Best time: " + (bestTime || "(not provided)"),
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: from,
        to: notify,
        reply_to: email || undefined,
        subject: "Petition signing help request",
        text: lines.join("\n"),
      }),
    });
    if (!response.ok) {
      return res.status(502).json({ ok: false });
    }
  } catch (_err) {
    return res.status(502).json({ ok: false });
  }

  return res.status(200).json({ ok: true });
};
