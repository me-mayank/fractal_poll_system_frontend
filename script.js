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

// Restore UI on refresh
window.onload = () => {
  if (token) {
    document.getElementById("login-section").style.display = "none";
    document.getElementById("admin-controls").style.display = "block";
  } else {
    document.getElementById("login-section").style.display = "block";
    document.getElementById("admin-controls").style.display = "none";
  }
};

// 🔥 COMMON ADMIN FETCH HANDLER
function adminFetch(url, retry = true) {
  return fetch(url, {
    method: "POST",
    headers: { Authorization: token },
  })
    .then((res) => {
      if (res.status === 401 || res.status === 403) {
        handleInvalidSession();
        throw new Error("Invalid session");
      }

      if (!res.ok && retry) {
        setTimeout(() => adminFetch(url, false), 2000);
        throw new Error("Retrying...");
      }

      return res;
    })
    .catch((err) => console.log(err.message));
}

// ---------------------- ADMIN ACTIONS ----------------------

function startPoll() {
  adminFetch(`${BASE_URL}/poll/start`);
}

function endPoll() {
  adminFetch(`${BASE_URL}/poll/end`);
}

function resetPoll() {
  adminFetch(`${BASE_URL}/poll/reset`);
}

function logout() {
  localStorage.removeItem("adminToken");
  token = null;

  document.getElementById("login-section").style.display = "block";
  document.getElementById("admin-controls").style.display = "none";

  alert("Logged out");
}

function handleInvalidSession() {
  alert("Session expired. Please login again.");
  logout();
}

// ---------------------- STUDENT ----------------------

function vote(option) {
  if (hasVoted) return;

  hasVoted = true;

  document.querySelectorAll(".option").forEach((el) => {
    el.classList.add("disabled");
  });

  document
    .querySelector(`[onclick="vote('${option}')"]`)
    .classList.add("selected");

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

// 🔁 RESET UI
function resetUI() {
  hasVoted = false;

  document.querySelectorAll(".option").forEach((el) => {
    el.classList.remove("disabled", "selected");
  });

  for (let key of ["A", "B", "C", "D"]) {
    document.getElementById(`bar-${key}`).style.width = "0%";
    document.getElementById(`text-${key}`).innerText = `Option ${key}`;
  }
}

// ---------------------- FETCH LOOP ----------------------

function fetchResults() {
  fetch(`${BASE_URL}/poll/results`)
    .then((res) => res.json())
    .then((data) => {
      const statusEl = document.getElementById("status");

      // reset classes
      statusEl.className = "status-banner";

      if (data.status === "Voting in progress") {
        statusEl.innerText = "🟡 Voting in progress...";
        statusEl.classList.add("status-active");

        // reset bars for new poll
        for (let key of ["A", "B", "C", "D"]) {
          document.getElementById(`bar-${key}`).style.width = "0%";
        }
      } else if (data.status === "ENDED") {
        statusEl.innerText = `✅ Results (${data.totalVotes || 0} votes)`;
        statusEl.classList.add("status-ended");

        updateUI(data.result);
      } else if (data.status === "IDLE") {
        statusEl.innerText = "⏳ Waiting for poll...";
        statusEl.classList.add("status-idle");

        resetUI();
      }
    })
    .catch(() => {
      console.log("Server cold start...");
    });
}

// refresh every second
setInterval(fetchResults, 1000);
