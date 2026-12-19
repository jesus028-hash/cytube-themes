/////v4


(function () {
    "use strict";

    const OWNER = "JesusBigDink";
    const COMMAND = "!tvlicence";
    const POPUP_ID = "tv-licence-popup";
    const BUTTON_ID = "tv-licence-button";

    // Prevent duplicate installation if the script is loaded again.
    if (window.__tvLicenceInstalled) return;
    window.__tvLicenceInstalled = true;

    // Check whether this browser belongs to the channel owner.
    function isOwner() {
        return !!(
            window.CLIENT &&
            (CLIENT.name === OWNER || CLIENT.username === OWNER)
        );
    }

    // The original popup design.
    function showPopup() {
        if (document.getElementById(POPUP_ID)) return;

        const popup = document.createElement("div");
        popup.id = POPUP_ID;

        popup.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            z-index: 999999;
            background: #242424;
            color: white;
            width: 600px;
            max-width: 95vw;
            text-align: center;
            border: 2px solid #444;
            font-family: Arial, sans-serif;
            box-shadow: 0 0 30px #000;
        `;

        function showResult(message) {
            popup.innerHTML = "";

            const content = document.createElement("div");
            content.style.cssText = "padding:35px 25px 25px;";

            const heading = document.createElement("h1");
            heading.textContent = message;
            heading.style.cssText = `
                color: #f54997;
                font-size: 40px;
                margin: 0;
            `;

            content.appendChild(heading);

            const close = document.createElement("button");
            close.textContent = "Close";
            close.style.cssText = `
                display: block;
                width: 100%;
                padding: 23px;
                background: #242424;
                color: white;
                border: 0;
                border-top: 2px solid #444;
                font-size: 22px;
                font-weight: bold;
                cursor: pointer;
            `;
            close.onmouseenter = () => close.style.background = "#383838";
            close.onmouseleave = () => close.style.background = "#242424";
            close.onclick = () => popup.remove();

            popup.appendChild(content);
            popup.appendChild(close);
        }

        const content = document.createElement("div");
        content.style.cssText = "padding:35px 25px 25px;";

        const heading = document.createElement("h1");
        heading.textContent = "Got a TV Licence?";
        heading.style.cssText = `
            color: #f54997;
            font-size: 40px;
            margin: 0 0 20px;
        `;

        const description = document.createElement("p");
        description.textContent =
            "You need one to watch any programme on this channel – live, catch-up or on-demand.";
        description.style.cssText = `
            font-size: 21px;
            margin: 0 0 20px;
        `;

        const link = document.createElement("a");
        link.href = "https://discord.gg/9WaW3BqpG";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "↗ Find out more";
        link.style.cssText = `
            color: #f54997;
            font-size: 18px;
            text-decoration: none;
        `;

        content.append(heading, description, link);
        popup.appendChild(content);

        function addChoice(label, action) {
            const button = document.createElement("button");
            button.textContent = label;
            button.style.cssText = `
                display: block;
                width: 100%;
                padding: 23px;
                background: #242424;
                color: white;
                border: 0;
                border-top: 2px solid #444;
                font-size: 22px;
                font-weight: bold;
                cursor: pointer;
            `;
            button.onmouseenter = () => button.style.background = "#383838";
            button.onmouseleave = () => button.style.background = "#242424";
            button.onclick = action;
            popup.appendChild(button);
        }

        addChoice("I have a TV Licence.", () => {
            showResult("Thank you for your support and God Bless the King");
        });

        addChoice("I don't have a TV Licence.", () => {
            showResult("We have automatically taken £180 from your bank account. Thank you for your support and God Bless the King");
        });

        document.body.appendChild(popup);
    }

    // Listen for messages broadcast by CyTube.
    if (window.socket && typeof socket.on === "function") {
        socket.on("chatMsg", function (data) {
            if (!data || typeof data.username !== "string") return;
            if (data.username !== OWNER) return;
            if (typeof data.msg !== "string") return;
            if (data.msg.trim() !== COMMAND) return;

            showPopup();
        });
    } else {
        console.error("[TV Licence] CyTube socket not found.");
    }

    // Find the GIF/emote button.
    function findGifButton() {
        const elements = document.querySelectorAll(
            "button, a, input[type='button'], span[role='button'], div[role='button']"
        );

        for (const element of elements) {
            const description = (
                (element.textContent || "") + " " +
                (element.id || "") + " " +
                (element.className || "")
            ).toLowerCase();

            if (description.includes("gif")) return element;
        }

        return document.getElementById("emotelistbtn");
    }

    // Copy the GIF button's appearance.
    function copyThemeFrom(anchor, button) {
        button.className = anchor.className;

        const style = getComputedStyle(anchor);
        button.style.cssText = `
            display: inline-flex;
            align-items: center;
            justify-content: center;
            vertical-align: middle;
            margin-left: 6px;
            cursor: pointer;
            box-sizing: border-box;
            width: ${style.width};
            height: ${style.height};
            padding: ${style.padding};
            border: ${style.border};
            border-radius: ${style.borderRadius};
            background: ${style.background};
            background-color: ${style.backgroundColor};
            box-shadow: ${style.boxShadow};
            color: ${style.color};
        `;
    }

    // Add the owner-only TV button beside the GIF button.
    function placeButton() {
        const existing = document.getElementById(BUTTON_ID);

        if (!isOwner()) {
            if (existing) existing.remove();
            return;
        }

        const anchor = findGifButton();
        if (!anchor || !anchor.parentNode) return;

        if (existing && existing.previousElementSibling === anchor) return;
        if (existing) existing.remove();

        const button = document.createElement("button");
        button.id = BUTTON_ID;
        button.type = "button";
        button.textContent = "📺";
        button.title = "Show TV Licence popup";

        copyThemeFrom(anchor, button);

        button.addEventListener("click", function () {
            const chatInput = document.querySelector("#chatline");
            const sendButton = document.querySelector("#chatbtn");

            if (!chatInput || !sendButton) {
                console.error("[TV Licence] Could not find CyTube chat input or send button.");
                return;
            }

            chatInput.value = COMMAND;
            chatInput.dispatchEvent(new Event("input", { bubbles: true }));
            sendButton.click();
        });

        anchor.insertAdjacentElement("afterend", button);
    }

    placeButton();
    setInterval(placeButton, 2000);

    console.log("[TV Licence] Installed.");
})();
