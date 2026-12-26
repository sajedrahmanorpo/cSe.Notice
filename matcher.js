// NU CSE (Professional Honours) notice matcher.
// Shared by the background service worker, the popup and the node tests.
//
// Only CSE notices pass. Two kinds:
//  1. CSE named in the title, e.g.
//     "২০২৪ সালের বি.এসসি (অনার্স) ইন কম্পিউটার সায়েন্স এন্ড ইঞ্জিনিয়ারিং (CSE)
//      দ্বিতীয় বর্ষ ৪র্থ সেমিস্টার পরীক্ষার উত্তরপত্র পুনঃমূল্যায়ন..."
//     (Note: these titles usually never say the word "প্রফেশনাল".)
//  2. Collective notices covering all Professional Honours courses,
//     CSE included, without naming CSE, e.g.
//     "২০২৬ সালের সমন্বিত ১০ টি কোর্সের প্রথম বর্ষ ১ম সেমিস্টার পরীক্ষার
//      ফরম পূরনের সময় বৃদ্ধি সংক্রান্ত বিজ্ঞপ্তি।"
//     These can be turned off in the popup.
//
// Postgraduate CSE (MCSE / Masters in CSE) is excluded: that is not
// Professional Honours.

(function (root) {
  "use strict";

  function normalize(title) {
    return String(title || "")
      .replace(/[​-‍﻿]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  var CSE_PATTERNS = [
    /\bcse\b/,
    /কম্পিউটার সা[য়য]েন্স এন্ড ইঞ্জিনিয়ারিং/,
    /computer science and engineering/,
  ];

  var POSTGRAD_PATTERNS = [
    /\bmcse\b/,
    /মাস্টার্স ইন কম্পিউটার/,
    /মাস্টার্স.*\bcse\b/,
    /\bmsc\b.*\bcse\b/,
    /এমএসসি.*\bcse\b/,
    /masters? (in|of) computer/,
  ];

  var COLLECTIVE_PATTERNS = [
    /প্রফেশনাল সকল কোর্স/,
    /স্নাতক\s*\(\s*সম্মান\s*\)\s*প্রফেশনাল/,
    /প্রফেশনাল (প্রথম|দ্বিতীয়|তৃতীয়|চতুর্থ|১ম|২য়|৩য়|৪র্থ) বর্ষ.*সমন্বিত/,
    /প্রফেশনাল.*সমন্বিত (পরীক্ষা|কোর্স)/,
    /সমন্বিত\s*[০-৯0-9]+\s*টি কোর্স.*সেমিস্টার/,
    /সমন্বিত (পরীক্ষা|কোর্স).*সেমিস্টার/,
  ];

  // Returns { match, kind } where kind is "cse", "collective" or null.
  function classify(title, includeCollective) {
    var t = normalize(title);
    if (!t) return { match: false, kind: null };

    var postgrad = POSTGRAD_PATTERNS.some(function (p) { return p.test(t); });
    if (postgrad) return { match: false, kind: null };

    var isCse = CSE_PATTERNS.some(function (p) { return p.test(t); });
    if (isCse) return { match: true, kind: "cse" };

    if (includeCollective !== false) {
      var collective = COLLECTIVE_PATTERNS.some(function (p) { return p.test(t); });
      if (collective) return { match: true, kind: "collective" };
    }

    return { match: false, kind: null };
  }

  var api = { normalize: normalize, classify: classify };
  root.NUMatcher = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : globalThis);
