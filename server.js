const express = require("express");
const cors = require("cors");
const path = require("path");
const nodemailer = require("nodemailer");
const admin = require("firebase-admin");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;
const SECRET = process.env.ADMIN_SECRET || "clickcutgo2025";

// ── FIREBASE CONFIG ──
let db;
try {
  let serviceAccount;

  // 1. Check for the user-requested FIREBASE_SERVICE_ACCOUNT (or FIREBASE_CERT we used previously)
  if (process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_CERT) {
    console.log("🔒 Loading Firebase credentials from environment variable.");
    const certString = process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_CERT;
    serviceAccount = JSON.parse(certString);
  } else {
    // 2. Local fallback using fs.readFileSync (This prevents Netlify's bundler from crashing on missing require)
    console.log("📂 Loading Firebase credentials from local file.");
    const fs = require('fs');
    serviceAccount = JSON.parse(fs.readFileSync("./firebase-service-account.json", "utf8"));
  }

  // 3. Initialize Firebase Admin if not already initialized
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }

  db = admin.firestore();
  console.log("✅ Firebase Admin initialized successfully.");
} catch (error) {
  console.warn("⚠️  Could not initialize Firebase Admin! Ensure FIREBASE_SERVICE_ACCOUNT is set in Netlify Environment Variables.");
  console.error(error);
  db = null;
}

// Initialize database tables (Migration from JSON if empty)
async function initDB() {
  if (!db) return;
  try {
    const signupsSnapshot = await db.collection("signups").limit(1).get();
    if (signupsSnapshot.empty) {
      console.log("🗄️ Empty database detected. Checking for JSON data to migrate...");
      const fs = require("fs");
      const path = require("path");
      const signupsFile = path.join(__dirname, "signups.json");
      const creatorsFile = path.join(__dirname, "creators.json");
      const analyticsFile = path.join(__dirname, "analytics.json");

      // Migrate Signups
      if (fs.existsSync(signupsFile)) {
        const signups = JSON.parse(fs.readFileSync(signupsFile, "utf8"));
        const batch = db.batch();
        for (const s of signups) {
          const docRef = db.collection("signups").doc();
          batch.set(docRef, {
            name: s.name, email: s.email, phone: s.phone, city: s.city,
            source: s.source, feedback: s.feedback || "", created_at: s.created_at || new Date().toISOString()
          });
        }
        await batch.commit();
        console.log(`✅ Migrated ${signups.length} signups from JSON.`);
      }

      // Migrate Creators
      if (fs.existsSync(creatorsFile)) {
        const creators = JSON.parse(fs.readFileSync(creatorsFile, "utf8"));
        const batch = db.batch();
        for (const c of creators) {
          const docRef = db.collection("creators").doc();
          batch.set(docRef, {
            name: c.name, email: c.email, phone: c.phone, portfolio: c.portfolio,
            equipment: c.equipment, created_at: c.created_at || new Date().toISOString()
          });
        }
        await batch.commit();
        console.log(`✅ Migrated ${creators.length} creators from JSON.`);
      }

      // Migrate Analytics
      if (fs.existsSync(analyticsFile)) {
        const analytics = JSON.parse(fs.readFileSync(analyticsFile, "utf8"));
        if (analytics.visits) {
          await db.collection("analytics").doc("visits").set({ value: parseInt(analytics.visits) || 0 }, { merge: true });
          console.log("✅ Migrated analytics visits.");
        }
      }
    }
    console.log("✅ Database initialized (Firestore)");
  } catch (err) {
    console.error("❌ Database initialization error:", err);
  }
}
initDB();

// ── MIDDLEWARE ──
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.static(__dirname));

// ── ANALYTICS MIDDLEWARE ──
async function trackVisit(req, res, next) {
  // Only track root hits or index.html
  if (req.path === "/" || req.path === "/index.html") {
    try {
      if (db) {
        await db.collection("analytics").doc("visits").set({
          value: admin.firestore.FieldValue.increment(1)
        }, { merge: true });
      }
    } catch (e) {
      console.error("Analytics Error:", e);
    }
  }
  next();
}
app.use(trackVisit);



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
            <td style="background:linear-gradient(90deg,#e63900,#ff5c33);height:4px;"></td>
          </tr>

          <!-- HEADER -->
          <tr>
            <td align="center" style="padding:40px 40px 28px;">
              <div style="font-size:24px;font-weight:800;letter-spacing:-0.03em;color:#f4efe8;font-family:sans-serif;">
                Click<span style="color:#e63900;">cut</span>go
              </div>
              <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:rgba(244,239,232,0.3);margin-top:4px;">
                India's Instant Reel Studio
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
              <div style="display:inline-block;background:rgba(255,77,0,0.1);border:1px solid rgba(255,77,0,0.3);color:#ff4d00;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:16px;">⚡ 10-Min Instant Delivery</div>
              <p style="margin:0;font-size:15px;line-height:1.8;color:rgba(244,239,232,0.55);max-width:380px;">
                You're officially on the ClickCutGo waitlist. We're bringing <strong style="color:#ffffff;">10-minute delivery</strong> and exclusive early-bird pricing to your city soon. 🎁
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
                          <div style="width:32px;height:32px;background:rgba(255,77,0,0.08);border:1px solid rgba(255,77,0,0.2);border-radius:8px;text-align:center;line-height:32px;font-size:15px;">🌟</div>
                        </td>
                        <td style="padding-left:12px;vertical-align:middle;">
                          <div style="font-size:13px;font-weight:700;color:#f4efe8;margin-bottom:2px;">10-Min Delivery</div>
                          <div style="font-size:12px;color:rgba(244,239,232,0.45);line-height:1.6;">From shoot to finished reel in just 10 minutes ⚡</div>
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

          <!-- COUPON SECTION -->
          <tr>
            <td align="center" style="padding:32px 40px;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;color:rgba(244,239,232,0.35);margin-bottom:16px;">🎟️ Your Exclusive Waitlist Coupon</div>
              <table cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg,rgba(255,77,0,0.1),rgba(255,122,56,0.05));border:1px solid rgba(255,77,0,0.3);border-radius:16px;padding:24px 32px;display:inline-table;width:100%;max-width:400px;">
                <tr>
                  <td align="center">
                    <div style="display:inline-block;background:#ff4d00;color:#fff;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;padding:5px 16px;border-radius:20px;margin-bottom:14px;">50% OFF — Every Plan</div>
                    <div style="font-size:13px;color:rgba(244,239,232,0.55);line-height:1.7;margin-bottom:20px;">Use your coupon at launch to get <strong style="color:#ff4d00;">50% off whichever plan you choose</strong>. Here's what's on the table:</div>
                    <!-- Category: Reels -->
                    <div style="font-size:11px;font-weight:700;color:rgba(244,239,232,0.3);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px;text-align:left;">🎬 Event Reels</div>
                    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:20px;">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                          <div style="font-size:12px;font-weight:700;color:#f4efe8;">Express Reel</div>
                          <div style="font-size:11px;color:rgba(244,239,232,0.4);">1 hr shoot · 1 reel</div>
                        </td>
                        <td align="right" style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                          <span style="font-size:11px;color:rgba(244,239,232,0.25);text-decoration:line-through;">₹1,999</span>
                          <span style="font-size:15px;font-weight:800;color:#ff4d00;margin-left:6px;">₹999</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <div style="font-size:12px;font-weight:700;color:#f4efe8;">Creator Pro ⭐</div>
                          <div style="font-size:11px;color:rgba(244,239,232,0.4);">3 hrs shoot · 3 reels · Priority edit</div>
                        </td>
                        <td align="right" style="padding:8px 0;">
                          <span style="font-size:11px;color:rgba(244,239,232,0.25);text-decoration:line-through;">₹4,999</span>
                          <span style="font-size:15px;font-weight:800;color:#ff4d00;margin-left:6px;">₹2,499</span>
                        </td>
                      </tr>
                    </table>

                    <!-- Category: Weddings -->
                    <div style="font-size:11px;font-weight:700;color:rgba(244,239,232,0.3);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px;text-align:left;">💍 Wedding Packages</div>
                    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:16px;">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                          <div style="font-size:12px;font-weight:700;color:#f4efe8;">Signature Wedding</div>
                          <div style="font-size:11px;color:rgba(244,239,232,0.4);">1 Event · 3 Reels · Portraits</div>
                        </td>
                        <td align="right" style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                          <span style="font-size:11px;color:rgba(244,239,232,0.25);text-decoration:line-through;">₹14,999</span>
                          <span style="font-size:15px;font-weight:800;color:#ff4d00;margin-left:6px;">₹7,499</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                          <div style="font-size:12px;font-weight:700;color:#f4efe8;">Grand Wedding</div>
                          <div style="font-size:11px;color:rgba(244,239,232,0.4);">2 Events · 6 Reels · Portraits</div>
                        </td>
                        <td align="right" style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                          <span style="font-size:11px;color:rgba(244,239,232,0.25);text-decoration:line-through;">₹24,999</span>
                          <span style="font-size:15px;font-weight:800;color:#ff4d00;margin-left:6px;">₹12,499</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;">
                          <div style="font-size:12px;font-weight:700;color:#f4efe8;">Royal Wedding 👑</div>
                          <div style="font-size:11px;color:rgba(244,239,232,0.4);">3 Events · 10 Reels · Onsite Creator</div>
                        </td>
                        <td align="right" style="padding:8px 0;">
                          <span style="font-size:11px;color:rgba(244,239,232,0.25);text-decoration:line-through;">₹39,999</span>
                          <span style="font-size:15px;font-weight:800;color:#ff4d00;margin-left:6px;">₹19,999</span>
                        </td>
                      </tr>
                    </table>
                    <div style="font-size:11px;color:rgba(244,239,232,0.35);line-height:1.6;">Your coupon will be valid at launch.<br/>Prices go up once we open to the public.</div>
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
                    <a href="https://wa.me/?text=Hey!%20Check%20out%20ClickCutGo%20-%20India's%20instant%20reel%20studio!%20Join%20the%20waitlist%20today%20to%20get%2050%25%20off:%20https://clickcutgo.com"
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
                © 2025 ClickCutGo · India<br/>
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
    return { success: false, error: "Email credentials missing in environment variables." };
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
    const info = await freshTransporter.sendMail({
      from: `"ClickCutGo" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `🎉 You're #${position} on the ClickCutGo Waitlist, ${name}!`,
      html: buildWelcomeEmail(name, position),
    });
    console.log(`✅ Welcome email sent to: ${email} (ID: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`❌ Email failed for ${email}:`, err);
    return { success: false, error: err.message };
  }
}

// ── TEST EMAIL ENDPOINT ──
app.post("/test-email", async (req, res) => {
  const { secret, email } = req.body;
  if (secret !== SECRET) return res.status(401).json({ error: "Unauthorized" });
  if (!email) return res.status(400).json({ error: "Email required" });

  console.log(`🧪 Diagnostic: Sending test email to ${email}...`);
  const result = await sendWelcomeEmail("Test User", email, 0);
  if (result.success) {
    res.json({ success: true, message: "Test email sent! Check your inbox." });
  } else {
    res.status(500).json({ success: false, error: result.error, hint: "Check your Environment Variables and Gmail App Password." });
  }
});

// ── ROUTES ──

// Serve main website
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Serve admin panel — NOT linked from main site
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

// POST /join — Save new signup + send welcome email
app.post("/join", async (req, res) => {
  if (!db) return res.status(500).json({ error: "Database not configured." });
  const { name, email, phone, city, source, feedback } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "Name and Email are required." });
  }
  if (!email.includes("@")) {
    return res.status(400).json({ error: "Invalid email address." });
  }

  try {
    const emailClean = email.trim().toLowerCase();

    // Check if exists
    const checkSnapshot = await db.collection("signups").where("email", "==", emailClean).limit(1).get();
    if (!checkSnapshot.empty) {
      return res.status(409).json({ error: "This email is already registered." });
    }

    // Insert
    await db.collection("signups").add({
      name: name.trim(),
      email: emailClean,
      phone: phone?.trim() || "",
      city: city?.trim() || "India",
      source: source || "waitlist_page",
      feedback: feedback?.trim() || "",
      created_at: new Date().toISOString()
    });

    console.log("New signup: " + name.trim() + " <" + emailClean + ">");

    // Get position by counting total rows
    const countSnapshot = await db.collection("signups").count().get();
    const position = countSnapshot.data().count;

    // Send welcome email (non-blocking)
    sendWelcomeEmail(name.trim(), emailClean, position).catch(err => {
      console.error("❌ ERROR: Email failed to send:", err);
    });

    return res.status(201).json({ success: true, message: "You're on the waitlist!" });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Database error. Please try again later." });
  }
});

// POST /creator-apply — Handle creator applications
app.post("/creator-apply", async (req, res) => {
  if (!db) return res.status(500).json({ error: "Database not configured." });
  const { name, email, phone, portfolio, equipment } = req.body;

  if (!name || !email || !portfolio) {
    return res.status(400).json({ error: "Name, Email, and Portfolio are required." });
  }

  try {
    const emailClean = email.trim().toLowerCase();

    const checkSnapshot = await db.collection("creators").where("email", "==", emailClean).limit(1).get();
    if (!checkSnapshot.empty) {
      return res.status(409).json({ error: "Application already received with this email." });
    }

    await db.collection("creators").add({
      name: name.trim(),
      email: emailClean,
      phone: phone?.trim() || "",
      portfolio: portfolio.trim(),
      equipment: equipment?.trim() || "",
      created_at: new Date().toISOString()
    });

    console.log("New Creator Application: " + name.trim() + " <" + emailClean + ">");
    return res.status(201).json({ success: true, message: "Application received! We'll be in touch." });
  } catch (err) {
    console.error("Creator application error:", err);
    return res.status(500).json({ error: "Database error. Please try again later." });
  }
});

// GET /stats — Public count for frontend
app.get("/stats", async (req, res) => {
  if (!db) return res.json({ total_signups: 0, total_visits: 0, conversion_rate: 0 });
  try {
    const signupCountSnapshot = await db.collection("signups").count().get();
    const count = signupCountSnapshot.data().count;

    const visitDoc = await db.collection("analytics").doc("visits").get();
    const visits = visitDoc.exists ? (visitDoc.data().value || 0) : 0;

    return res.json({
      total_signups: count,
      total_visits: visits,
      conversion_rate: visits > 0 ? ((count / visits) * 100).toFixed(1) : 0
    });
  } catch (err) {
    return res.status(500).json({ error: "Error fetching stats" });
  }
});

// GET /verify-secret?secret=... — Check if secret is correct
app.get("/verify-secret", (req, res) => {
  if (req.query.secret !== SECRET) {
    return res.status(401).json({ error: "Unauthorized." });
  }
  return res.json({ success: true });
});

// GET /signups?secret=... — View all signups
app.get("/signups", async (req, res) => {
  if (req.query.secret !== SECRET) {
    return res.status(401).json({ error: "Unauthorized." });
  }
  if (!db) return res.status(500).json({ error: "Database not configured." });
  try {
    const signupSnapshot = await db.collection("signups").orderBy("created_at", "desc").get();
    const signups = signupSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const creatorSnapshot = await db.collection("creators").orderBy("created_at", "desc").get();
    const creators = creatorSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const visitDoc = await db.collection("analytics").doc("visits").get();
    const visits = visitDoc.exists ? (visitDoc.data().value || 0) : 0;

    return res.json({
      total: signups.length,
      visits,
      signups,
      creators
    });
  } catch (err) {
    console.error("Error fetching admin data:", err);
    return res.status(500).json({ error: "Error fetching signups" });
  }
});

// DELETE /signup/:id?secret=... — Remove a signup
app.delete("/signup/:id", async (req, res) => {
  if (req.query.secret !== SECRET) {
    return res.status(401).json({ error: "Unauthorized." });
  }
  if (!db) return res.status(500).json({ error: "Database not configured." });
  try {
    const id = req.params.id;
    const docRef = db.collection("signups").doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res.status(404).json({ error: "Signup not found." });
    }

    await docRef.delete();
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Error deleting signup" });
  }
});

// GET /export-csv?secret=... — Download all signups as CSV
app.get("/export-csv", async (req, res) => {
  if (req.query.secret !== SECRET) {
    return res.status(401).json({ error: "Unauthorized." });
  }
  if (!db) return res.status(500).send("Database not configured.");
  try {
    const signupSnapshot = await db.collection("signups").orderBy("created_at", "asc").get();
    const signups = signupSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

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
  } catch (err) {
    console.error("CSV Export error:", err);
    return res.status(500).send("Error generating CSV");
  }
});

// ── START ──

// Export the app for serverless functions (like Netlify)
module.exports = app;

// Only start the server natively if we are NOT running in a serverless environment
const isServerless = process.env.NETLIFY === "true" || process.env.NOW_REGION != null || process.env.AWS_EXECUTION_ENV != null;

if (!isServerless) {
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
}