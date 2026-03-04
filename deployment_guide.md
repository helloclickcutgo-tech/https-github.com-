# Deployment Guide: ClickCutGo Backend

Follow these steps to deploy your project to **Render.com**.

## 1. Push to GitHub

1.  Create a new repository on [GitHub](https://github.com/new).
2.  Initialize git in your folder if you haven't:
    ```bash
    git init
    git add .
    git commit -m "Initialize project"
    ```
3.  Link it to GitHub and push:
    ```bash
    git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
    git branch -M main
    git push -u origin main
    ```

## 2. Deploy on Render

1.  Login to [Render.com](https://dashboard.render.com).
2.  **Create a Database**: Click **New +** -> **PostgreSQL**. Name it `clickcutgo-db` and pick the Free plan.
3.  **Create Web Service**: Click **New +** -> **Web Service**.
4.  Connect your GitHub repository.
5.  Render will automatically see the `render.yaml` file.
6.  You will be prompted to enter the following **Environment Variables**:
    -   `DATABASE_URL`: Copy the **Internal Database URL** from your Postgres service page.
    -   `GMAIL_USER`: Your Gmail address.
    -   `GMAIL_PASS`: Your Gmail App Password.
    -   `ADMIN_SECRET`: Your chosen admin password.
    -   `NODE_ENV`: Set to `production`.
7.  Click **Create Web Service**.

## 3. Migrate Existing Data

Since the database will start empty, you need to run the migration script:

1.  Go to your Web Service in the Render Dashboard.
2.  Click on the **Shell** tab (on the left menu).
3.  Type: `node migrate.js`
4.  Press Enter. This will move your signups from the `.json` files into the database.

## 4. Verify Deployment

1.  Once Render finishes, it provides a URL like `https://clickcutgo.onrender.com`.
2.  Test it: `https://your-url.onrender.com/admin`.
3.  Login with your secret key.
