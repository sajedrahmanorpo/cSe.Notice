// CSE নোটিশ - background service worker.
// Checks the NU examination notice page on a timer and notifies only
// when a NEW CSE (Professional Honours) notice appears.

importScripts("matcher.js", "parser.js");

var NOTICE_URLS = [
  "https://www.nu.ac.bd/examination-notice.php",
  "https://nu.ac.bd/examination-notice.php",
];
var PAGE_URL = NOTICE_URLS[0];
var ALARM_NAME = "nu-cse-check";
var DEFAULT_SETTINGS = { collective: true, intervalMinutes: 30 };
var MAX_SEEN = 600;
var MAX_STORED_NOTICES = 30;

async function getState() {
  var data = await chrome.storage.local.get([
    "settings", "seenIds", "notices", "unread",
    "lastCheck", "lastError", "initialized",
  ]);
  return {
    settings: Object.assign({}, DEFAULT_SETTINGS, data.settings || {}),
    seenIds: data.seenIds || [],
    notices: data.notices || [],
    unread: data.unread || 0,
    lastCheck: data.lastCheck || null,
    lastError: data.lastError || null,
    initialized: Boolean(data.initialized),
  };
}

async function setBadge(unread, hasError) {
  var text = hasError ? "!" : unread > 0 ? String(Math.min(unread, 99)) : "";
  await chrome.action.setBadgeText({ text: text });
  await chrome.action.setBadgeBackgroundColor({
    color: hasError ? "#B3261E" : "#D9A441",
  });
}

async function scheduleAlarm(intervalMinutes) {
  await chrome.alarms.clear(ALARM_NAME);
  chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: intervalMinutes,
    periodInMinutes: intervalMinutes,
  });
}

async function fetchNotices() {
  var lastError = null;
  for (var i = 0; i < NOTICE_URLS.length; i++) {
    var url = NOTICE_URLS[i];
    try {
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 25000);
      var response = await fetch(url, {
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal,
        headers: { Accept: "text/html" },
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error("HTTP " + response.status);
      var html = await response.text();
      var notices = NUParser.parseNotices(html, url);
      if (notices.length >= 5) return notices;
      lastError = new Error("নোটিশের তালিকা পাওয়া যায়নি (পেজ বদলে গেছে হতে পারে)");
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("NU সাইটে পৌঁছানো যায়নি");
}

async function notify(notice) {
  var notificationId = "nu-cse-" + notice.id;
  await chrome.storage.local.set({
    ["link:" + notificationId]: notice.link || PAGE_URL,
  });
  await chrome.notifications.create(notificationId, {
    type: "basic",
    iconUrl: "icons/icon128.png",
    title: notice.kind === "test"
      ? "Test Notification"
      : notice.kind === "collective"
        ? "NU: Collective Notice (CSE Included)"
        : "NU: New CSE Notice",
    message: notice.title,
    contextMessage: notice.date || "জাতীয় বিশ্ববিদ্যালয়",
    priority: 2,
  });
}

var checking = false;

async function checkNow(reason) {
  if (checking) return { ok: false, skipped: true };
  checking = true;
  try {
    var state = await getState();
    var all = await fetchNotices();

    // Always track with collective notices included, so toggling the
    // setting later never floods old notices as "new".
    var matched = all
      .map(function (notice) {
        var result = NUMatcher.classify(notice.title, true);
        return result.match
          ? Object.assign({}, notice, { kind: result.kind })
          : null;
      })
      .filter(Boolean);

    var seen = new Set(state.seenIds);
    var fresh = matched.filter(function (n) { return !seen.has(n.id); });

    var toNotify = state.initialized
      ? fresh.filter(function (n) {
          return n.kind === "cse" || state.settings.collective;
        })
      : [];

    var mergedNotices = matched
      .concat(state.notices.filter(function (old) {
        return !matched.some(function (n) { return n.id === old.id; });
      }))
      .slice(0, MAX_STORED_NOTICES);

    var nextSeen = state.seenIds
      .concat(fresh.map(function (n) { return n.id; }))
      .slice(-MAX_SEEN);
    var unread = state.unread + toNotify.length;

    await chrome.storage.local.set({
      seenIds: nextSeen,
      notices: mergedNotices,
      unread: unread,
      lastCheck: Date.now(),
      lastError: null,
      initialized: true,
    });
    await setBadge(unread, false);

    // One notification per new notice, newest last so it stays on top.
    for (var i = toNotify.length - 1; i >= 0; i--) {
      await notify(toNotify[i]);
    }

    return {
      ok: true,
      reason: reason || "manual",
      checked: all.length,
      matched: matched.length,
      fresh: toNotify.length,
      firstRun: !state.initialized,
    };
  } catch (error) {
    var message = String((error && error.message) || error);
    await chrome.storage.local.set({
      lastCheck: Date.now(),
      lastError: message,
    });
    var current = await getState();
    await setBadge(current.unread, true);
    return { ok: false, error: message };
  } finally {
    checking = false;
  }
}

chrome.runtime.onInstalled.addListener(async function () {
  var state = await getState();
  await scheduleAlarm(state.settings.intervalMinutes);
  await checkNow("install");
});

chrome.runtime.onStartup.addListener(async function () {
  var state = await getState();
  await scheduleAlarm(state.settings.intervalMinutes);
  await setBadge(state.unread, Boolean(state.lastError));
  await checkNow("startup");
});

chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name === ALARM_NAME) checkNow("alarm");
});

chrome.notifications.onClicked.addListener(async function (notificationId) {
  var key = "link:" + notificationId;
  var data = await chrome.storage.local.get([key]);
  await chrome.tabs.create({ url: data[key] || PAGE_URL });
  await chrome.notifications.clear(notificationId);
  await chrome.storage.local.remove([key]);
});

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  (async function () {
    if (!message || !message.type) return sendResponse({ ok: false });

    if (message.type === "checkNow") {
      return sendResponse(await checkNow("popup"));
    }
    if (message.type === "settingsChanged") {
      var state = await getState();
      await scheduleAlarm(state.settings.intervalMinutes);
      return sendResponse({ ok: true });
    }
    if (message.type === "clearUnread") {
      await chrome.storage.local.set({ unread: 0 });
      var after = await getState();
      await setBadge(0, Boolean(after.lastError));
      return sendResponse({ ok: true });
    }
    if (message.type === "testNotification") {
      await notify({
        id: "test-" + Date.now(),
        kind: "test",
        title: "CSE নোটিশ ঠিকমতো কাজ করছে।",
        date: "Test",
        link: PAGE_URL,
      });
      return sendResponse({ ok: true });
    }
    return sendResponse({ ok: false });
  })();
  return true; // async response
});
