const importInput = document.getElementById("importInput");
const chatList = document.getElementById("chatList");
const chatWindow = document.getElementById("chatWindow");

const wallpaperInput = document.getElementById("wallpaperInput");
const changeWallpaper = document.getElementById("changeWallpaper");

const profileUploader = document.getElementById("profileUploader");
const profilePic = document.getElementById("profilePic");

const sidebarToggle = document.getElementById("sidebarToggle");
const sidebar = document.querySelector(".sidebar");


let myName = "";
let allLines = [];
let mediaFiles = {}; // Map filename to blob URL
let names = new Set(); // Global for access in confirmName
let currentFileName = ""; // Global for receiver name fallback



// ---------- IMPORT CHAT FOLDER ----------
importInput.addEventListener("change", () => {
    chatList.innerHTML = "";
    mediaFiles = {};

    const files = Array.from(importInput.files);
    let txtFile = null;

    // Find the .txt file and collect media
    files.forEach(file => {
        if (file.name.endsWith('.txt')) {
            txtFile = file;
        } else if (file.type.startsWith('image/')) {
            // Create blob URL for images
            mediaFiles[file.name] = URL.createObjectURL(file);
        }
    });

    console.log("Loaded media files:", mediaFiles); // Debug: Check if images are loaded

    if (!txtFile) {
        alert("No .txt file found in the selected folder. Please select a valid WhatsApp export folder.");
        return;
    }

    // Add to chat list
    const div = document.createElement("div");
    div.className = "chat-item";
    div.innerHTML = `
        <img src="default_profile.png">
        <div>
            <h4>${txtFile.name.replace('.txt', '')}</h4>
        </div>
    `;
    div.onclick = () => loadChat(txtFile);
    chatList.appendChild(div);
});

// ---------- LOAD CHAT CONTENT ----------
function loadChat(file) {
    currentFileName = file.name.replace('.txt', ''); // Store for fallback
    const reader = new FileReader();
    reader.onload = () => {
        chatWindow.innerHTML = "";
        names = new Set(); // Reset global names
        allLines = reader.result.split("\n");

        // Collect names
        allLines.forEach(line => {
            if (line.includes(" - ") && line.includes(":")) {
                let part = line.split(" - ")[1];
                let sender = part.split(": ")[0];
                names.add(sender.trim());
            }
        });

        // Fill dropdown
        let select = document.getElementById("nameSelect");
        select.innerHTML = "";
        names.forEach(n => {
            let opt = document.createElement("option");
            opt.value = n;
            opt.textContent = n;
            select.appendChild(opt);
        });

        // Show modal
        document.getElementById("nameModal").style.display = "flex";
    };
    reader.readAsText(file);
}

// ---------- CHANGE WALLPAPER ----------
changeWallpaper.onclick = () => wallpaperInput.click();
wallpaperInput.onchange = () => {
    const img = URL.createObjectURL(wallpaperInput.files[0]);
    document.querySelector(".chat-area").style.backgroundImage = `url(${img})`;
};

// ---------- CHANGE PROFILE PIC ----------
profilePic.onclick = () => profileUploader.click();
profileUploader.onchange = () => {
    const img = URL.createObjectURL(profileUploader.files[0]);
    profilePic.src = img;
};

function confirmName() {
    myName = document.getElementById("nameSelect").value;
    document.getElementById("nameModal").style.display = "none";

    // Determine receiver name
    const otherNames = Array.from(names).filter(name => name !== myName);
    let receiverName = "";
    if (otherNames.length === 1) {
        // Individual chat: Use the other sender's name
        receiverName = otherNames[0];
    } else {
        // Group chat or multiple: Use cleaned file name or "Group Chat"
        receiverName = cleanFileName(currentFileName) || "Group Chat";
    }

    // Update header
    document.getElementById("chatName").textContent = receiverName;

    parseChat();
}

// Helper function to clean file name (e.g., "WhatsApp Chat with सचिन बाबर" -> "सचिन बाबर")
function cleanFileName(fileName) {
    // Remove common prefixes like "WhatsApp Chat with"
    const cleaned = fileName.replace(/^WhatsApp Chat with\s*/i, '').trim();
    return cleaned || fileName; // Fallback to original if cleaning fails
}

// ---------- SEARCH FUNCTIONALITY ----------
const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase().trim();
    const messages = chatWindow.querySelectorAll(".message");

    messages.forEach(msg => {
        const text = msg.querySelector(".msg-text")?.textContent.toLowerCase() || "";
        const time = msg.querySelector(".time")?.textContent || "";
        const sender = msg.querySelector("small")?.textContent.toLowerCase() || "";
        const hasImage = msg.querySelector("img") ? true : false;

        // Check for text match, date match, or image-related (if query includes "image" or filename)
        const matchesText = text.includes(query) || sender.includes(query);
        const matchesDate = time.includes(query) || new Date(time).toDateString().toLowerCase().includes(query);
        const matchesImage = hasImage && (query.includes("image") || query.includes("photo") || msg.querySelector("img").alt.toLowerCase().includes(query));

        if (matchesText || matchesDate || matchesImage) {
            msg.style.display = "flex";
            msg.classList.add("highlighted");
        } else {
            msg.style.display = "none";
            msg.classList.remove("highlighted");
        }
    });

    // Scroll to first match
    const firstMatch = chatWindow.querySelector(".message[style*='flex']");
    if (firstMatch) {
        firstMatch.scrollIntoView({ behavior: "smooth" });
    }
});

// Add Clear Search Button
const clearSearchBtn = document.createElement("button");
clearSearchBtn.textContent = "Clear";
clearSearchBtn.style.marginLeft = "10px";
clearSearchBtn.onclick = () => {
    searchInput.value = "";
    const messages = chatWindow.querySelectorAll(".message");
    messages.forEach(msg => {
        msg.style.display = "flex";
        msg.classList.remove("highlighted");
    });
};
document.querySelector(".chat-footer").appendChild(clearSearchBtn);

// ---------- PIN MESSAGES FUNCTIONALITY ----------
let pinnedMessages = JSON.parse(localStorage.getItem("pinnedMessages")) || [];
const pinnedList = document.getElementById("pinnedList");
const pinnedContainer = document.getElementById("pinnedMessages");
const closePinned = document.getElementById("closePinned");

// Function to render pinned messages
function renderPinned() {
    pinnedList.innerHTML = "";
    pinnedMessages.forEach((pin, index) => {
        const div = document.createElement("div");
        div.className = "message pinned";
        div.innerHTML = pin.html;
        const unpinBtn = document.createElement("button");
        unpinBtn.textContent = "Unpin";
        unpinBtn.onclick = () => unpinMessage(index);
        div.appendChild(unpinBtn);
        pinnedList.appendChild(div);
    });
}

// Pin a message
function pinMessage(msgElement, uniqueId) {
    const msgHtml = msgElement.innerHTML;
    pinnedMessages.push({ html: msgHtml, id: uniqueId });
    localStorage.setItem("pinnedMessages", JSON.stringify(pinnedMessages));
    msgElement.classList.add("pinned");
    renderPinned();
}

// Unpin a message
function unpinMessage(index) {
    const uniqueId = pinnedMessages[index].id;
    pinnedMessages.splice(index, 1);
    localStorage.setItem("pinnedMessages", JSON.stringify(pinnedMessages));
    // Update the specific message in chat
    const msg = chatWindow.querySelector(`.message[data-id="${uniqueId}"]`);
    if (msg) msg.classList.remove("pinned");
    renderPinned();
}

// Parse Chat function (with date grouping and bubbles)
function parseChat() {
    chatWindow.innerHTML = "";
    let currentDate = null;

    allLines.forEach((line, index) => {
        if (line.includes(" - ") && line.includes(":")) {
            let fullDateTime = line.split(" - ")[0]; // e.g., "10/1/23, 12:34 PM"
            let datePart = fullDateTime.split(",")[0].trim(); // e.g., "10/1/23"
            let time = fullDateTime.split(",")[1].trim(); // e.g., "12:34 PM"
            let part = line.split(" - ")[1];

            // System message check
            if (!part.includes(": ")) {
                let sys = document.createElement("div");
                sys.className = "system-msg";
                sys.textContent = part;
                chatWindow.appendChild(sys);
                return;
            }

            let sender = part.split(": ")[0];
            let msg = part.split(": ").slice(1).join(": ");
            let uniqueId = `${index}-${time}`;

            // Insert date bubble if date changes
            if (datePart !== currentDate) {
                currentDate = datePart;
                let dateBubble = document.createElement("div");
                dateBubble.className = "date-bubble";
                dateBubble.textContent = formatDate(datePart); // Format for readability, e.g., "October 1, 2023"
                chatWindow.appendChild(dateBubble);
            }

            console.log("Processing message:", msg); // Debug: Check message content

            let div = document.createElement("div");
            div.classList.add("message");
            div.setAttribute("data-id", uniqueId);

            if (sender.trim() === myName) {
                div.classList.add("sent");
            } else {
                div.classList.add("received");
            }

            // Check if already pinned
            const isPinned = pinnedMessages.some(pin => pin.id === uniqueId);
            if (isPinned) div.classList.add("pinned");

            // Improved image detection
            let msgHtml = `<small>${sender}</small>`;
            let imageSrc = null;

            // Check for common patterns
            if (msg.includes("<Media omitted>") || msg.includes("file attached")) {
                const filenameMatch = msg.match(/([A-Za-z0-9\-_]+\.(jpg|png|jpeg|gif))/i);
                if (filenameMatch && mediaFiles[filenameMatch[1]]) {
                    imageSrc = mediaFiles[filenameMatch[1]];
                }
            } else {
                const directMatch = msg.match(/([A-Za-z0-9\-_]+\.(jpg|png|jpeg|gif))/i);
                if (directMatch && mediaFiles[directMatch[1]]) {
                    imageSrc = mediaFiles[directMatch[1]];
                }
            }

            if (imageSrc) {
                msgHtml += `<img src="${imageSrc}" alt="Image"><span class="time">${time}</span>`;
            } else {
                msgHtml += `<span class="msg-text">${msg}</span><span class="time">${time}</span>`;
            }

            // Add pin button to HTML
            const pinIcon = isPinned ? "📌" : "📍";
            msgHtml += `<button class="pin-btn" onclick="togglePin('${uniqueId}')">${pinIcon}</button>`;

            div.innerHTML = msgHtml;
            chatWindow.appendChild(div);
        }
    });
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

// Helper function to format date (e.g., "10/1/23" to "October 1, 2023")
function formatDate(dateStr) {
    const [month, day, year] = dateStr.split("/");
    const fullYear = "20" + year; // Assuming YY is 23 for 2023
    const date = new Date(`${month}/${day}/${fullYear}`);
    return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

// Toggle pin function (called from HTML onclick)
function togglePin(uniqueId) {
    const msg = chatWindow.querySelector(`.message[data-id="${uniqueId}"]`);
    const isPinned = pinnedMessages.some(pin => pin.id === uniqueId);
    if (isPinned) {
        const pinIndex = pinnedMessages.findIndex(pin => pin.id === uniqueId);
        unpinMessage(pinIndex);
    } else {
        pinMessage(msg, uniqueId);
    }
}

// Show pinned messages (add a button in header or sidebar to toggle)
const showPinnedBtn = document.createElement("button");
showPinnedBtn.textContent = "📌 Pinned";
showPinnedBtn.onclick = () => {
    pinnedContainer.style.display = pinnedContainer.style.display === "none" ? "block" : "none";
    renderPinned();
};
document.querySelector(".chat-header").appendChild(showPinnedBtn);

closePinned.onclick = () => pinnedContainer.style.display = "none";

// Load pinned on page load
renderPinned();

// ---------- SIDEBAR TOGGLE FUNCTION ----------
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.style.display = sidebar.style.display === 'block' ? 'none' : 'block';
}

// Modify loadChat to hide sidebar on mobile after selection
function loadChat(file) {
    currentFileName = file.name.replace('.txt', ''); // Store for fallback
    const reader = new FileReader();
    reader.onload = () => {
        chatWindow.innerHTML = "";
        names = new Set(); // Reset global names
        allLines = reader.result.split("\n");

        // Collect names
        allLines.forEach(line => {
            if (line.includes(" - ") && line.includes(":")) {
                let part = line.split(" - ")[1];
                let sender = part.split(": ")[0];
                names.add(sender.trim());
            }
        });

        // Fill dropdown
        let select = document.getElementById("nameSelect");
        select.innerHTML = "";
        names.forEach(n => {
            let opt = document.createElement("option");
            opt.value = n;
            opt.textContent = n;
            select.appendChild(opt);
        });

        // Show modal
        document.getElementById("nameModal").style.display = "flex";

        // Hide sidebar on mobile after chat selection
        if (window.innerWidth <= 767) {
            document.querySelector('.sidebar').style.display = 'none';
        }
    };
    reader.readAsText(file);
}

sidebarToggle.addEventListener("click", () => {

    if (sidebar.style.display === "none") {
        sidebar.style.display = "block";
    } else {
        sidebar.style.display = "none";
    }

});
