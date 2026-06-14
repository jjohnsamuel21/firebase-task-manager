// functions/index.js
// ----------------------------------------------------------------------
// Cloud Functions (2nd gen) demo. Three patterns shown:
//
// 1. onDocumentCreated -- fires when a new "tasks/{taskId}" doc is
//    created, and sends an FCM push to every device the user has
//    registered (server-side logic example).
//
// 2. onSchedule -- a daily cron job that counts each user's
//    incomplete tasks and could send a "reminder" notification.
//
// 3. onCall -- a callable function the React app can invoke directly
//    (e.g. "mark all tasks complete").
//
// NOTE: Functions run on the Blaze (pay-as-you-go) plan, but the free
// tier (2M invocations/month) covers this demo entirely. Use the
// Emulator Suite (see GUIDE.md) to test all of this for free, with
// no plan upgrade at all.
// ----------------------------------------------------------------------

const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

// ------------------------------------------------------------------------
// 1. Firestore trigger: new task created -> push notification
// ------------------------------------------------------------------------
exports.onTaskCreated = onDocumentCreated("tasks/{taskId}", async (event) => {
  const task = event.data.data();
  const { userId, title } = task;

  // Look up every FCM token the user has registered (one per device)
  const tokensSnap = await db
    .collection("users")
    .doc(userId)
    .collection("fcmTokens")
    .get();

  if (tokensSnap.empty) {
    logger.info(`No FCM tokens for user ${userId}, skipping push.`);
    return;
  }

  const tokens = tokensSnap.docs.map((d) => d.id);

  const message = {
    notification: {
      title: "New task added",
      body: title,
    },
    tokens, // sendEachForMulticast accepts up to 500 tokens at once
  };

  const response = await messaging.sendEachForMulticast(message);
  logger.info(
    `Sent notification: ${response.successCount} succeeded, ${response.failureCount} failed.`
  );

  // Clean up any tokens that are no longer valid (uninstalled app,
  // revoked permission, etc.)
  response.responses.forEach((resp, idx) => {
    if (!resp.success) {
      const code = resp.error && resp.error.code;
      if (
        code === "messaging/invalid-registration-token" ||
        code === "messaging/registration-token-not-registered"
      ) {
        db.collection("users")
          .doc(userId)
          .collection("fcmTokens")
          .doc(tokens[idx])
          .delete()
          .catch(() => {});
      }
    }
  });
});

// ------------------------------------------------------------------------
// 2. Scheduled function: daily digest at 8am IST
//    (cron syntax: minute hour day month weekday)
// ------------------------------------------------------------------------
exports.dailyTaskReminder = onSchedule(
  { schedule: "0 8 * * *", timeZone: "Asia/Kolkata" },
  async () => {
    const usersSnap = await db.collection("users").get();

    for (const userDoc of usersSnap.docs) {
      const incompleteSnap = await db
        .collection("tasks")
        .where("userId", "==", userDoc.id)
        .where("completed", "==", false)
        .get();

      if (incompleteSnap.empty) continue;

      const tokensSnap = await userDoc.ref.collection("fcmTokens").get();
      if (tokensSnap.empty) continue;

      const tokens = tokensSnap.docs.map((d) => d.id);

      await messaging.sendEachForMulticast({
        notification: {
          title: "Daily reminder",
          body: `You have ${incompleteSnap.size} task(s) left to complete.`,
        },
        tokens,
      });
    }

    logger.info("Daily task reminder run complete.");
  }
);

// ------------------------------------------------------------------------
// 3. Callable function: mark all of the current user's tasks complete
// ------------------------------------------------------------------------
exports.markAllTasksComplete = onCall(async (request) => {
  // request.auth is populated automatically from the caller's ID token
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "You must be logged in.");
  }

  const uid = request.auth.uid;

  const snap = await db
    .collection("tasks")
    .where("userId", "==", uid)
    .where("completed", "==", false)
    .get();

  const batch = db.batch();
  snap.docs.forEach((d) => batch.update(d.ref, { completed: true }));
  await batch.commit();

  return { updated: snap.size };
});
