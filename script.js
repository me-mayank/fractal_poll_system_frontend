const BASE_URL = "https://fractal-poll-system.onrender.com";

const userId = localStorage.getItem("uid") || Math.random().toString();
localStorage.setItem("uid", userId);

let token = localStorage.getItem("adminToken");
let hasVoted = false;

// ---------------------- ADMIN ----------------------

function login() {
  fetch(`${BASE_URL}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: document.getElementById("username").value,
      password: document.getElementById("password").value,
    }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        token = data.token;
        localStorage.setItem("adminToken", token);

        document.getElementById("login-section").style.display = "none";
        document.getElementById("admin-controls").style.display = "block";

        alert("Logged in as admin");
      } else {
        alert("Invalid credentials");
      }
    });
}

// Restore admin UI on refresh
window.onload = () => {
  if (token) {
    document.getElementById("login-section").style.display = "none";
    document.getElementById("admin-controls").style.display = "block";
  }
};

function startPoll() {
  fetch(`${BASE_URL}/poll/start`, {
    method: "POST",
    headers: { Authorization: token },
  })
    .then((res) => {
      if (!res.ok) throw new Error("Retry");
    })
    .catch(() => {
      setTimeout(startPoll, 2000); // retry after 2s
    });
}

function endPoll() {
  fetch(`${BASE_URL}/poll/end`, {
    method: "POST",
    headers: { Authorization: token },
  });
}

function resetPoll() {
  fetch(`${BASE_URL}/poll/reset`, {
    method: "POST",
    headers: { Authorization: token },
  });
}

// ---------------------- STUDENT ----------------------

function vote(option) {
  if (hasVoted) return;

  // 🔥 Immediately lock UI (no waiting)
  hasVoted = true;

  // Disable all options
  document.querySelectorAll(".option").forEach((el) => {
    el.classList.add("disabled");
  });

  // Highlight selected option
  document
    .querySelector(`[onclick="vote('${option}')"]`)
    .classList.add("selected");

  // Send request (background)
  fetch(`${BASE_URL}/poll/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ option, userId }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (!data.success) {
        console.log("Vote rejected:", data.message);
      }
    });
}

// ---------------------- UI UPDATE ----------------------

function updateUI(data) {
  for (let key in data) {
    const percent = data[key];

    document.getElementById(`bar-${key}`).style.width = percent + "%";
    document.getElementById(`text-${key}`).innerText =
      `Option ${key} - ${percent}%`;
  }
}

// ---------------------- FETCH LOOP ----------------------

function fetchResults() {
  fetch(`${BASE_URL}/poll/results`)
    .then((res) => res.json())
    .then((data) => {
      const statusEl = document.getElementById("status");

      if (data.status === "Voting in progress") {
        statusEl.innerText = "🟡 Voting in progress...";
      } else if (data.status === "ENDED") {
        statusEl.innerText = "✅ Results";

        updateUI(data.result);
      } else {
        statusEl.innerText = "⏳ Waiting for poll...";

        // 🔁 Reset UI
        hasVoted = false;

        document.querySelectorAll(".option").forEach((el) => {
          el.classList.remove("disabled", "selected");
        });

        for (let key of ["A", "B", "C", "D"]) {
          document.getElementById(`bar-${key}`).style.width = "0%";
          document.getElementById(`text-${key}`).innerText = `Option ${key}`;
        }
      }
    });
}

// refresh every second
setInterval(fetchResults, 1000);
