/* Covenchain signature hashtags.
   Every coin gets a hashtag from its name (CamelCase, letters and digits only)
   with COV on the end, e.g. Thundr -> #ThundrCOV.
   Works in the browser and in Node tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.CovenchainHashtags = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STANDARD_SHARE_TAGS = "#covenchain #covenant #crypto #web3 #blockchain #quantum";
  var X_CHAR_LIMIT = 280;
  var MAX_HASHTAG_LEN = 48; // including '#', so X posts stay under 280 with the standard line

  function partsFromName(name) {
    return String(name || "").split(/[^A-Za-z0-9]+/).filter(Boolean);
  }

  function titleCasePart(part) {
    if (part === part.toUpperCase() || part === part.toLowerCase()) {
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    }
    return part.charAt(0).toUpperCase() + part.slice(1);
  }

  function camelCaseName(name) {
    return partsFromName(name).map(titleCasePart).join("");
  }

  function stripTrailingCov(slug) {
    return String(slug || "").replace(/COV$/i, "");
  }

  function coinHashtag(name, opts) {
    opts = opts || {};
    var slug = stripTrailingCov(camelCaseName(name));
    if (!slug) return "";
    var maxLen = Number(opts.maxLength) > 0 ? Number(opts.maxLength) : MAX_HASHTAG_LEN;
    var maxSlug = Math.max(1, maxLen - 4); // "#" + slug + "COV"
    if (slug.length > maxSlug) slug = slug.slice(0, maxSlug);
    slug = stripTrailingCov(slug) || slug;
    if (!slug) return "";
    return "#" + slug + "COV";
  }

  function isSignatureHashtag(tag) {
    var t = String(tag || "").trim();
    if (!t) return false;
    if (t.charAt(0) !== "#") t = "#" + t;
    if (/^#covenchain$/i.test(t) || /^#covenant$/i.test(t)) return false;
    return /^#[A-Za-z0-9]+COV$/i.test(t);
  }

  function resolveCoinHashtag(coin) {
    coin = coin || {};
    var generated = coinHashtag(coin.name || "");
    var tags = [];
    if (coin.hashtag) tags.push(coin.hashtag);
    if (Array.isArray(coin.hashtags)) {
      for (var i = 0; i < coin.hashtags.length; i++) tags.push(coin.hashtags[i]);
    }
    var n, tag, cleaned;
    for (n = 0; n < tags.length; n++) {
      cleaned = String(tags[n] || "").trim();
      if (!cleaned) continue;
      tag = cleaned.charAt(0) === "#" ? cleaned : "#" + cleaned;
      if (generated && tag.toLowerCase() === generated.toLowerCase()) return generated;
    }
    for (n = 0; n < tags.length; n++) {
      cleaned = String(tags[n] || "").trim();
      if (!cleaned) continue;
      tag = cleaned.charAt(0) === "#" ? cleaned : "#" + cleaned;
      if (isSignatureHashtag(tag)) return tag;
    }
    for (n = 0; n < tags.length; n++) {
      cleaned = String(tags[n] || "").trim();
      if (!cleaned) continue;
      return cleaned.charAt(0) === "#" ? cleaned : "#" + cleaned;
    }
    return generated;
  }

  function clampToX(text) {
    var s = String(text || "");
    if (s.length <= X_CHAR_LIMIT) return s;
    return s.slice(0, X_CHAR_LIMIT).replace(/\s+\S*$/, "").trim();
  }

  function shareText(input) {
    input = input || {};
    var tag = input.hashtag || coinHashtag(input.name || "");
    if (input.maxLength && tag) {
      tag = coinHashtag(input.name || tag.replace(/^#/, ""), { maxLength: input.maxLength });
    }
    var url = String(input.url || "").trim();
    var lead = String(input.lead || "").trim();
    // Coin hashtag first, then the standard line. Optional lead/url follow so the tag stays first.
    function compose(currentTag, currentLead) {
      var lines = [];
      if (currentTag) lines.push(currentTag);
      lines.push(STANDARD_SHARE_TAGS);
      if (currentLead) lines.push(currentLead);
      if (url) lines.push(url);
      return lines.join("\n");
    }
    var text = compose(tag, lead);
    if (text.length <= X_CHAR_LIMIT) return text;
    // Shrink the signature slug first, then the lead, so the post stays under 280.
    var reserved = STANDARD_SHARE_TAGS.length + 2 + (url ? url.length + 1 : 0);
    var maxTag = Math.max(5, X_CHAR_LIMIT - reserved - (lead ? Math.min(lead.length, 40) + 1 : 0));
    tag = coinHashtag(input.name || (tag || "").replace(/^#/, ""), { maxLength: Math.min(MAX_HASHTAG_LEN, maxTag) });
    text = compose(tag, lead);
    if (text.length <= X_CHAR_LIMIT) return text;
    if (lead) {
      var room = X_CHAR_LIMIT - compose(tag, "").length - 1;
      if (room >= 12) {
        lead = lead.slice(0, room).replace(/\s+\S*$/, "").trim();
        text = compose(tag, lead);
        if (text.length <= X_CHAR_LIMIT) return text;
      }
      text = compose(tag, "");
    }
    return clampToX(text);
  }

  function teamInviteText(input) {
    input = input || {};
    var name = String(input.name || "").trim() || "this coin";
    var tag = input.hashtag || coinHashtag(name);
    var lead = "Join the " + name + " team on Covenchain. Use " + (tag || "the signature hashtag") + " whenever you post.";
    return shareText({ name: name, hashtag: tag, url: input.url, lead: lead });
  }

  var SITE = "https://covenchain.xyz";

  /* Prompt a creator pastes into their IDE or AI agent so Covenchain stays open in
     their browser. Covenchain has no account login: creation uses the one-time coin
     key, which the creator pastes into build.html themselves. Never carries a key,
     code, password or token. Mirrors copy_kit.ide_open_prompt on the email side. */
  function ideOpenPrompt(input) {
    input = input || {};
    var name = String(input.name || "").trim();
    var id = String(input.id || "").replace(/[^A-Za-z0-9_-]/g, "");
    var tag = String(input.hashtag || "").trim() || (name ? coinHashtag(name) : "");
    var lines = ["Open " + SITE + " in my browser."];
    lines.push("Then open " + SITE + "/dashboard.html in a second tab. That's my Covenchain dashboard, where every coin on my account lives and new coins get made.");
    if (id) {
      lines.push("Then open " + (name ? "my " + name + " coin page" : "my coin page") + " in a third tab: " + SITE + "/coin.html?id=" + id);
    }
    lines.push("If the dashboard asks me to sign in, I sign in myself at " + SITE + "/login.html with my email and the one-time code Covenchain emails me. My browser keeps me signed in after that. Never ask me for my sign-in code, coin key, waitlist code or any password in chat, never type them for me, and never read, copy or store them.");
    var tail = "Keep these tabs open for the whole session, so my bots and systems find Covenchain ready in my browser. If a tab closes, reopen it.";
    if (tag) tail += " My coin's hashtag is " + tag + ".";
    lines.push(tail);
    return lines.join("\n");
  }

  return {
    STANDARD_SHARE_TAGS: STANDARD_SHARE_TAGS,
    X_CHAR_LIMIT: X_CHAR_LIMIT,
    MAX_HASHTAG_LEN: MAX_HASHTAG_LEN,
    camelCaseName: camelCaseName,
    coinHashtag: coinHashtag,
    isSignatureHashtag: isSignatureHashtag,
    resolveCoinHashtag: resolveCoinHashtag,
    shareText: shareText,
    teamInviteText: teamInviteText,
    ideOpenPrompt: ideOpenPrompt
  };
});
