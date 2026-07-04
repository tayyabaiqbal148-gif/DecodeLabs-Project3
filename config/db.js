// config/db.js
// ─────────────────────────────────────────────────────────────────────────
// Establishes and exports the MongoDB Atlas connection using Mongoose.
// The connection string is NEVER hardcoded — it is always read from the
// MONGO_URI environment variable defined in .env.
//
// WHY THE dns.setServers() CALL BELOW EXISTS:
// `mongodb+srv://` connection strings require Node to resolve a DNS SRV
// record (e.g. _mongodb._tcp.cluster0.xxxxx.mongodb.net) before it can even
// find the cluster's real hosts. Many ISP/router-provided DNS servers —
// especially the Windows default gateway DNS — don't support SRV record
// queries and reject them outright, producing:
//     querySrv ECONNREFUSED _mongodb._tcp.<cluster>.mongodb.net
// This is a network/DNS issue, not a Mongoose or Atlas configuration issue.
// Forcing Node to use a public resolver that reliably supports SRV lookups
// (Google / Cloudflare) fixes this for the vast majority of Windows setups
// without requiring any change to the user's system-wide network settings.
// ─────────────────────────────────────────────────────────────────────────
const dns = require("dns");
const mongoose = require("mongoose");

// Allow overriding via .env (DNS_SERVERS=8.8.8.8,1.1.1.1) — otherwise default
// to Google + Cloudflare, both of which fully support SRV record queries.
const dnsServers = process.env.DNS_SERVERS
  ? process.env.DNS_SERVERS.split(",").map((s) => s.trim())
  : ["8.8.8.8", "1.1.1.1"];

try {
  dns.setServers(dnsServers);
} catch (e) {
  // Non-fatal — if this fails we still attempt the connection with system DNS.
  console.warn("⚠️  Could not override DNS servers:", e.message);
}

// Recommended Mongoose-level settings for Atlas:
mongoose.set("strictQuery", true);

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectDB(retriesLeft = MAX_RETRIES) {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("❌ MONGO_URI is not defined in your .env file.");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000, // fail fast instead of hanging 30s
    });

    console.log(`✅ MongoDB Atlas connected: ${mongoose.connection.host}`);
  } catch (error) {
    const isDnsSrvIssue =
      /querySrv/i.test(error.message) || /ECONNREFUSED/i.test(error.message);

    // Retry transient DNS/network errors before giving up.
    if (isDnsSrvIssue && retriesLeft > 0) {
      console.warn(
        `⚠️  DNS/SRV lookup failed. Retrying in ${RETRY_DELAY_MS / 1000}s... ` +
          `(${retriesLeft} attempt(s) left)`
      );
      await sleep(RETRY_DELAY_MS);
      return connectDB(retriesLeft - 1);
    }

    console.error("❌ MongoDB connection failed:", error.message);

    if (isDnsSrvIssue) {
      console.error(`
──────────────────────────────────────────────────────────────────
 DNS SRV LOOKUP FAILURE — this is a network issue, not a code bug.
──────────────────────────────────────────────────────────────────
 Try these in order:

 1. Test DNS directly (outside Node):
      nslookup -type=SRV _mongodb._tcp.<your-cluster>.mongodb.net
    If this fails too, it confirms your network's DNS is the problem.

 2. Switch your OS DNS to Google/Cloudflare:
      Windows: Settings → Network → Change adapter options → Properties
               → IPv4 → Use the following DNS: 8.8.8.8 / 1.1.1.1
    (This app already forces Node to use 8.8.8.8 / 1.1.1.1 internally,
     so if it still fails, your firewall/VPN may be blocking DNS
     entirely — try disabling VPN or switching networks temporarily.)

 3. As a fallback, use Atlas's non-SRV "standard" connection string
    instead of "mongodb+srv://": in Atlas → Connect → Drivers → look
    for the older "mongodb://host1,host2,host3/..." format, which
    skips SRV lookup entirely.

 4. Confirm the cluster isn't paused (Atlas free tier auto-pauses
    after inactivity) and that your current IP is in Network Access.
──────────────────────────────────────────────────────────────────`);
    }

    process.exit(1);
  }

  // ── Runtime connection event logging ────────────────────────────────────
  mongoose.connection.on("disconnected", () => {
    console.warn("⚠️  MongoDB disconnected.");
  });

  mongoose.connection.on("error", (err) => {
    console.error("❌ MongoDB runtime error:", err.message);
  });
}

module.exports = connectDB;
