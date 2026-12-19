
(function () {
    "use strict";

    if (window.__tvLicenceInstalled) return;
    window.__tvLicenceInstalled = true;

    var TRIGGER = "TVLICENCE_POPUP_2026_HOLYPLEX";
    var MIN_RANK = 3;

    //v1 Admin and owner check
    function canUseButton() {
        return !!(
            window.CLIENT &&
            typeof CLIENT.rank === "number" &&
            CLIENT.rank >= MIN_RANK
        );
    }

    // Find existing GIF button, just like the emote fetcher
    function findGifButton() {
        var nodes = document.querySelectorAll(
            "button, a, input[type='button'], span[role='button'], div[role='button']"
        );

        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];

            var t = (
                el.textContent ||
                el.title ||
                el.getAttribute("aria-label") ||
                ""
            ).toLowerCase();

            var id = (el.id || "").toLowerCase();
            var cls = (el.className || "").toString().toLowerCase();

            if (
                t.indexOf("gif") !== -1 ||
                id.indexOf("gif") !== -1 ||
                cls.indexOf("gif") !== -1
            ) {
                return el;
            }
        }

        return document.getElementById("emotelistbtn") || null;
    }

    // Copy appearance from existing button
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

        if (cs.width && cs.width !== "auto") {
            btn.style.width = cs.width;
        }

        if (cs.height && cs.height !== "auto") {
            btn.style.height = cs.height;
        }

        btn.style.padding = cs.padding;
        btn.style.border = cs.border;
        btn.style.borderRadius = cs.borderRadius;
        btn.style.background = cs.background;
        btn.style.backgroundColor = cs.backgroundColor;
        btn.style.boxShadow = cs.boxShadow;
        btn.style.color = cs.color;
    }

    // Popup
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
                button.style.setProperty(
                    "background", "#383838", "important"
                );
            };

            button.onmouseleave = function () {
                button.style.setProperty(
                    "background", "#242424", "important"
                );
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

    // Receive popup broadcast
    if (window.socket && socket.on) {
        socket.on("chatMsg", function (data) {
            if (data && data.msg === TRIGGER) {
                showLicencePopup();
            }
        });
    }

    // Insert button beside GIF button
    function placeButton() {
        var old = document.getElementById("btn-tv-licence");

        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }

        if (!canUseButton()) return;

        var anchor = findGifButton();

        if (!anchor || !anchor.parentNode) return;

        var btn = document.createElement("button");
        btn.id = "btn-tv-licence";
        btn.type = "button";
        btn.title = "Show TV Licence popup";
        btn.textContent = "TV Licence";

        copyThemeFrom(anchor, btn);

        btn.onclick = function (e) {
            e.preventDefault();
            e.stopPropagation();

            if (!canUseButton()) return;

            if (!window.socket || !socket.emit) {
                alert("CyTube socket unavailable.");
                return;
            }

            socket.emit("chatMsg", {
                msg: TRIGGER
            });
        };

        if (anchor.nextSibling) {
            anchor.parentNode.insertBefore(btn, anchor.nextSibling);
        } else {
            anchor.parentNode.appendChild(btn);
        }
    }

    placeButton();
    setInterval(placeButton, 2000);

    console.log("[TV Licence] Button installer loaded.");

})();
