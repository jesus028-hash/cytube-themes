(function () {
  if (window.__remoteEmoteMergeV8) return;
  window.__remoteEmoteMergeV8 = true;

  var EMOTE_LIST_URL =
    "https://raw.githubusercontent.com/jesus028-hash/Emotelist/refs/heads/main/master.txt";

  var MIN_RANK = 3;

  function canImport() {
    try {
      return window.CLIENT && typeof CLIENT.rank === "number" && CLIENT.rank >= MIN_RANK;
    } catch (_) {
      return false;
    }
  }

  function escapeRe(s) {
    return String(s).replace(/[\\^$*+?.()|[\]{}]/g, "\\$&");
  }

  function packEmote(e) {
    if (!e) return null;
    var name = String(e.name || "").trim();
    var image = String(e.image || "").trim();
    if (!name || !image) return null;

    var source =
      typeof e.source === "string" && e.source.trim()
        ? e.source.trim()
        : escapeRe(name);

    try {
      new RegExp(source, "gi");
    } catch (_) {
      source = escapeRe(name);
    }

    return { name: name, image: image, source: source };
  }

  function packList(list) {
    var out = [];
    var seen = Object.create(null);
    (list || []).forEach(function (e) {
      var p = packEmote(e);
      if (!p) return;
      var key = p.name.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(p);
    });
    return out;
  }

  // Backup / export format: only {name, image}
  function toExportFormat(list) {
    var out = [];
    (list || []).forEach(function (e) {
      var name = String((e && e.name) || "").trim();
      var image = String((e && e.image) || "").trim();
      if (!name || !image) return;
      out.push({ name: name, image: image });
    });
    return out;
  }

  // Remote first, channel-only last
  function mergeLists(existing, incoming) {
    var byName = Object.create(null);
    var out = [];

    function add(e) {
      var p = packEmote(e);
      if (!p) return;
      var key = p.name.toLowerCase();
      if (byName[key]) return;
      byName[key] = true;
      out.push(p);
    }

    (incoming || []).forEach(add);
    (existing || []).forEach(add);
    return out;
  }

  function currentEmotes() {
    if (window.__emoteSortOriginal && Array.isArray(window.__emoteSortOriginal)) {
      return window.__emoteSortOriginal.slice();
    }
    if (window.CHANNEL && Array.isArray(CHANNEL.emotes)) {
      return CHANNEL.emotes.slice();
    }
    return [];
  }

  function applyLocal(list) {
    if (typeof loadEmotes === "function") loadEmotes(list);
    else if (window.CHANNEL) CHANNEL.emotes = list.slice();
    try {
      if (window.EMOTELIST && EMOTELIST.handleChange) EMOTELIST.handleChange();
    } catch (_) {}
  }

  function importOfficial(list) {
    var box = document.getElementById("cs-emotes-exporttext");
    var btn = document.getElementById("cs-emotes-import");
    if (box && btn) {
      box.value = JSON.stringify(list);
      var realConfirm = window.confirm;
      window.confirm = function () {
        return true;
      };
      try {
        btn.click();
      } finally {
        window.confirm = realConfirm;
      }
      return true;
    }
    if (window.socket && socket.emit) {
      socket.emit("importEmotes", list);
      return true;
    }
    return false;
  }

  function timestamp() {
    var d = new Date();
    function z(n) {
      return (n < 10 ? "0" : "") + n;
    }
    return (
      d.getFullYear() +
      "-" +
      z(d.getMonth() + 1) +
      "-" +
      z(d.getDate()) +
      "_" +
      z(d.getHours()) +
      "-" +
      z(d.getMinutes()) +
      "-" +
      z(d.getSeconds())
    );
  }

  function downloadBackup(list, label) {
    var exportList = toExportFormat(list);
    var text = JSON.stringify(exportList);
    var blob = new Blob([text], { type: "application/json;charset=utf-8" });
    var a = document.createElement("a");
    var name =
      "emote-backup-" +
      (label || "channel") +
      "-" +
      timestamp() +
      ".json";
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1000);
    return name;
  }

  function saveLocalBackup(list) {
    try {
      var exportList = toExportFormat(list);
      var payload = {
        savedAt: new Date().toISOString(),
        channel: (window.CHANNEL && CHANNEL.name) || "",
        count: exportList.length,
        emotes: exportList
      };
      localStorage.setItem("cytubeEmoteBackupLatest", JSON.stringify(payload));
      localStorage.setItem(
        "cytubeEmoteBackup_" + timestamp(),
        JSON.stringify(payload)
      );
      return true;
    } catch (e) {
      console.warn("[emote-merge] localStorage backup failed", e);
      return false;
    }
  }

  window.__restoreEmoteBackup = function () {
    if (!canImport()) {
      alert("Only mods can restore.");
      return;
    }
    try {
      var raw = localStorage.getItem("cytubeEmoteBackupLatest");
      if (!raw) {
        alert("No local backup found.");
        return;
      }
      var data = JSON.parse(raw);
      var list = packList(data.emotes || []);
      if (!list.length) {
        alert("Backup was empty.");
        return;
      }
      if (
        !confirm(
          "Restore backup from " +
            (data.savedAt || "?") +
            "\n" +
            list.length +
            " emotes?\nThis replaces the current channel list."
        )
      ) {
        return;
      }
      applyLocal(list);
      importOfficial(list);
      alert("Restored " + list.length + " emotes from local backup.");
    } catch (e) {
      alert("Restore failed: " + (e.message || e));
    }
  };

  function runMerge() {
    if (!canImport()) {
      alert("Only mods can import emotes.");
      return;
    }

    var beforeRaw = currentEmotes();
    var beforePacked = packList(beforeRaw);

    if (!beforePacked.length) {
      if (
        !confirm(
          "Channel emote list looks empty (0).\n" +
            "Merging may replace with remote only.\nContinue anyway?"
        )
      ) {
        return;
      }
    }

    // 1) Backup first (plain {name, image} format)
    var fileName = downloadBackup(beforePacked, "before-merge");
    var localOk = saveLocalBackup(beforePacked);

    // 2) Fetch + merge (remote first)
    fetch(EMOTE_LIST_URL + "?t=" + Date.now(), { cache: "no-store", mode: "cors" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(function (text) {
        var remote = packList(JSON.parse(text));
        var combined = mergeLists(beforePacked, remote);

        applyLocal(combined);
        importOfficial(combined);

        alert(
          "Backup saved" +
            (localOk ? " (file + browser)" : " (file only)") +
            "\nFile: " +
            fileName +
            "\nFormat: [{name, image}, ...]\n\n" +
            "Merged (remote first)\n" +
            "Was on channel: " +
            beforePacked.length +
            "\nRemote: " +
            remote.length +
            "\nChannel-only at end: " +
            Math.max(0, combined.length - remote.length) +
            "\nTotal: " +
            combined.length +
            "\n\nRestore last browser backup:\n__restoreEmoteBackup()"
        );
      })
      .catch(function (err) {
        alert(
          "Merge failed: " +
            (err.message || err) +
            "\n\nBackup should still be on disk / localStorage."
        );
      });
  }

  window.__mergeRemoteEmotes = runMerge;
  window.__importRemoteEmotes = runMerge;

  var ICON_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M12 3v10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M8 9l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M5 17.5c0 1.4 1.6 2.5 4 2.5h6c2.4 0 4-1.1 4-2.5S17.4 15 15 15h-.5A5 5 0 0 0 5.5 13.2 3.2 3.2 0 0 0 5 17.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
    "</svg>";

  function findGifButton() {
    var nodes = document.querySelectorAll(
      "button, a, input[type='button'], span[role='button'], div[role='button']"
    );
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var t = (el.textContent || el.title || el.getAttribute("aria-label") || "").toLowerCase();
      var id = (el.id || "").toLowerCase();
      var cls = (el.className || "").toString().toLowerCase();
      if (t.indexOf("gif") !== -1 || id.indexOf("gif") !== -1 || cls.indexOf("gif") !== -1) {
        return el;
      }
    }
    return document.getElementById("emotelistbtn") || null;
  }

  function copyThemeFrom(anchor, btn) {
    if (anchor.className) btn.className = anchor.className;
    var cs = window.getComputedStyle(anchor);
    btn.style.display = "inline-flex";
    btn.style.alignItems = "center";
    btn.style.justifyContent = "center";
    btn.style.verticalAlign = "middle";
    btn.style.marginLeft = "6px";
    btn.style.cursor = "pointer";
    btn.style.boxSizing = "border-box";
    if (cs.width && cs.width !== "auto") btn.style.width = cs.width;
    if (cs.height && cs.height !== "auto") btn.style.height = cs.height;
    btn.style.padding = cs.padding;
    btn.style.border = cs.border;
    btn.style.borderRadius = cs.borderRadius;
    btn.style.background = cs.background;
    btn.style.backgroundColor = cs.backgroundColor;
    btn.style.boxShadow = cs.boxShadow;
    btn.style.color = cs.color;
  }

  function placeButton() {
    var old = document.getElementById("btn-remote-emote-merge");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!canImport()) return;

    var anchor = findGifButton();
    if (!anchor || !anchor.parentNode) return;

    var btn = document.createElement("button");
    btn.id = "btn-remote-emote-merge";
    btn.type = "button";
    btn.title = "Backup channel emotes, then merge remote list (remote first)";
    btn.innerHTML = ICON_SVG;
    copyThemeFrom(anchor, btn);
    btn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      runMerge();
    };

    if (anchor.nextSibling) anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    else anchor.parentNode.appendChild(btn);
  }

  placeButton();
  setInterval(placeButton, 2000);
  //////////////v6

  
//////////////// TV LICENCE POPUP + ADMIN BUTTON ////////////////

(function () {
    "use strict";

    // Prevent duplicate installation
    if (window.__tvLicenceInstalled) return;
    window.__tvLicenceInstalled = true;

    var TRIGGER = "TVLICENCE_POPUP_2026_HOLYPLEX";

    // Only admins and owners get the button
    function isAdmin() {
        return window.CLIENT &&
            window.Rank &&
            CLIENT.rank >= Rank.Admin;
    }

    // Create the popup
    function showLicencePopup() {
        if (document.getElementById("tv-licence-popup")) return;

        var popup = document.createElement("div");
        popup.id = "tv-licence-popup";

        popup.style.cssText =
            "position:fixed;top:50%;left:50%;" +
            "transform:translate(-50%,-50%);" +
            "z-index:999999;background:#242424;" +
            "color:white;width:600px;max-width:95vw;" +
            "text-align:center;border:2px solid #444;" +
            "font-family:Arial,sans-serif;" +
            "box-shadow:0 0 20px black;";

        function styleButton(button) {
            button.style.cssText =
                "display:block;width:100%;padding:23px 10px;" +
                "background:#242424 !important;color:white !important;" +
                "border:0;border-top:2px solid #444;" +
                "border-radius:0;font-size:22px;font-weight:bold;" +
                "cursor:pointer;margin:0;";

            button.onmouseenter = function () {
                button.style.setProperty("background","#383838","important");
            };
            button.onmouseleave = function () {
                button.style.setProperty("background","#242424","important");
            };
        }

        function showMessage(message) {
            popup.innerHTML = "";

            var content = document.createElement("div");
            content.style.cssText =
                "padding:45px 30px;background:#242424;";

            var heading = document.createElement("h1");
            heading.textContent = message;
            heading.style.cssText =
                "color:#f54997;font-size:28px;line-height:1.5;margin:0 0 30px;";

            var close = document.createElement("button");
            close.textContent = "Close";
            styleButton(close);
            close.onclick = function () {
                popup.remove();
            };

            content.appendChild(heading);
            popup.appendChild(content);
            popup.appendChild(close);
        }

        popup.innerHTML =
            '<div style="padding:35px 25px 25px;">' +
            '<h1 style="color:#f54997;font-size:40px;margin:0 0 18px;">Got a TV Licence?</h1>' +
            '<p style="font-size:21px;line-height:1.4;">You need one to watch any programme on this channel – live, catch-up or on-demand.</p>' +
            '<a href="https://discord.gg/9WaW3BqpG" target="_blank" rel="noopener noreferrer" style="color:#f54997;font-size:18px;font-weight:bold;text-decoration:none;">↗ Find out more</a>' +
            '</div>' +
            '<button type="button" id="lic-yes">I have a TV Licence.</button>' +
            '<button type="button" id="lic-no">I don\'t have a TV Licence.</button>';

        document.body.appendChild(popup);

        popup.querySelectorAll("button").forEach(styleButton);

        popup.querySelector("#lic-yes").onclick = function () {
            showMessage(
                "Thank you for your support and God Bless the King"
            );
        };

        popup.querySelector("#lic-no").onclick = function () {
            showMessage(
                "We have automatically taken £180 from your bank account. Thank you for your support and God Bless the King"
            );
        };
    }

    // Listen for the broadcast trigger
    if (window.socket) {
        socket.on("chatMsg", function (data) {
            if (data && data.msg === TRIGGER) {
                showLicencePopup();
            }
        });
    } else {
        console.error("[TV Licence] CyTube socket not found.");
    }

    // Add admin button underneath chat
    function addAdminButton() {
        if (!isAdmin()) return;

        var controls = document.getElementById("chat-controls");
        if (!controls) return;

        if (document.getElementById("tv-licence-trigger")) return;

        var button = document.createElement("button");
        button.id = "tv-licence-trigger";
        button.type = "button";
        button.textContent = "TV Licence Check";

        button.style.cssText =
            "margin:4px;padding:6px 12px;" +
            "background:#292929;color:#f5d477;" +
            "border:1px solid #806c36;border-radius:4px;" +
            "font-weight:bold;cursor:pointer;";

        button.onclick = function () {
            if (!isAdmin()) return;

            if (!window.socket) {
                alert("CyTube socket is unavailable.");
                return;
            }

            socket.emit("chatMsg", { msg: TRIGGER });
        };

        controls.appendChild(button);
    }

    addAdminButton();

    // Retry while CyTube finishes building its chat controls
    var attempts = 0;
    var retry = setInterval(function () {
        addAdminButton();
        attempts++;

        if (document.getElementById("tv-licence-trigger") || attempts >= 40) {
            clearInterval(retry);
        }
    }, 500);

    console.log("[TV Licence] Popup and admin trigger installed.");

})();
