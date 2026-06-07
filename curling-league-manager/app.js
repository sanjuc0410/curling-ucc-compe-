// Curling Tournament Manager Logic

// Color classes corresponding to row background styling in excel sheet
const COLOR_CLASSES = ['cell-pink', 'cell-yellow', 'cell-purple', 'cell-blue', 'cell-green'];

let state = {
    active: false,
    tournamentName: "",
    tournamentType: "league",
    rounds: 1,
    playoffType: "none",
    teams: [],
    matches: []
};

// Initial setup defaults
const DEFAULT_TEAMS = [
    { name: "짱돌", members: ["김민우", "이진성", "박태준", "최영호"] },
    { name: "의컬스", members: ["정하늘", "강동우", "조예찬", "한지민"] },
    { name: "오비스웜", members: ["임태희", "윤성원", "신우현", "배정민"] },
    { name: "레드스톤즈", members: ["서민재", "장우진", "안재현", "송하윤"] },
    { name: "의컬스중", members: ["오세훈", "백민우", "남건우", "유진호"] }
];

document.addEventListener("DOMContentLoaded", () => {
    initApp();
    setupEventListeners();
});

// App initialization
function initApp() {
    loadStateFromStorage();
    renderSetupTeams();
    
    if (state.active) {
        showScreen("dashboard-screen");
        renderDashboard();
    } else {
        showScreen("setup-screen");
    }

    // Reactive Synchronization across tabs/windows
    window.addEventListener("storage", (e) => {
        if (e.key === "curling_tournament_state") {
            loadStateFromStorage();
            if (state.active) {
                showScreen("dashboard-screen");
                renderDashboard();
            } else {
                showScreen("setup-screen");
            }
        }
    });

    // Handle "New Tab" duplicate click
    document.getElementById("btn-duplicate").addEventListener("click", () => {
        window.open(window.location.href, '_blank');
    });
}

function saveStateToStorage() {
    localStorage.setItem("curling_tournament_state", JSON.stringify(state));
}

function loadStateFromStorage() {
    const saved = localStorage.getItem("curling_tournament_state");
    if (saved) {
        try {
            state = JSON.parse(saved);
        } catch (e) {
            console.error("State loading error:", e);
        }
    }
}

function showScreen(screenId) {
    document.getElementById("setup-screen").classList.add("hidden");
    document.getElementById("dashboard-screen").classList.add("hidden");
    document.getElementById(screenId).classList.remove("hidden");
}

// Render dynamic team fields on setup
function renderSetupTeams() {
    const listContainer = document.getElementById("teams-input-list");
    listContainer.innerHTML = "";
    
    // Use saved setup teams if they exist or start with defaults
    const currentSetupTeams = state.teams.length > 0 ? state.teams : DEFAULT_TEAMS;

    currentSetupTeams.forEach((team, idx) => {
        addTeamInputRow(team.name, team.members.join(", "), idx);
    });
}

function addTeamInputRow(name = "", members = "", index = null) {
    const listContainer = document.getElementById("teams-input-list");
    const count = listContainer.children.length;
    if (count >= 8) return; // Limit to 8 teams for UI performance

    const idx = index !== null ? index : count;
    const card = document.createElement("div");
    card.className = "team-input-card";
    card.innerHTML = `
        <div class="team-input-header">
            <label>팀 ${idx + 1}</label>
            ${idx >= 2 ? `<button type="button" class="btn-remove-team" onclick="removeTeamInputRow(this)">&times;</button>` : ''}
        </div>
        <input type="text" class="setup-team-name" placeholder="팀 이름 (예: 짱돌)" value="${name}">
        <input type="text" class="setup-team-members" placeholder="팀원 이름 (쉼표로 구분, 예: 김철수, 홍길동)" value="${members}">
    `;
    listContainer.appendChild(card);
}

// Global removal listener helper
window.removeTeamInputRow = function(btn) {
    const card = btn.closest(".team-input-card");
    card.remove();
    // Re-index remaining
    const labels = document.querySelectorAll(".team-input-card label");
    labels.forEach((lbl, i) => {
        lbl.textContent = `팀 ${i + 1}`;
    });
};

function setupEventListeners() {
    document.getElementById("btn-add-team-row").addEventListener("click", () => {
        addTeamInputRow();
    });

    document.getElementById("btn-start-tournament").addEventListener("click", () => {
        startTournament();
    });

    document.getElementById("btn-show-setup").addEventListener("click", () => {
        if (confirm("대회를 종료하고 설정 화면으로 돌아가시겠습니까? 진행 중인 모든 데이터가 초기화됩니다.")) {
            state.active = false;
            state.teams = [];
            state.matches = [];
            saveStateToStorage();
            renderSetupTeams();
            showScreen("setup-screen");
        }
    });

    // Modal Events
    document.getElementById("btn-close-modal").addEventListener("click", closeModal);
    document.getElementById("btn-cancel-modal").addEventListener("click", closeModal);
    document.getElementById("btn-save-match").addEventListener("click", saveMatchResult);

    // Score Tie detection to toggle Shootout area
    const homeScoreInput = document.getElementById("modal-home-score");
    const awayScoreInput = document.getElementById("modal-away-score");

    const checkTieScore = () => {
        const hVal = parseInt(homeScoreInput.value) || 0;
        const aVal = parseInt(awayScoreInput.value) || 0;
        const shootoutSec = document.getElementById("shootout-section");
        
        if (hVal === aVal && hVal > 0) {
            shootoutSec.style.display = "block";
        } else {
            shootoutSec.style.display = "none";
        }
    };

    homeScoreInput.addEventListener("input", checkTieScore);
    awayScoreInput.addEventListener("input", checkTieScore);

    // End by End Score inputs listener
    const useEndsCheckbox = document.getElementById("modal-use-ends");
    const endsGrid = document.getElementById("ends-score-grid");

    useEndsCheckbox.addEventListener("change", (e) => {
        endsGrid.classList.toggle("hidden", !e.target.checked);
        if (e.target.checked) {
            calculateEndsSums();
        }
    });

    const calculateEndsSums = () => {
        let homeSum = 0;
        let awaySum = 0;
        document.querySelectorAll(".end-score-input.home-end").forEach(el => {
            homeSum += parseInt(el.value) || 0;
        });
        document.querySelectorAll(".end-score-input.away-end").forEach(el => {
            awaySum += parseInt(el.value) || 0;
        });

        document.getElementById("home-ends-sum").textContent = homeSum;
        document.getElementById("away-ends-sum").textContent = awaySum;

        homeScoreInput.value = homeSum;
        awayScoreInput.value = awaySum;
        checkTieScore();
    };

    document.querySelectorAll(".end-score-input").forEach(el => {
        el.addEventListener("input", calculateEndsSums);
    });

    // Spares trigger toggle
    document.getElementById("modal-home-has-spare").addEventListener("change", (e) => {
        document.getElementById("modal-home-spare-name").classList.toggle("hidden", !e.target.checked);
    });
    document.getElementById("modal-away-has-spare").addEventListener("change", (e) => {
        document.getElementById("modal-away-spare-name").classList.toggle("hidden", !e.target.checked);
    });
}

// Generate match schedule & initialize state
function startTournament() {
    const nameInput = document.getElementById("tournament-name").value.trim();
    if (!nameInput) {
        alert("대회명을 입력해주세요.");
        return;
    }

    const teamCards = document.querySelectorAll(".team-input-card");
    const parsedTeams = [];
    
    for (let i = 0; i < teamCards.length; i++) {
        const teamName = teamCards[i].querySelector(".setup-team-name").value.trim();
        const teamMembersText = teamCards[i].querySelector(".setup-team-members").value.trim();
        
        if (!teamName) {
            alert(`팀 ${i + 1}의 이름을 입력해주세요.`);
            return;
        }

        const members = teamMembersText ? teamMembersText.split(",").map(m => m.trim()).filter(m => m) : [];
        parsedTeams.push({
            id: `team_${i}`,
            name: teamName,
            members: members,
            colorClass: COLOR_CLASSES[i % COLOR_CLASSES.length]
        });
    }

    if (parsedTeams.length < 2) {
        alert("최소 2팀 이상 참가해야 합니다.");
        return;
    }

    state.active = true;
    state.tournamentName = nameInput;
    state.tournamentType = document.getElementById("tournament-type").value;
    state.rounds = parseInt(document.getElementById("round-count").value) || 1;
    state.playoffType = document.getElementById("playoff-type").value;
    state.teams = parsedTeams;
    state.matches = generateMatches(parsedTeams, state.rounds);

    saveStateToStorage();
    showScreen("dashboard-screen");
    renderDashboard();
}

// Round Robin match builder
function generateMatches(teams, roundCount) {
    const matches = [];
    let matchId = 1;
    const n = teams.length;

    // Use standard circle method for round robin scheduling
    const list = [...teams];
    if (n % 2 !== 0) {
        list.push({ id: "bye", name: "Bye", dummy: true });
    }

    const numTeams = list.length;
    const roundsPerCycle = numTeams - 1;

    for (let r = 0; r < roundCount; r++) {
        for (let round = 0; round < roundsPerCycle; round++) {
            for (let i = 0; i < numTeams / 2; i++) {
                const home = list[i];
                const away = list[numTeams - 1 - i];

                if (!home.dummy && !away.dummy) {
                    matches.push({
                        id: `match_${matchId++}`,
                        round: r + 1,
                        cycleRound: round + 1,
                        homeTeamId: home.id,
                        awayTeamId: away.id,
                        homeScore: null,
                        awayScore: null,
                        homeShootoutScore: null,
                        awayShootoutScore: null,
                        homeSpare: null,
                        awaySpare: null,
                        homeLsdThrower: null,
                        homeLsdValue: null,
                        awayLsdThrower: null,
                        awayLsdValue: null,
                        useEnds: false,
                        homeEnds: [null, null, null, null, null, null, null, null],
                        awayEnds: [null, null, null, null, null, null, null, null],
                        matchDateTime: null,
                        completed: false
                    });
                }
            }
            // Rotate list (keep first element fixed)
            list.splice(1, 0, list.pop());
        }
    }
    return matches;
}

// Render Dashboard Data
function renderDashboard() {
    document.getElementById("active-tournament-title").textContent = state.tournamentName;
    document.getElementById("current-round-badge").textContent = `${state.rounds}라운드 운영 중`;

    renderMatrixTable();
    const stats = calculateStats();
    renderStandings(stats);
    renderLSDTable(stats);
    renderPlayoffBracket(stats);
    renderMatchesList();
}

// Render Excel-like matrix table
function renderMatrixTable() {
    const table = document.getElementById("curling-matrix");
    table.innerHTML = "";

    // Build Header Rows
    // Row 1: 팀 | 일시 / 결과 | [참가팀들...] | 결과 | 순위
    const headRow = document.createElement("tr");
    headRow.innerHTML = `
        <th rowspan="2" class="team-header-cell">팀</th>
        <th rowspan="2">일시 / 결과</th>
        <th colspan="${state.teams.length}">1라운드 대전현황</th>
        <th colspan="4">결과</th>
        <th rowspan="2">순위</th>
    `;
    table.appendChild(headRow);

    // Row 2: 팀들 서브헤더
    const teamSubHead = document.createElement("tr");
    state.teams.forEach(team => {
        teamSubHead.innerHTML += `<th class="${team.colorClass}">${team.name}</th>`;
    });
    teamSubHead.innerHTML += `
        <th>승</th>
        <th>패</th>
        <th>슛아웃</th>
        <th>승점</th>
    `;
    table.appendChild(teamSubHead);

    // Render stats calculation for row details
    const stats = calculateStats();

    // Render team records in rows
    state.teams.forEach(homeTeam => {
        const teamStats = stats[homeTeam.id];

        // 4 sub-rows per team: 점수, 경기일, 슛아웃기록, 승패
        const rows = ['score', 'date', 'lsd', 'wl'].map(rowType => {
            const tr = document.createElement("tr");
            
            // First column: Team Name (span 4 rows)
            if (rowType === 'score') {
                tr.innerHTML += `
                    <td rowspan="4" class="team-header-cell ${homeTeam.colorClass}">
                        ${homeTeam.name}
                    </td>
                `;
            }

            // Second column: Row indicator
            let label = "";
            if (rowType === 'score') label = "점수";
            if (rowType === 'date') label = "경기";
            if (rowType === 'lsd') label = "LSD기록";
            if (rowType === 'wl') label = "승패";
            tr.innerHTML += `<td style="font-size: 0.75rem; color: var(--text-muted);">${label}</td>`;

            // Matrix cells
            state.teams.forEach(awayTeam => {
                if (homeTeam.id === awayTeam.id) {
                    tr.innerHTML += `<td class="cell-self">/</td>`;
                } else {
                    const match = findMatchBetween(homeTeam.id, awayTeam.id);
                    if (!match) {
                        tr.innerHTML += `<td>-</td>`;
                    } else if (!match.completed) {
                        if (rowType === 'score') tr.innerHTML += `<td class="clickable-cell" onclick="openMatchModal('${match.id}')">미경기</td>`;
                        else tr.innerHTML += `<td class="clickable-cell" onclick="openMatchModal('${match.id}')">-</td>`;
                    } else {
                        // Game completed
                        const isHome = match.homeTeamId === homeTeam.id;
                        const score = isHome ? match.homeScore : match.awayScore;
                        const oppScore = isHome ? match.awayScore : match.homeScore;
                        const lsdValue = isHome ? match.homeLsdValue : match.awayLsdValue;
                        const isWinner = isHome ? (match.homeScore > match.awayScore || (match.homeScore === match.awayScore && match.homeShootoutScore > match.awayShootoutScore))
                                                : (match.awayScore > match.homeScore || (match.homeScore === match.awayScore && match.awayShootoutScore > match.homeShootoutScore));

                        if (rowType === 'score') {
                            tr.innerHTML += `<td class="clickable-cell" onclick="openMatchModal('${match.id}')"><span class="score-text">${score} : ${oppScore}</span></td>`;
                        } else if (rowType === 'date') {
                            tr.innerHTML += `<td class="clickable-cell" onclick="openMatchModal('${match.id}')" style="font-size: 0.75rem;">완료</td>`;
                        } else if (rowType === 'lsd') {
                            tr.innerHTML += `<td class="clickable-cell" onclick="openMatchModal('${match.id}')"><span class="lsd-text">${lsdValue !== null ? lsdValue + 'cm' : '-'}</span></td>`;
                        } else if (rowType === 'wl') {
                            const badge = isWinner ? '<span class="w-l-text win">승</span>' : '<span class="w-l-text loss">패</span>';
                            tr.innerHTML += `<td class="clickable-cell" onclick="openMatchModal('${match.id}')">${badge}</td>`;
                        }
                    }
                }
            });

            // Results Columns (span 4 rows)
            if (rowType === 'score') {
                tr.innerHTML += `
                    <td rowspan="4" style="font-weight:600;">${teamStats.wins}</td>
                    <td rowspan="4" style="font-weight:600;">${teamStats.losses}</td>
                    <td rowspan="4" style="font-weight:600;">${teamStats.shootoutScore}</td>
                    <td rowspan="4" style="font-weight:600; color:var(--primary);">${teamStats.pts}</td>
                    <td rowspan="4" style="font-weight:700; font-size:1.1rem; color:var(--accent);" class="team-rank-display" data-team="${homeTeam.id}">-</td>
                `;
            }

            return tr;
        });

        rows.forEach(r => table.appendChild(r));
    });
}

function findMatchBetween(t1, t2) {
    return state.matches.find(m => 
        (m.homeTeamId === t1 && m.awayTeamId === t2) || 
        (m.homeTeamId === t2 && m.awayTeamId === t1)
    );
}

// Core Stats Calculation
function calculateStats() {
    const stats = {};
    
    // Init stats for all teams
    state.teams.forEach(team => {
        stats[team.id] = {
            id: team.id,
            name: team.name,
            wins: 0,
            losses: 0,
            shootoutScore: 0, // Shootout tie points
            pts: 0, // Win points (e.g. 2 for win, 0 for loss)
            totalScore: 0,
            lsdValues: [],
            lsdAverage: 999.9,
            h2h: {} // Head to head wins map
        };
    });

    // Populate from completed matches
    state.matches.forEach(m => {
        if (!m.completed) return;

        const tHome = stats[m.homeTeamId];
        const tAway = stats[m.awayTeamId];

        tHome.totalScore += m.homeScore;
        tAway.totalScore += m.awayScore;

        if (m.homeLsdValue !== null) tHome.lsdValues.push(m.homeLsdValue);
        if (m.awayLsdValue !== null) tAway.lsdValues.push(m.awayLsdValue);

        // Determine Match Winner
        let homeWon = false;
        if (m.homeScore > m.awayScore) {
            homeWon = true;
        } else if (m.homeScore < m.awayScore) {
            homeWon = false;
        } else {
            // Shootout result
            homeWon = m.homeShootoutScore > m.awayShootoutScore;
            if (homeWon) {
                tHome.shootoutScore += 1;
            } else {
                tAway.shootoutScore += 1;
            }
        }

        if (homeWon) {
            tHome.wins += 1;
            tHome.pts += 2; // standard 2 pts for a win
            tAway.losses += 1;
            tHome.h2h[m.awayTeamId] = (tHome.h2h[m.awayTeamId] || 0) + 1;
        } else {
            tAway.wins += 1;
            tAway.pts += 2;
            tHome.losses += 1;
            tAway.h2h[m.homeTeamId] = (tAway.h2h[m.homeTeamId] || 0) + 1;
        }
    });

    // Compute LSD averages
    Object.values(stats).forEach(t => {
        if (t.lsdValues.length > 0) {
            const sum = t.lsdValues.reduce((a, b) => a + b, 0);
            t.lsdAverage = parseFloat((sum / t.lsdValues.length).toFixed(1));
        } else {
            t.lsdAverage = 185.4; // Max distance by default
        }
    });

    // Sorting teams to determine rank
    const rankedTeams = Object.values(stats).sort((a, b) => {
        // 1. Points (or Wins)
        if (b.pts !== a.pts) return b.pts - a.pts;
        // 2. Shootout points
        if (b.shootoutScore !== a.shootoutScore) return b.shootoutScore - a.shootoutScore;
        // 3. Head to head (if 2 teams tied)
        const aH2h = a.h2h[b.id] || 0;
        const bH2h = b.h2h[a.id] || 0;
        if (aH2h !== bH2h) return bH2h - aH2h;
        // 4. LSD Average (Lower is better)
        return a.lsdAverage - b.lsdAverage;
    });

    // Assign positions
    rankedTeams.forEach((t, index) => {
        stats[t.id].rank = index + 1;
    });

    // Also populate cell rank labels
    setTimeout(() => {
        state.teams.forEach(team => {
            const rankLabel = document.querySelector(`.team-rank-display[data-team="${team.id}"]`);
            if (rankLabel) {
                rankLabel.textContent = stats[team.id].rank;
            }
        });
    }, 50);

    return stats;
}

// Render overall standings table
function renderStandings(stats) {
    const tbody = document.getElementById("rank-table-body");
    tbody.innerHTML = "";

    const sorted = Object.values(stats).sort((a, b) => a.rank - b.rank);
    sorted.forEach(t => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td style="font-weight: 700; color: var(--accent);">#${t.rank}</td>
            <td style="font-weight: 600;">${t.name}</td>
            <td>${t.wins}</td>
            <td>${t.losses}</td>
            <td>${t.shootoutScore}</td>
            <td>${t.totalScore}</td>
            <td style="color: var(--info); font-weight:600;">${t.lsdAverage} cm</td>
        `;
        tbody.appendChild(tr);
    });
}

// Render LSD shootout overview
function renderLSDTable(stats) {
    const tbody = document.getElementById("lsd-table-body");
    tbody.innerHTML = "";

    // Sort teams by LSD average
    const sortedLsd = Object.values(stats).sort((a, b) => a.lsdAverage - b.lsdAverage);

    state.teams.forEach(team => {
        const teamStat = stats[team.id];
        
        // Find position in LSD rankings
        const lsdRank = sortedLsd.findIndex(x => x.id === team.id) + 1;

        const tr = document.createElement("tr");
        let lsdCols = "";
        for (let i = 0; i < 6; i++) {
            const val = teamStat.lsdValues[i] !== undefined ? teamStat.lsdValues[i] : "-";
            lsdCols += `<td>${val}</td>`;
        }

        tr.innerHTML = `
            <td style="font-weight: 600;">${team.name}</td>
            ${lsdCols}
            <td class="highlight-col" style="color: var(--info);">${teamStat.lsdAverage} cm</td>
            <td class="highlight-col" style="font-weight: 700; color: var(--accent);">#${lsdRank}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Render Playoff Brackets dynamically
function renderPlayoffBracket(stats) {
    const bracketContainer = document.getElementById("playoff-bracket");
    const bracketCard = document.getElementById("playoff-bracket-card");
    bracketContainer.innerHTML = "";

    if (state.playoffType === "none") {
        bracketCard.classList.add("hidden");
        return;
    }
    bracketCard.classList.remove("hidden");

    const sorted = Object.values(stats).sort((a, b) => a.rank - b.rank);

    if (state.playoffType === "top1-final") {
        // Since it is Round-by-round 1st place final, we mock round 1 leader vs round 2 leader or default to 1st vs 2nd
        const t1 = sorted[0] || { name: "1위 팀 대기" };
        const t2 = sorted[1] || { name: "2위 팀 대기" };
        
        bracketContainer.innerHTML = `
            <div class="bracket-round">
                <div class="bracket-match">
                    <div class="bracket-match-header">결승전 (Final)</div>
                    <div class="bracket-team-row winner">🏆 ${t1.name}</div>
                    <div class="bracket-team-row">${t2.name}</div>
                </div>
            </div>
        `;
    } else if (state.playoffType === "top12-final") {
        const t1 = sorted[0] || { name: "리그 1위" };
        const t2 = sorted[1] || { name: "리그 2위" };
        
        bracketContainer.innerHTML = `
            <div class="bracket-round">
                <div class="bracket-match">
                    <div class="bracket-match-header">결승전 (Final)</div>
                    <div class="bracket-team-row">${t1.name}</div>
                    <div class="bracket-team-row">${t2.name}</div>
                </div>
            </div>
        `;
    } else if (state.playoffType === "top14-semifinals") {
        const t1 = sorted[0] || { name: "리그 1위" };
        const t2 = sorted[1] || { name: "리그 2위" };
        const t3 = sorted[2] || { name: "리그 3위" };
        const t4 = sorted[3] || { name: "리그 4위" };

        bracketContainer.innerHTML = `
            <div class="bracket-round">
                <div class="bracket-match">
                    <div class="bracket-match-header">준결승 A</div>
                    <div class="bracket-team-row">${t1.name}</div>
                    <div class="bracket-team-row">${t4.name}</div>
                </div>
                <div class="bracket-match">
                    <div class="bracket-match-header">준결승 B</div>
                    <div class="bracket-team-row">${t2.name}</div>
                    <div class="bracket-team-row">${t3.name}</div>
                </div>
            </div>
            <div style="font-size: 1.5rem; color: var(--text-muted);">➔</div>
            <div class="bracket-round">
                <div class="bracket-match">
                    <div class="bracket-match-header">결승전 (Final)</div>
                    <div class="bracket-team-row">준결승 A 승자</div>
                    <div class="bracket-team-row">준결승 B 승자</div>
                </div>
            </div>
        `;
    }
}

// Render schedule list view
function renderMatchesList() {
    const list = document.getElementById("matches-list");
    list.innerHTML = "";

    // Sort matches by date first (unscheduled matches go to the bottom sorted by round/ID)
    const sortedMatches = [...state.matches].sort((a, b) => {
        if (a.matchDateTime && b.matchDateTime) {
            return new Date(a.matchDateTime) - new Date(b.matchDateTime);
        }
        if (a.matchDateTime) return -1;
        if (b.matchDateTime) return 1;
        if (a.round !== b.round) return a.round - b.round;
        return a.id.localeCompare(b.id);
    });

    sortedMatches.forEach(m => {
        const home = state.teams.find(t => t.id === m.homeTeamId);
        const away = state.teams.find(t => t.id === m.awayTeamId);
        if (!home || !away) return;

        const card = document.createElement("div");
        card.className = "match-card";
        card.onclick = () => openMatchModal(m.id);

        let statusText = "경기 대기중";
        let statusClass = "text-muted";
        if (m.completed) {
            statusText = "경기 완료";
            statusClass = "text-accent";
        }

        const dateStr = m.matchDateTime 
            ? new Date(m.matchDateTime).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : "일정 미정";

        let spareText = "";
        if (m.homeSpare || m.awaySpare) {
            spareText = `<div class="match-card-spares" style="font-size: 0.75rem; color: var(--info); margin-top: 4px; border-top: 1px dashed rgba(255,255,255,0.1); padding-top: 4px;">`;
            if (m.homeSpare) spareText += `🏃 홈 스페어: ${m.homeSpare} `;
            if (m.awaySpare) spareText += `🏃 원정 스페어: ${m.awaySpare}`;
            spareText += `</div>`;
        }

        card.innerHTML = `
            <div class="match-card-meta">
                <span>라운드 ${m.round} - 경기 ${m.cycleRound || ''}</span>
                <span class="${statusClass}">${statusText}</span>
            </div>
            <div style="font-size: 0.75rem; color: var(--info); margin-bottom: 6px;">📅 ${dateStr}</div>
            <div class="match-card-teams">
                <div class="match-card-team-row">
                    <span class="match-card-team-name">${home.name}</span>
                    <span class="match-card-score">${m.homeScore !== null ? m.homeScore : '-'}</span>
                </div>
                <div class="match-card-team-row">
                    <span class="match-card-team-name">${away.name}</span>
                    <span class="match-card-score">${m.awayScore !== null ? m.awayScore : '-'}</span>
                </div>
            </div>
            <div class="match-card-status">
                ${m.homeLsdValue !== null ? `LSD: ${m.homeLsdValue} / ${m.awayLsdValue} cm` : 'LSD 미입력'}
            </div>
            ${spareText}
        `;
        list.appendChild(card);
    });
}

// Modal management
let currentEditingMatchId = null;

window.openMatchModal = function(matchId) {
    const m = state.matches.find(match => match.id === matchId);
    if (!m) return;

    currentEditingMatchId = matchId;
    const home = state.teams.find(t => t.id === m.homeTeamId);
    const away = state.teams.find(t => t.id === m.awayTeamId);

    document.getElementById("modal-home-team-name").textContent = home.name;
    document.getElementById("modal-away-team-name").textContent = away.name;

    // Roster strings
    document.getElementById("modal-home-roster").textContent = `선수: ${home.members.join(", ")}`;
    document.getElementById("modal-away-roster").textContent = `선수: ${away.members.join(", ")}`;

    // Set spare toggles
    document.getElementById("modal-home-has-spare").checked = !!m.homeSpare;
    document.getElementById("modal-home-spare-name").value = m.homeSpare || "";
    document.getElementById("modal-home-spare-name").classList.toggle("hidden", !m.homeSpare);

    document.getElementById("modal-away-has-spare").checked = !!m.awaySpare;
    document.getElementById("modal-away-spare-name").value = m.awaySpare || "";
    document.getElementById("modal-away-spare-name").classList.toggle("hidden", !m.awaySpare);

    // Set score inputs
    document.getElementById("modal-home-score").value = m.homeScore !== null ? m.homeScore : 0;
    document.getElementById("modal-away-score").value = m.awayScore !== null ? m.awayScore : 0;

    // Set match completion status
    document.getElementById("modal-match-completed").checked = m.completed !== false;

    // Set end-by-end details
    document.getElementById("modal-use-ends").checked = !!m.useEnds;
    document.getElementById("ends-score-grid").classList.toggle("hidden", !m.useEnds);

    const homeEnds = m.homeEnds || [null, null, null, null, null, null, null, null];
    const awayEnds = m.awayEnds || [null, null, null, null, null, null, null, null];

    document.querySelectorAll(".end-score-input.home-end").forEach(el => {
        const idx = parseInt(el.dataset.end);
        el.value = homeEnds[idx] !== null ? homeEnds[idx] : "";
    });
    document.querySelectorAll(".end-score-input.away-end").forEach(el => {
        const idx = parseInt(el.dataset.end);
        el.value = awayEnds[idx] !== null ? awayEnds[idx] : "";
    });

    // Compute sums
    const homeSum = homeEnds.reduce((a, b) => a + (b || 0), 0);
    const awaySum = awayEnds.reduce((a, b) => a + (b || 0), 0);
    document.getElementById("home-ends-sum").textContent = homeSum;
    document.getElementById("away-ends-sum").textContent = awaySum;

    // Shootout
    const isTie = m.homeScore !== null && m.homeScore === m.awayScore && m.homeScore > 0;
    document.getElementById("shootout-section").style.display = isTie ? "block" : "none";
    document.getElementById("modal-home-shootout").value = m.homeShootoutScore !== null ? m.homeShootoutScore : 0;
    document.getElementById("modal-away-shootout").value = m.awayShootoutScore !== null ? m.awayShootoutScore : 0;

    // LSD Thrower options populate
    populateLsdThrowerSelect("modal-home-lsd-thrower", home, m.homeSpare);
    populateLsdThrowerSelect("modal-away-lsd-thrower", away, m.awaySpare);

    document.getElementById("modal-home-lsd-thrower").value = m.homeLsdThrower || "";
    document.getElementById("modal-home-lsd-value").value = m.homeLsdValue !== null ? m.homeLsdValue : "";

    document.getElementById("modal-away-lsd-thrower").value = m.awayLsdThrower || "";
    document.getElementById("modal-away-lsd-value").value = m.awayLsdValue !== null ? m.awayLsdValue : "";

    // Set date/time input
    document.getElementById("modal-match-datetime").value = m.matchDateTime || "";

    // Show modal
    document.getElementById("match-modal").classList.remove("hidden");
};

function populateLsdThrowerSelect(selectId, team, spareName) {
    const select = document.getElementById(selectId);
    select.innerHTML = '<option value="">투구자 선택</option>';
    
    // Add regular team members
    team.members.forEach(member => {
        select.innerHTML += `<option value="${member}">${member}</option>`;
    });

    // Add spare if active
    if (spareName) {
        select.innerHTML += `<option value="${spareName}">${spareName} (스페어)</option>`;
    }
}

function closeModal() {
    document.getElementById("match-modal").classList.add("hidden");
    currentEditingMatchId = null;
}

function saveMatchResult() {
    if (!currentEditingMatchId) return;

    const m = state.matches.find(match => match.id === currentEditingMatchId);
    if (!m) return;

    const completed = document.getElementById("modal-match-completed").checked;
    m.completed = completed;

    // Spares
    const homeHasSpare = document.getElementById("modal-home-has-spare").checked;
    const homeSpareName = document.getElementById("modal-home-spare-name").value.trim();
    m.homeSpare = homeHasSpare && homeSpareName ? homeSpareName : null;

    const awayHasSpare = document.getElementById("modal-away-has-spare").checked;
    const awaySpareName = document.getElementById("modal-away-spare-name").value.trim();
    m.awaySpare = awayHasSpare && awaySpareName ? awaySpareName : null;

    // Save schedule datetime
    const matchDateTimeVal = document.getElementById("modal-match-datetime").value;
    m.matchDateTime = matchDateTimeVal ? matchDateTimeVal : null;

    // Save Use Ends
    const useEnds = document.getElementById("modal-use-ends").checked;
    m.useEnds = useEnds;

    // Extract end scores
    const homeEnds = [];
    const awayEnds = [];
    document.querySelectorAll(".end-score-input.home-end").forEach(el => {
        const val = el.value !== "" ? parseInt(el.value) : null;
        homeEnds.push(val);
    });
    document.querySelectorAll(".end-score-input.away-end").forEach(el => {
        const val = el.value !== "" ? parseInt(el.value) : null;
        awayEnds.push(val);
    });
    m.homeEnds = homeEnds;
    m.awayEnds = awayEnds;

    if (completed) {
        const homeScore = parseInt(document.getElementById("modal-home-score").value);
        const awayScore = parseInt(document.getElementById("modal-away-score").value);

        if (isNaN(homeScore) || isNaN(awayScore) || homeScore < 0 || awayScore < 0) {
            alert("올바른 경기 점수를 입력해주세요.");
            return;
        }

        m.homeScore = homeScore;
        m.awayScore = awayScore;

        // Check shootout tie-breaker if scores are equal
        if (homeScore === awayScore && homeScore > 0) {
            const homeShootout = parseInt(document.getElementById("modal-home-shootout").value);
            const awayShootout = parseInt(document.getElementById("modal-away-shootout").value);
            
            if (isNaN(homeShootout) || isNaN(awayShootout) || homeShootout === awayShootout) {
                alert("동점 경기이므로 승패를 결정지을 라스트스톤 shootout 점수를 다르게 입력해주세요.");
                return;
            }
            m.homeShootoutScore = homeShootout;
            m.awayShootoutScore = awayShootout;
        } else {
            m.homeShootoutScore = null;
            m.awayShootoutScore = null;
        }

        // LSD values
        const homeLsdThrower = document.getElementById("modal-home-lsd-thrower").value;
        const homeLsdValueStr = document.getElementById("modal-home-lsd-value").value;

        const awayLsdThrower = document.getElementById("modal-away-lsd-thrower").value;
        const awayLsdValueStr = document.getElementById("modal-away-lsd-value").value;

        if (homeLsdValueStr !== "") {
            const val = parseFloat(homeLsdValueStr);
            if (isNaN(val) || val < 0 || val > 185.4) {
                alert("LSD 값은 0 ~ 185.4 cm 사이의 숫자여야 합니다.");
                return;
            }
            m.homeLsdThrower = homeLsdThrower || "미선택";
            m.homeLsdValue = val;
        } else {
            m.homeLsdThrower = null;
            m.homeLsdValue = null;
        }

        if (awayLsdValueStr !== "") {
            const val = parseFloat(awayLsdValueStr);
            if (isNaN(val) || val < 0 || val > 185.4) {
                alert("LSD 값은 0 ~ 185.4 cm 사이의 숫자여야 합니다.");
                return;
            }
            m.awayLsdThrower = awayLsdThrower || "미선택";
            m.awayLsdValue = val;
        } else {
            m.awayLsdThrower = null;
            m.awayLsdValue = null;
        }
    } else {
        // Uncompleted / pre-scheduled: reset results
        m.homeScore = null;
        m.awayScore = null;
        m.homeShootoutScore = null;
        m.awayShootoutScore = null;
        m.homeLsdThrower = null;
        m.homeLsdValue = null;
        m.awayLsdThrower = null;
        m.awayLsdValue = null;
    }

    saveStateToStorage();
    renderDashboard();
    closeModal();
}
