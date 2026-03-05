## 2. Setup Firebase (FREE)

1. You have already completed this step by downloading the `firebase-service-account.json` file.
2. In your deployment environment (like Render), you will need to provide these credentials. The easiest way is to either:
   - Upload the `firebase-service-account.json` securely to your server.
   - Or, copy the JSON file contents and store them as a single environment variable (e.g., `FIREBASE_CERT`), then update `server.js` to parse it. 

## 3. Deploy on Render

1.  Go to your **Web Service** on Render.
2.  Click the **Environment** tab.
3.  Add/Edit the following **Environment Variables**:
    -   `GMAIL_USER`: Your Gmail.
    -   `GMAIL_PASS`: Your Gmail App Password.
    -   `ADMIN_SECRET`: Your chosen admin password.
    -   `NODE_ENV`: Set to `production`.
    *(Note: You no longer need `DATABASE_URL`!)*
4. If Render allows secret files, upload your `firebase-service-account.json`. If not, we will need to update `server.js` to read the Firebase credentials from an environment variable.
5.  Click **Save Changes**.

## 4. Auto-Migration

I have automated the migration for you! Once your site is "Live" on Render:
1. It will automatically connect to Firebase.
2. If the Firebase database is empty, it will pull any signups from your local JSON files and move them to Firestore.

## 4. Verify Deployment

1.  Once Render finishes, it provides a URL like `https://clickcutgo.onrender.com`.
2.  Test it: `https://your-url.onrender.com/admin`.
3.  Login with your secret key.
