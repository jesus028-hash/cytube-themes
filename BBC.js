(function () {
    "use strict";

    const MIN_RANK = 3;
    const BUTTON_ID = "btn-tv-licence";
    const TRIGGER = "!tvlicence";

    const canUseButton = () =>
        window.CLIENT &&
        typeof CLIENT.rank === "number" &&
        CLIENT.rank >= MIN_RANK;

    function findGifButton() {
        const elements = [...document.querySelectorAll(
            "button, a, input[type='button'], span[role='button'], div[role='button']"
        )];

        return elements.find(el => {
            const text = (
                (el.innerText || "") + " " +
                (el.id || "") + " " +
                (el.className || "")
            ).toLowerCase();

            return text.includes("gif");
        }) || document.getElementById("emotelistbtn");
    }

    function copyThemeFrom(anchor, btn) {
        if (!anchor) return;

        const style = getComputedStyle(anchor);

        btn.className = anchor.className || "";
        btn.style.display = "inline-flex";
        btn.style.alignItems = "center";
        btn.style.justifyContent = "center";
        btn.style.verticalAlign = "middle";
        btn.style.marginLeft = "6px";
        btn.style.cursor = "pointer";
        btn.style.boxSizing = "border-box";

        [
            "width", "height", "padding", "border",
            "borderRadius", "background", "backgroundColor",
            "boxShadow", "color"
        ].forEach(property => {
            btn.style[property] = style[property];
        });
    }

    function showLicencePopup() {
        if (document.getElementById("tv-licence-overlay")) return;

        const overlay = document.createElement("div");
        overlay.id = "tv-licence-overlay";

        Object.assign(overlay.style, {
            position: "fixed",
            inset: "0",
            background: "rgba(0,0,0,0.65)",
            zIndex: "999999",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
        });

        const box = document.createElement("div");
        Object.assign(box.style, {
            width: "360px",
            maxWidth: "90%",
            background: "#333",
            color: "#eee",
            padding: "22px",
            borderRadius: "4px",
            fontFamily: "Arial, sans-serif",
            boxShadow: "0 5px 25px rgba(0,0,0,0.6)"
        });

        box.innerHTML = `
            <h2 style="color:#e5a0bd;margin:0 0 15px;font-size:21px;">
                Got a TV Licence?
            </h2>
            <p style="font-size:14px;line-height:1.5;margin-bottom:12px;">
                You need one to watch any programme on this channel – live,
                catch-up or on-demand.
            </p>
            <p style="margin-bottom:18px;">
                <a href="https://discord.gg/9WaW3BqpG"
                   target="_blank"
                   style="color:#e5a0bd;text-decoration:underline;">
                    Find out more
                </a>
            </p>
            <div id="tv-licence-options">
                <button id="tv-licence-yes"
                    style="display:block;width:100%;padding:12px;margin-bottom:8px;
                    background:#444;color:white;border:1px solid #555;
                    cursor:pointer;text-align:left;">
                    I have a TV Licence.
                </button>
                <button id="tv-licence-no"
                    style="display:block;width:100%;padding:12px;
                    background:#444;color:white;border:1px solid #555;
                    cursor:pointer;text-align:left;">
                    I don't have a TV Licence.
                </button>
            </div>
            <div id="tv-licence-result" style="display:none;text-align:center;">
                <p id="tv-licence-message"
                   style="font-size:15px;line-height:1.5;margin:12px 0 20px;"></p>
                <button id="tv-licence-close"
                    style="padding:8px 22px;background:#444;color:white;
                    border:1px solid #666;cursor:pointer;">
                    Close
                </button>
            </div>
        `;

        overlay.appendChild(box);
        document.body.appendChild(overlay);

        function showResult(message) {
            box.querySelector("#tv-licence-options").style.display = "none";
            box.querySelector("#tv-licence-result").style.display = "block";
            box.querySelector("#tv-licence-message").textContent = message;
        }

        box.querySelector("#tv-licence-yes").onclick = () => {
            showResult("Thank you for your support and God Bless the King");
        };

        box.querySelector("#tv-licence-no").onclick = () => {
            showResult("We have automatically taken £180 from your bank account. Thank you for your support and God Bless the King");
        };

        box.querySelector("#tv-licence-close").onclick = () => overlay.remove();
    }

    function placeButton() {
        if (!canUseButton()) {
            document.getElementById(BUTTON_ID)?.remove();
            return;
        }

        if (document.getElementById(BUTTON_ID)) return;

        const anchor = findGifButton();
        if (!anchor || !anchor.parentNode) return;

        const btn = document.createElement("button");
        btn.id = BUTTON_ID;
        btn.type = "button";
        btn.innerHTML = "📺";
        btn.title = "TV Licence";
        btn.setAttribute("aria-label", "TV Licence");

        copyThemeFrom(anchor, btn);

        btn.style.fontSize = "16px";
        btn.addEventListener("click", () => {
            showLicencePopup();

            // Broadcast trigger to other channel users.
            if (typeof socket !== "undefined" && socket.emit) {
                socket.emit("chatMsg", { msg: TRIGGER });
            }
        });

        anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    }

    // Receive the popup trigger from another channel user.
    if (typeof socket !== "undefined" && socket.on) {
        socket.on("chatMsg", data => {
            const message = typeof data === "string" ? data : data?.msg;
            if (message === TRIGGER) showLicencePopup();
        });
    }

    placeButton();
    setInterval(placeButton, 2000);
})();
