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
2.  Click **New +** -> **Blueprint**.
3.  Connect your GitHub repository.
4.  Render will automatically see the `render.yaml` file.
5.  You will be prompted to enter the following **Environment Variables**:
    -   `GMAIL_USER`: Your Gmail address.
    -   `GMAIL_PASS`: Your Gmail App Password.
    -   `ADMIN_SECRET`: Your chosen admin password (current: `clickcutgo2025`).
6.  Click **Apply**.

## 3. Storage Caution

> [!CAUTION]
> **Ephemeral Storage Warning**: On Render's Free Tier, files like `signups.json` and `creators.json` are **temporary**. If the server restarts or sleeps, you will lose new signups. **Always export your CSV data regularly!** For long-term storage, you'll eventually need a database.

## 4. Verify Deployment

1.  Once Render finishes, it provides a URL like `https://clickcutgo-backend.onrender.com`.
2.  Test it: `https://your-url.onrender.com/admin`.
3.  Login with your secret key.
