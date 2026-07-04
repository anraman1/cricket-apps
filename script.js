const defaultState = {
  teamA: "Team A",
  teamB: "Team B",
  battingTeam: "teamA",
  matchOvers: 20,
  runs: 0,
  wickets: 0,
  legalBalls: 0,
  history: [],
  matchResult: ""
};

let state = loadState();
let db = null;

const teamAInput = document.getElementById("teamA");
const teamBInput = document.getElementById("teamB");
const battingTeamSelect = document.getElementById("battingTeam");
const matchOversInput = document.getElementById("matchOvers");
const matchResultInput = document.getElementById("matchResult");

const battingTeamName = document.getElementById("battingTeamName");
const runsText = document.getElementById("runs");
const wicketsText = document.getElementById("wickets");
const oversText = document.getElementById("overs");
const ballsText = document.getElementById("balls");
const runRateText = document.getElementById("runRate");
const targetOversText = document.getElementById("targetOvers");
const historyList = document.getElementById("historyList");
const completedMatchesList = document.getElementById("completedMatchesList");
const saveMessage = document.getElementById("saveMessage");

function initializeFirebase() {
  try {
    if (typeof isFirebaseEnabled !== "undefined" && isFirebaseEnabled) {
      firebase.initializeApp(firebaseConfig);
      db = firebase.firestore();
      console.log("Firebase connected");
    }
  } catch (error) {
    console.error("Firebase setup error:", error);
    showMessage("Firebase is not connected. Match will be saved locally only.");
  }
}

function loadState() {
  const saved = localStorage.getItem("cricketScoreState");
  return saved ? JSON.parse(saved) : { ...defaultState };
}

function saveState() {
  localStorage.setItem("cricketScoreState", JSON.stringify(state));
}

function loadCompletedMatches() {
  const saved = localStorage.getItem("completedMatches");
  return saved ? JSON.parse(saved) : [];
}

function saveCompletedMatches(matches) {
  localStorage.setItem("completedMatches", JSON.stringify(matches));
}

function getBattingTeamName() {
  return state.battingTeam === "teamA" ? state.teamA : state.teamB;
}

function formatOvers(legalBalls) {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

function calculateRunRate() {
  if (state.legalBalls === 0) return "0.00";
  const overs = state.legalBalls / 6;
  return (state.runs / overs).toFixed(2);
}

function createMatchSummary() {
  return {
    matchId: `match-${Date.now()}`,
    teamA: state.teamA,
    teamB: state.teamB,
    battingTeam: getBattingTeamName(),
    runs: state.runs,
    wickets: state.wickets,
    overs: formatOvers(state.legalBalls),
    legalBalls: state.legalBalls,
    runRate: calculateRunRate(),
    matchOvers: state.matchOvers,
    result: state.matchResult || matchResultInput.value.trim() || "Result not entered",
    status: "Completed",
    completedAt: new Date().toISOString(),
    ballByBall: state.history
  };
}

function showMessage(message) {
  saveMessage.textContent = message;
  setTimeout(() => {
    saveMessage.textContent = "";
  }, 6000);
}

function addEvent(description, runsAdded, legalBall, wicket = false) {
  state.runs += runsAdded;
  if (legalBall) state.legalBalls += 1;
  if (wicket && state.wickets < 10) state.wickets += 1;

  state.history.unshift({
    description,
    runsAdded,
    legalBall,
    wicket,
    score: `${state.runs}/${state.wickets}`,
    overs: formatOvers(state.legalBalls),
    time: new Date().toLocaleTimeString()
  });

  saveState();
  render();
}

function undoLast() {
  const last = state.history.shift();
  if (!last) return;

  state.runs -= last.runsAdded;
  if (last.legalBall) state.legalBalls -= 1;
  if (last.wicket) state.wickets -= 1;

  saveState();
  render();
}

function startMatch() {
  state.teamA = teamAInput.value.trim() || "Team A";
  state.teamB = teamBInput.value.trim() || "Team B";
  state.battingTeam = battingTeamSelect.value;
  state.matchOvers = Number(matchOversInput.value) || 20;
  state.matchResult = matchResultInput.value.trim();
  saveState();
  render();
}

async function completeMatch() {
  startMatch();

  const confirmComplete = confirm("Complete this match and save final score?");
  if (!confirmComplete) return;

  const matchSummary = createMatchSummary();

  const completedMatches = loadCompletedMatches();
  completedMatches.unshift(matchSummary);
  saveCompletedMatches(completedMatches);

  if (db) {
    try {
      await db.collection("completed_matches").doc(matchSummary.matchId).set(matchSummary);
      showMessage("Match completed and saved to Firebase Firestore.");
    } catch (error) {
      console.error("Firestore save failed:", error);
      showMessage("Match saved locally, but Firebase save failed. Check Firebase rules/config.");
    }
  } else {
    showMessage("Match completed and saved locally. Firebase is not enabled yet.");
  }

  renderCompletedMatches();
}

function resetMatch() {
  const confirmReset = confirm("Are you sure you want to reset this match?");
  if (!confirmReset) return;

  state = { ...defaultState };
  localStorage.removeItem("cricketScoreState");
  render();
}

function renderCompletedMatches() {
  const matches = loadCompletedMatches();
  completedMatchesList.innerHTML = "";

  if (matches.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No completed matches yet.";
    completedMatchesList.appendChild(li);
    return;
  }

  matches.forEach((match) => {
    const li = document.createElement("li");
    const completedDate = new Date(match.completedAt).toLocaleString();
    li.textContent = `${match.teamA} vs ${match.teamB} | ${match.battingTeam}: ${match.runs}/${match.wickets} in ${match.overs} overs | ${match.result} | ${completedDate}`;
    completedMatchesList.appendChild(li);
  });
}

function render() {
  teamAInput.value = state.teamA;
  teamBInput.value = state.teamB;
  battingTeamSelect.value = state.battingTeam;
  matchOversInput.value = state.matchOvers;
  matchResultInput.value = state.matchResult || "";

  battingTeamName.textContent = getBattingTeamName();
  runsText.textContent = state.runs;
  wicketsText.textContent = state.wickets;
  oversText.textContent = formatOvers(state.legalBalls);
  ballsText.textContent = state.legalBalls;
  runRateText.textContent = calculateRunRate();
  targetOversText.textContent = state.matchOvers;

  historyList.innerHTML = "";
  state.history.forEach((event) => {
    const li = document.createElement("li");
    li.textContent = `${event.overs} - ${event.description} | Score: ${event.score} | ${event.time}`;
    historyList.appendChild(li);
  });

  renderCompletedMatches();
}

document.getElementById("startMatchBtn").addEventListener("click", startMatch);
document.getElementById("completeMatchBtn").addEventListener("click", completeMatch);
document.getElementById("resetBtn").addEventListener("click", resetMatch);
document.getElementById("undoBtn").addEventListener("click", undoLast);

document.querySelectorAll(".run-buttons button").forEach((button) => {
  button.addEventListener("click", () => {
    const runs = Number(button.dataset.runs);
    addEvent(`${runs} run${runs === 1 ? "" : "s"}`, runs, true);
  });
});

document.getElementById("wideBtn").addEventListener("click", () => {
  addEvent("Wide", 1, false);
});

document.getElementById("noBallBtn").addEventListener("click", () => {
  addEvent("No Ball", 1, false);
});

document.getElementById("wicketBtn").addEventListener("click", () => {
  addEvent("Wicket", 0, true, true);
});

initializeFirebase();
render();
