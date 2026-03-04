const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false
});

async function migrate() {
    console.log("🚀 Starting migration...");

    const signupsFile = path.join(__dirname, "signups.json");
    const creatorsFile = path.join(__dirname, "creators.json");
    const analyticsFile = path.join(__dirname, "analytics.json");

    try {
        // 1. Migrate Signups
        if (fs.existsSync(signupsFile)) {
            const signups = JSON.parse(fs.readFileSync(signupsFile, "utf8"));
            console.log(`Found ${signups.length} signups to migrate.`);
            for (const s of signups) {
                await pool.query(
                    "INSERT INTO signups (name, email, phone, city, source, feedback, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING",
                    [s.name, s.email, s.phone, s.city, s.source, s.feedback || "", s.created_at]
                );
            }
            console.log("✅ Signups migrated.");
        }

        // 2. Migrate Creators
        if (fs.existsSync(creatorsFile)) {
            const creators = JSON.parse(fs.readFileSync(creatorsFile, "utf8"));
            console.log(`Found ${creators.length} creators to migrate.`);
            for (const c of creators) {
                await pool.query(
                    "INSERT INTO creators (name, email, phone, portfolio, equipment, created_at) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING",
                    [c.name, c.email, c.phone, c.portfolio, c.equipment, c.created_at]
                );
            }
            console.log("✅ Creators migrated.");
        }

        // 3. Migrate Analytics
        if (fs.existsSync(analyticsFile)) {
            const analytics = JSON.parse(fs.readFileSync(analyticsFile, "utf8"));
            if (analytics.visits) {
                await pool.query(
                    "INSERT INTO analytics (key, value) VALUES ('visits', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
                    [analytics.visits]
                );
                console.log("✅ Analytics migrated.");
            }
        }

        console.log("🎉 Migration finished successfully!");
    } catch (err) {
        console.error("❌ Migration failed:", err);
    } finally {
        await pool.end();
    }
}

migrate();
