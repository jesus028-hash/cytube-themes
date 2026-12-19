///v3

(function () {
    "use strict";

    const OWNER = "JesusBigDink";
    const COMMAND = "!tvlicence";
    const BUTTON_ID = "btn-tv-licence";

    const isOwner = () =>
        window.CLIENT &&
        CLIENT.name &&
        CLIENT.name.toLowerCase() === OWNER.toLowerCase();

    function findGifButton() {
        const elements = [...document.querySelectorAll(
            "button, a, input[type='button'], span[role='button'], div[role='button']"
        )];

        return elements.find(el => {
            const text = (
                (el.innerText || "") + " " +
                (el.id || "") + " " +
                (typeof el.className === "string" ? el.className : "")
            ).toLowerCase();

            return text.includes("gif");
        }) || document.getElementById("emotelistbtn");
    }

    function copyThemeFrom(anchor, btn) {
        const style = getComputedStyle(anchor);

        btn.className = anchor.className || "";
        Object.assign(btn.style, {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            verticalAlign: "middle",
            marginLeft: "6px",
            cursor: "pointer",
            boxSizing: "border-box"
        });

        [
            "width", "height", "padding", "border",
            "borderRadius", "background", "backgroundColor",
            "boxShadow", "color"
        ].forEach(p => btn.style[p] = style[p]);
    }

    function showPopup() {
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
            width: "380px",
            maxWidth: "90%",
            background: "#333",
            color: "#eee",
            padding: "20px",
            borderRadius: "3px",
            fontFamily: "Arial, sans-serif",
            boxShadow: "0 5px 25px rgba(0,0,0,0.6)"
        });

        box.innerHTML = `
            <h2 style="color:#e5a0bd;margin:0 0 15px;font-size:21px;">
                Got a TV Licence?
            </h2>

            <p style="font-size:14px;line-height:1.5;margin:0 0 12px;">
                You need one to watch any programme on this channel – live,
                catch-up or on-demand.
            </p>

            <p style="margin:0 0 18px;">
                <a href="https://discord.gg/9WaW3BqpG"
                   target="_blank"
                   style="color:#e5a0bd;text-decoration:underline;">
                    Find out more
                </a>
            </p>

            <div id="tv-licence-options">
                <div id="tv-licence-yes"
                     style="padding:12px;background:#444;color:white;
                     cursor:pointer;border-top:1px solid #555;">
                    I have a TV Licence.
                </div>

                <div id="tv-licence-no"
                     style="padding:12px;background:#444;color:white;
                     cursor:pointer;border-top:1px solid #555;
                     border-bottom:1px solid #555;">
                    I don't have a TV Licence.
                </div>
            </div>

            <div id="tv-licence-result"
                 style="display:none;text-align:center;">
                <p id="tv-licence-message"
                   style="font-size:15px;line-height:1.5;margin:12px 0 20px;">
                </p>
                <button id="tv-licence-close"
                        style="padding:7px 22px;background:#444;
                        color:white;border:1px solid #666;cursor:pointer;">
                    Close
                </button>
            </div>
        `;

        overlay.appendChild(box);
        document.body.appendChild(overlay);

        function result(message) {
            box.querySelector("#tv-licence-options").style.display = "none";
            box.querySelector("#tv-licence-result").style.display = "block";
            box.querySelector("#tv-licence-message").textContent = message;
        }

        box.querySelector("#tv-licence-yes").onclick = () => {
            result("Thank you for your support and God Bless the King");
        };

        box.querySelector("#tv-licence-no").onclick = () => {
            result("We have automatically taken £180 from your bank account. Thank you for your support and God Bless the King");
        };

        box.querySelector("#tv-licence-close").onclick = () => overlay.remove();
    }

    function placeButton() {
        const existing = document.getElementById(BUTTON_ID);

        if (!isOwner()) {
            existing?.remove();
            return;
        }

        if (existing) return;

        const anchor = findGifButton();
        if (!anchor || !anchor.parentNode) return;

        const btn = document.createElement("button");
        btn.id = BUTTON_ID;
        btn.type = "button";
        btn.textContent = "📺";
        btn.title = "TV Licence";
        btn.setAttribute("aria-label", "TV Licence");

        copyThemeFrom(anchor, btn);
        btn.style.fontSize = "16px";

        btn.addEventListener("click", () => {
            if (isOwner()) {
                window.socket.emit("chatMsg", { msg: COMMAND });
            }
        });

        anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    }

    // Only accept the command when sent by the channel owner.
    if (window.socket) {
        window.socket.on("chatMsg", data => {
            if (
                data &&
                typeof data.username === "string" &&
                data.username.toLowerCase() === OWNER.toLowerCase() &&
                typeof data.msg === "string" &&
                data.msg.trim() === COMMAND
            ) {
                showPopup();
            }
        });
    }

    placeButton();
    setInterval(placeButton, 2000);
})();
