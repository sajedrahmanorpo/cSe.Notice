"use strict";

var PAGE_URL = "https://www.nu.ac.bd/examination-notice.php";
var DEFAULT_SETTINGS = { collective: true, intervalMinutes: 30 };

var statusBox = document.getElementById("statusBox");
var statusTitle = document.getElementById("statusTitle");
var statusDetail = document.getElementById("statusDetail");
var checkBtn = document.getElementById("checkBtn");
var noticeList = document.getElementById("noticeList");
var emptyState = document.getElementById("emptyState");
var collectiveToggle = document.getElementById("collectiveToggle");
var intervalSelect = document.getElementById("intervalSelect");

function formatTime(timestamp) {
  if (!timestamp) return "এখনো চেক হয়নি";
  return new Date(timestamp).toLocaleString("bn-BD-u-nu-latn", {
    day: "numeric", month: "short",
    hour: "numeric", minute: "2-digit", hour12: true,
  });
}

function intervalLabel(minutes) {
  if (minutes >= 60) {
    return (minutes / 60).toLocaleString("bn-BD-u-nu-latn") + " ঘণ্টা";
  }
  return minutes.toLocaleString("bn-BD-u-nu-latn") + " মিনিট";
}

async function render() {
  var data = await chrome.storage.local.get([
    "settings", "notices", "lastCheck", "lastError", "initialized",
  ]);
  var settings = Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
  collectiveToggle.checked = settings.collective;
  intervalSelect.value = String(settings.intervalMinutes);

  if (data.lastError) {
    statusBox.classList.add("error");
    statusTitle.textContent = "Check Failed";
    statusDetail.textContent = data.lastError + " · " + formatTime(data.lastCheck);
  } else if (!data.initialized) {
    statusBox.classList.remove("error");
    statusTitle.textContent = "First Check Running…";
    statusDetail.textContent = "NU পেজ থেকে নোটিশ আনা হচ্ছে";
  } else {
    statusBox.classList.remove("error");
    statusTitle.textContent = "Tracking Active";
    statusDetail.textContent =
      "শেষ চেক: " + formatTime(data.lastCheck) +
      " · প্রতি " + intervalLabel(settings.intervalMinutes) + " পর পর";
  }

  var notices = (data.notices || []).filter(function (notice) {
    return notice.kind === "cse" || settings.collective;
  });

  noticeList.innerHTML = "";
  emptyState.hidden = notices.length > 0;

  notices.slice(0, 15).forEach(function (notice) {
    var li = document.createElement("li");

    var meta = document.createElement("div");
    meta.className = "meta";
    var tag = document.createElement("span");
    tag.className = "tag" + (notice.kind === "collective" ? " collective" : "");
    tag.textContent = notice.kind === "collective" ? "Collective" : "CSE";
    meta.appendChild(tag);
    if (notice.date) {
      var date = document.createElement("span");
      date.textContent = notice.date;
      meta.appendChild(date);
    }

    var link = document.createElement("a");
    link.href = notice.link || PAGE_URL;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = notice.title;

    li.appendChild(meta);
    li.appendChild(link);
    noticeList.appendChild(li);
  });
}

async function saveSettings() {
  var settings = {
    collective: collectiveToggle.checked,
    intervalMinutes: parseInt(intervalSelect.value, 10) || 30,
  };
  await chrome.storage.local.set({ settings: settings });
  await chrome.runtime.sendMessage({ type: "settingsChanged" });
  await render();
}

checkBtn.addEventListener("click", async function () {
  checkBtn.disabled = true;
  statusTitle.textContent = "Checking…";
  statusDetail.textContent = "NU পেজ থেকে নোটিশ আনা হচ্ছে";
  try {
    await chrome.runtime.sendMessage({ type: "checkNow" });
  } finally {
    checkBtn.disabled = false;
    await render();
  }
});

collectiveToggle.addEventListener("change", saveSettings);
intervalSelect.addEventListener("change", saveSettings);

document.getElementById("openPageBtn").addEventListener("click", function () {
  chrome.tabs.create({ url: PAGE_URL });
});

document.getElementById("testBtn").addEventListener("click", function () {
  chrome.runtime.sendMessage({ type: "testNotification" });
});

chrome.storage.onChanged.addListener(function () { render(); });

(async function init() {
  await render();
  // Opening the popup means he has seen the new notices.
  await chrome.runtime.sendMessage({ type: "clearUnread" });
})();
