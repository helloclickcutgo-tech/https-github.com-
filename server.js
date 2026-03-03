const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;
const DB_FILE = path.join(__dirname, "signups.json");
const SECRET = process.env.ADMIN_SECRET || "clickcutgo2025";

// ── MIDDLEWARE ──
app.use(cors({ origin: "*" }));
app.use(express.json());

// ── JSON "DATABASE" HELPERS ──
function readDB() {
    if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify([]));
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

console.log("Database ready — signups.json");



// ── EMAIL TEMPLATE ──
function buildWelcomeEmail(name, position) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>You're on the ClickCutGo Waitlist!</title>
</head>
<body style="margin:0;padding:0;background:#080808;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#080808;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#111111;border-radius:20px;border:1px solid rgba(255,77,0,0.15);overflow:hidden;">

          <!-- TOP ORANGE BAR -->
          <tr>
            <td style="background:linear-gradient(90deg,#ff4d00,#ff7a38);height:4px;"></td>
          </tr>

          <!-- HEADER -->
          <tr>
            <td align="center" style="padding:40px 40px 28px;">
              <div style="font-size:22px;font-weight:800;letter-spacing:-0.03em;color:#f4efe8;">
                Click<span style="color:#ff4d00;">Cut</span>Go
              </div>
              <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:rgba(244,239,232,0.3);margin-top:4px;">
                Hyderabad's Instant Reel Studio
              </div>
            </td>
          </tr>

          <!-- HERO TEXT -->
          <tr>
            <td align="center" style="padding:0 40px 32px;">
              <div style="font-size:13px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#ff4d00;margin-bottom:14px;">
                🎉 You're In!
              </div>
              <h1 style="margin:0 0 16px;font-size:32px;font-weight:800;line-height:1.1;color:#f4efe8;letter-spacing:-0.02em;">
                Welcome to the<br/>waitlist, ${name}!
              </h1>
              <p style="margin:0;font-size:15px;line-height:1.8;color:rgba(244,239,232,0.55);max-width:380px;">
                You're officially on the ClickCutGo waitlist. We'll notify you the moment we go live in Hyderabad.
              </p>
            </td>
          </tr>

          <!-- POSITION BADGE -->
          <tr>
            <td align="center" style="padding:0 40px 36px;">
              <table cellpadding="0" cellspacing="0" border="0" style="background:rgba(255,77,0,0.06);border:1px solid rgba(255,77,0,0.2);border-radius:14px;padding:20px 36px;display:inline-table;">
                <tr>
                  <td align="center">
                    <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;color:rgba(244,239,232,0.38);margin-bottom:8px;">Your Waitlist Position</div>
                    <div style="font-size:52px;font-weight:800;color:#ff4d00;line-height:1;">#${position}</div>
                    <div style="font-size:11px;color:rgba(244,239,232,0.35);margin-top:6px;">Earlier = priority access 🚀</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr>
            <td style="padding:0 40px;">
              <div style="height:1px;background:rgba(255,255,255,0.06);"></div>
            </td>
          </tr>

          <!-- WHAT WE DO -->
          <tr>
            <td style="padding:32px 40px;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;color:rgba(244,239,232,0.35);margin-bottom:18px;">What to Expect</div>

              <table cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="padding-bottom:16px;">
                    <table cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="width:36px;vertical-align:top;">
                          <div style="width:32px;height:32px;background:rgba(255,77,0,0.08);border:1px solid rgba(255,77,0,0.2);border-radius:8px;text-align:center;line-height:32px;font-size:15px;">🎬</div>
                        </td>
                        <td style="padding-left:12px;vertical-align:middle;">
                          <div style="font-size:13px;font-weight:700;color:#f4efe8;margin-bottom:2px;">Instant Reels at Your Event</div>
                          <div style="font-size:12px;color:rgba(244,239,232,0.45);line-height:1.6;">Professional shoot, edit & delivery — before your event ends</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding-bottom:16px;">
                    <table cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="width:36px;vertical-align:top;">
                          <div style="width:32px;height:32px;background:rgba(255,77,0,0.08);border:1px solid rgba(255,77,0,0.2);border-radius:8px;text-align:center;line-height:32px;font-size:15px;">⚡</div>
                        </td>
                        <td style="padding-left:12px;vertical-align:middle;">
                          <div style="font-size:13px;font-weight:700;color:#f4efe8;margin-bottom:2px;">Delivered in Minutes</div>
                          <div style="font-size:12px;color:rgba(244,239,232,0.45);line-height:1.6;">No waiting days for your content — get it while the moment is fresh</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td>
                    <table cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="width:36px;vertical-align:top;">
                          <div style="width:32px;height:32px;background:rgba(255,77,0,0.08);border:1px solid rgba(255,77,0,0.2);border-radius:8px;text-align:center;line-height:32px;font-size:15px;">📍</div>
                        </td>
                        <td style="padding-left:12px;vertical-align:middle;">
                          <div style="font-size:13px;font-weight:700;color:#f4efe8;margin-bottom:2px;">Hyderabad First</div>
                          <div style="font-size:12px;color:rgba(244,239,232,0.45);line-height:1.6;">Launching in Hyderabad — you'll be among the very first</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr>
            <td style="padding:0 40px;">
              <div style="height:1px;background:rgba(255,255,255,0.06);"></div>
            </td>
          </tr>

          <!-- SHARE CTA -->
          <tr>
            <td align="center" style="padding:32px 40px;">
              <div style="font-size:13px;color:rgba(244,239,232,0.45);margin-bottom:18px;">
                Know someone who'd love instant reels? Share the love 👇
              </div>
              <table cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="padding-right:10px;">
                    <a href="https://wa.me/?text=Hey!%20Check%20out%20ClickCutGo%20-%20Hyderabad's%20instant%20reel%20studio!%20Join%20the%20waitlist%20at%20https://clickcutgo.com"
                       style="display:inline-block;background:linear-gradient(135deg,#25D366,#128C7E);color:#fff;text-decoration:none;font-size:12px;font-weight:700;padding:11px 20px;border-radius:8px;letter-spacing:0.03em;">
                      📱 Share on WhatsApp
                    </a>
                  </td>
                  <td>
                    <a href="https://www.instagram.com/clickcutgo"
                       style="display:inline-block;background:linear-gradient(135deg,#833ab4,#e1306c);color:#fff;text-decoration:none;font-size:12px;font-weight:700;padding:11px 20px;border-radius:8px;letter-spacing:0.03em;">
                      📸 Follow on Instagram
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background:#0d0d0d;border-top:1px solid rgba(255,255,255,0.05);padding:24px 40px;text-align:center;">
              <div style="font-size:11px;color:rgba(244,239,232,0.22);line-height:1.8;">
                © 2025 ClickCutGo · Hyderabad, India<br/>
                You're receiving this because you signed up at clickcutgo.com
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── SEND WELCOME EMAIL ──
async function sendWelcomeEmail(name, email, position) {
    console.log(`✉️ Starting email process for: ${email}`);
    console.log(`Debug - GMAIL_USER exists: ${!!process.env.GMAIL_USER}`);
    console.log(`Debug - GMAIL_PASS exists: ${!!process.env.GMAIL_PASS}`);

    if (!process.env.GMAIL_USER || !process.env.GMAIL_PASS) {
        console.log("❌ Email credentials MISSING in environment");
        return;
    }

    const freshTransporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        connectionTimeout: 10000, // 10s limit
        auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_PASS,
        },
    });

    try {
        console.log(`✉️ Sending mail via SMTP...`);
        await freshTransporter.sendMail({
            from: `"ClickCutGo" <${process.env.GMAIL_USER}>`,
            to: email,
            subject: `🎉 You're #${position} on the ClickCutGo Waitlist, ${name}!`,
            html: buildWelcomeEmail(name, position),
        });
        console.log(`✅ Welcome email sent to: ${email}`);
    } catch (err) {
        console.error(`❌ Email failed for ${email}:`, err.message);
    }
}

// ── ROUTES ──

// Serve main website
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Serve admin panel — NOT linked from main site
app.get("/admin", (req, res) => {
    res.sendFile(path.join(__dirname, "admin.html"));
});

// POST /signup — Save new signup + send welcome email
app.post("/signup", async (req, res) => {
    const { name, email, phone, city, source } = req.body;

    if (!name || !email) {
        return res.status(400).json({ error: "Name and email are required." });
    }
    if (!email.includes("@")) {
        return res.status(400).json({ error: "Invalid email address." });
    }

    const signups = readDB();
    const exists = signups.find(s => s.email === email.trim().toLowerCase());

    if (exists) {
        return res.status(409).json({ error: "This email is already registered." });
    }

    const newEntry = {
        id: signups.length + 1,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || "",
        city: city?.trim() || "Hyderabad",
        source: source || "waitlist_page",
        created_at: new Date().toISOString()
    };

    signups.push(newEntry);
    writeDB(signups);

    console.log("New signup: " + newEntry.name + " <" + newEntry.email + ">");

    // Send welcome email (non-blocking)
    sendWelcomeEmail(newEntry.name, newEntry.email, signups.length).catch(err => {
        console.error("❌ ERROR: Email failed to send:", err);
    });

    return res.status(201).json({ success: true, message: "You're on the waitlist!" });
});

// GET /stats — Public count for frontend
app.get("/stats", (req, res) => {
    const signups = readDB();
    return res.json({ total_signups: signups.length });
});

// GET /signups?secret=... — View all signups
app.get("/signups", (req, res) => {
    if (req.query.secret !== SECRET) {
        return res.status(401).json({ error: "Unauthorized." });
    }
    const signups = readDB();
    return res.json({ total: signups.length, signups });
});

// DELETE /signup/:id?secret=... — Remove a signup
app.delete("/signup/:id", (req, res) => {
    if (req.query.secret !== SECRET) {
        return res.status(401).json({ error: "Unauthorized." });
    }
    let signups = readDB();
    const before = signups.length;
    signups = signups.filter(s => s.id !== parseInt(req.params.id));
    if (signups.length === before) {
        return res.status(404).json({ error: "Signup not found." });
    }
    writeDB(signups);
    return res.json({ success: true });
});

// GET /export-csv?secret=... — Download all signups as CSV
app.get("/export-csv", (req, res) => {
    if (req.query.secret !== SECRET) {
        return res.status(401).json({ error: "Unauthorized." });
    }
    const signups = readDB();

    const headers = ["id", "name", "email", "phone", "city", "source", "created_at"];
    const csvRows = [headers.join(",")];

    signups.forEach(s => {
        const row = headers.map(h => {
            const val = String(s[h] ?? "").replace(/"/g, '""');
            return `"${val}"`;
        });
        csvRows.push(row.join(","));
    });

    const csv = csvRows.join("\r\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=\"signups.csv\"");
    return res.send(csv);
});

// ── START ──
app.listen(PORT, () => {
    console.log("Server running at http://localhost:" + PORT);
    console.log("View signups:    http://localhost:" + PORT + "/signups?secret=" + SECRET);
    console.log("Export CSV:      http://localhost:" + PORT + "/export-csv?secret=" + SECRET);
    console.log("Admin panel:     http://localhost:" + PORT + "/admin");

    if (!process.env.GMAIL_USER || process.env.GMAIL_USER === "your_gmail@gmail.com") {
        console.log("\n⚠️  EMAIL NOT CONFIGURED — Edit .env with your Gmail credentials");
    } else {
        console.log("✉️  Email: Configured for " + process.env.GMAIL_USER);
    }
});