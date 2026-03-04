## 2. Setup Supabase Database (FREE)

1.  Go to [Supabase.com](https://supabase.com) and sign in (use GitHub for 1-click).
2.  Click **New Project**. Name it `clickcutgo`, set a password, and pick the region closest to you.
3.  Wait 1-2 mins for it to set up.
4.  Go to **Project Settings** (the gear icon on the left) -> **Database**.
5.  Scroll down to **Connection String**.
6.  Select **URI** and copy the string. It looks like:
    `postgresql://postgres.[YOUR-USER]:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres`
    *(Make sure to replace `[YOUR-PASSWORD]` with the password you chose!)*

## 3. Deploy on Render

1.  Go to your **Web Service** on Render.
2.  Click the **Environment** tab.
3.  Add/Edit the following **Environment Variables**:
    -   `DATABASE_URL`: Paste your **Supabase Connection URI**.
    -   `GMAIL_USER`: Your Gmail.
    -   `GMAIL_PASS`: Your Gmail App Password.
    -   `ADMIN_SECRET`: Your chosen admin password.
    -   `NODE_ENV`: Set to `production`.
4.  Click **Save Changes**.

## 4. Auto-Migration

I have automated the migration for you! Once your site is "Live" on Render:
1. It will automatically connect to Supabase.
2. If the database is empty, it will pull your 8 signups from the JSON files and move them to Supabase.
3. You can verify this by checking your `/admin` panel.

## 4. Verify Deployment

1.  Once Render finishes, it provides a URL like `https://clickcutgo.onrender.com`.
2.  Test it: `https://your-url.onrender.com/admin`.
3.  Login with your secret key.
