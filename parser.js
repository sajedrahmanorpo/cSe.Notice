// Notice-list parser for https://www.nu.ac.bd/examination-notice.php
// Runs in the MV3 service worker, where DOMParser is not available,
// so this works on the raw HTML string. It is deliberately tolerant:
// table rows first, long links as a fallback.

(function (root) {
  "use strict";

  var MAX_ROWS = 200; // newest notices are listed first; that is plenty
  var MONTHS =
    "(January|February|March|April|May|June|July|August|September|October|November|December)";
  var DATE_RE = new RegExp(MONTHS + "\\s+\\d{1,2},\\s*\\d{4}", "i");

  function decodeEntities(text) {
    return String(text || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#0?39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&#(\d+);/g, function (_, n) {
        return String.fromCharCode(parseInt(n, 10));
      });
  }

  function stripTags(html) {
    return decodeEntities(
      String(html || "")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
    )
      .replace(/\s+/g, " ")
      .trim();
  }

  function resolveUrl(href, baseUrl) {
    try {
      return new URL(href, baseUrl).href;
    } catch (e) {
      return href;
    }
  }

  function pickLink(rowHtml, baseUrl) {
    var hrefs = [];
    var re = /href\s*=\s*["']([^"']+)["']/gi;
    var m;
    while ((m = re.exec(rowHtml)) !== null) hrefs.push(m[1]);

    var useful = hrefs.filter(function (h) {
      return h && !/^javascript:|^#|^mailto:/i.test(h);
    });
    if (!useful.length) return "";

    var file = useful.find(function (h) {
      return /\.(pdf|docx?|xlsx?)(\?|#|$)/i.test(h) || /uploads|notice|download/i.test(h);
    });
    return resolveUrl(file || useful[0], baseUrl);
  }

  function noticeId(title, date, link) {
    var raw = (title + "|" + date).toLowerCase();
    var hash = 5381;
    for (var i = 0; i < raw.length; i++) {
      hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
    }
    return "n" + hash.toString(36) + "-" + raw.length;
  }

  function parseNotices(html, baseUrl) {
    var source = String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ");

    var notices = [];
    var seen = {};

    function add(title, date, link) {
      title = String(title || "").replace(/\s+/g, " ").trim();
      if (title.length < 15) return;
      if (/^(title|post date|download|loading notices)/i.test(title)) return;
      var id = noticeId(title, date || "", link || "");
      if (seen[id]) return;
      seen[id] = true;
      notices.push({ id: id, title: title, date: date || "", link: link || baseUrl });
    }

    var rows = source.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    rows.slice(0, MAX_ROWS).forEach(function (row) {
      var cells = [];
      var cellRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
      var m;
      while ((m = cellRe.exec(row)) !== null) cells.push(stripTags(m[1]));
      if (!cells.length) return;

      var dateCell = cells.find(function (c) { return DATE_RE.test(c); }) || "";
      var dateMatch = dateCell.match(DATE_RE);
      var date = dateMatch ? dateMatch[0] : "";

      var title = cells
        .filter(function (c) { return c && c !== dateCell && !DATE_RE.test(c); })
        .sort(function (a, b) { return b.length - a.length; })[0];

      if (title) add(title, date, pickLink(row, baseUrl));
    });

    if (notices.length < 5) {
      // Fallback: long anchor texts, in case the markup changes.
      var linkRe = /<a[^>]+href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      var m2;
      while ((m2 = linkRe.exec(source)) !== null && notices.length < MAX_ROWS) {
        var text = stripTags(m2[2]);
        if (text.length >= 30) add(text, "", resolveUrl(m2[1], baseUrl));
      }
    }

    return notices;
  }

  var api = { parseNotices: parseNotices, stripTags: stripTags };
  root.NUParser = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : globalThis);
