document.addEventListener("DOMContentLoaded", () => {
    const startTimeInput = document.getElementById("startTime");
    const liveClockEl = document.getElementById("liveClock");
    const chkTravel = document.getElementById("chkTravel");
    const chkLegacy = document.getElementById("chkLegacy");
    const chk24Hour = document.getElementById("chk24Hour");
    const alarmBanner = document.getElementById("alarmBanner");
    const alarmMessage = document.getElementById("alarmMessage");
    const btnDismissAlarm = document.getElementById("btnDismissAlarm");

    // Late Meal Adjustment elements
    const btnToggleLateMeal = document.getElementById("btnToggleLateMeal");
    const lateMealPanel = document.getElementById("lateMealPanel");
    const lateMealWhich = document.getElementById("lateMealWhich");
    const lateMealMinutes = document.getElementById("lateMealMinutes");
    const btnResetLateMeal = document.getElementById("btnResetLateMeal");
    const lateMealSummary = document.getElementById("lateMealSummary");
    const presetBtns = document.querySelectorAll("[data-add-min]");

    let scheduleWindows = [];
    let alarmTriggers = [];
    let firedAlarms = new Set();

    function addMinutes(baseDate, minutesToAdd) {
        return new Date(baseDate.getTime() + minutesToAdd * 60000);
    }

    function formatTime(dateObj) {
        const use24 = chk24Hour.checked;
        return dateObj.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: !use24,
            hourCycle: use24 ? "h23" : "h12"
        });
    }

    function ensureNotificationPermission() {
        if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission();
        }
    }

    btnDismissAlarm.addEventListener("click", () => {
        alarmBanner.classList.add("hidden");
    });

    function triggerAlarmNotification(title, bodyText) {
        alarmMessage.textContent = `${title}: ${bodyText}`;
        alarmBanner.classList.remove("hidden");

        if ("Notification" in window && Notification.permission === "granted") {
            new Notification(title, { body: bodyText });
        }
    }

    btnToggleLateMeal.addEventListener("click", () => {
        lateMealPanel.classList.toggle("hidden");
    });

    presetBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const current = parseInt(lateMealMinutes.value, 10) || 0;
            const add = parseInt(btn.getAttribute("data-add-min"), 10) || 0;
            lateMealMinutes.value = current + add;
            calculateSchedule();
        });
    });

    btnResetLateMeal.addEventListener("click", () => {
        lateMealMinutes.value = 0;
        lateMealWhich.value = "meal1";
        calculateSchedule();
    });

    lateMealWhich.addEventListener("change", calculateSchedule);
    lateMealMinutes.addEventListener("input", calculateSchedule);

    function toggleTravelMode() {
        ensureNotificationPermission();
        const isTravel = chkTravel.checked;

        document.querySelectorAll(".standard-view").forEach(el => {
            el.classList.toggle("hidden", isTravel);
        });

        document.querySelectorAll(".travel-view").forEach(el => {
            el.classList.toggle("hidden", !isTravel);
        });

        calculateSchedule();
    }
    function calculateSchedule() {
        const [hours, minutes] = startTimeInput.value.split(":").map(Number);
        if (isNaN(hours) || isNaN(minutes)) return;

        firedAlarms.clear();
        alarmBanner.classList.add("hidden");

        const now = new Date();
        const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);

        if (base.getTime() > now.getTime() + 12 * 3600000) {
            base.setDate(base.getDate() - 1);
        }

        const isTravel = chkTravel.checked;
        const isLegacy = chkLegacy.checked;

        const extraMinutes = Math.max(0, parseInt(lateMealMinutes.value, 10) || 0);
        const cutoffOrder = lateMealWhich.value === "meal1" ? 2 : 4;

        if (extraMinutes > 0) {
            const mealLabel = lateMealWhich.value === "meal1" ? "First Meal" : "Second Meal";
            lateMealSummary.textContent = `Pushing time windows forward after late ${mealLabel} by +${extraMinutes} min.`;
            lateMealSummary.classList.remove("hidden");
            btnToggleLateMeal.classList.add("active-adjust");
            btnToggleLateMeal.textContent = `Late Meal (+${extraMinutes}m)`;
        } else {
            lateMealSummary.classList.add("hidden");
            btnToggleLateMeal.classList.remove("active-adjust");
            btnToggleLateMeal.textContent = "Adjust for Late Meal";
        }

        const standardDefinitions = [
            { order: 1, label: "First Break", category: "Break", cardId: "cardBreak1", statusId: "statusBreak1", stdWindowId: "break1Window", drvWindowId: "break1Driver", pasWindowId: "break1Passenger", startMin: 120, endMin: 144 },
            { order: 2, label: "First Meal", category: "Meal", cardId: "cardMeal1", statusId: "statusMeal1", stdWindowId: "meal1Window", drvWindowId: "meal1Driver", pasWindowId: "meal1Passenger", stdWaiveId: "meal1Waive", startMin: 240, endMin: 294, stdWaiveMin: 354 },
            { order: 3, label: "Second Break", category: "Break", cardId: "cardBreak2", statusId: "statusBreak2", stdWindowId: "break2Window", drvWindowId: "break2Driver", pasWindowId: "break2Passenger", startMin: 360, endMin: 384 },
            { order: 4, label: "Second Meal", category: "Meal", cardId: "cardMeal2", statusId: "statusMeal2", stdWindowId: "meal2Window", drvWindowId: "meal2Driver", pasWindowId: "meal2Passenger", stdWaiveId: "meal2Waive", startMin: 480, endMin: 534, stdWaiveMin: 594 },
            { order: 5, label: "Third Break", category: "Break", cardId: "cardBreak3", statusId: "statusBreak3", stdWindowId: "break3Window", drvWindowId: "break3Driver", pasWindowId: "break3Passenger", startMin: 600, endMin: 624 },
            { order: 6, label: "Third Meal", category: "Meal", cardId: "cardMeal3", statusId: "statusMeal3", stdWindowId: "meal3Window", drvWindowId: "meal3Driver", pasWindowId: "meal3Passenger", stdWaiveId: "meal3Waive", startMin: 720, endMin: 774, stdWaiveMin: 834 }
        ];

        const legacyDefinitions = [
            { order: 1, label: "First Break", category: "Break", cardId: "cardBreak1", statusId: "statusBreak1", stdWindowId: "break1Window", drvWindowId: "break1Driver", pasWindowId: "break1Passenger", startMin: 120, endMin: 144 },
            { order: 2, label: "First Meal", category: "Meal", cardId: "cardMeal1", statusId: "statusMeal1", stdWindowId: "meal1Window", drvWindowId: "meal1Driver", pasWindowId: "meal1Passenger", stdWaiveId: "meal1Waive", startMin: 240, endMin: 294, stdWaiveMin: 354 },
            { order: 3, label: "Second Break", category: "Break", cardId: "cardBreak2", statusId: "statusBreak2", stdWindowId: "break2Window", drvWindowId: "break2Driver", pasWindowId: "break2Passenger", startMin: 390, endMin: 414 },
            { order: 4, label: "Second Meal", category: "Meal", cardId: "cardMeal2", statusId: "statusMeal2", stdWindowId: "meal2Window", drvWindowId: "meal2Driver", pasWindowId: "meal2Passenger", stdWaiveId: "meal2Waive", startMin: 510, endMin: 564, stdWaiveMin: 624 },
            { order: 5, label: "Third Break", category: "Break", cardId: "cardBreak3", statusId: "statusBreak3", stdWindowId: "break3Window", drvWindowId: "break3Driver", pasWindowId: "break3Passenger", startMin: 660, endMin: 684 },
            { order: 6, label: "Third Meal", category: "Meal", cardId: "cardMeal3", statusId: "statusMeal3", stdWindowId: "meal3Window", drvWindowId: "meal3Driver", pasWindowId: "meal3Passenger", stdWaiveId: "meal3Waive", startMin: 780, endMin: 834, stdWaiveMin: 894 }
        ];

        const activeDefinitions = isLegacy ? legacyDefinitions : standardDefinitions;
        alarmTriggers = [];

        scheduleWindows = activeDefinitions.map(item => {
            const shift = item.order > cutoffOrder ? extraMinutes : 0;

            const drvStart = addMinutes(base, item.startMin + shift);
            const drvEnd = addMinutes(base, item.endMin + shift);
            const pasStart = addMinutes(base, item.startMin + 60 + shift);
            const pasEnd = addMinutes(base, item.endMin + 60 + shift);

            const drvRangeText = `${formatTime(drvStart)} — ${formatTime(drvEnd)}`;
            const pasRangeText = `${formatTime(pasStart)} — ${formatTime(pasEnd)}`;

            document.getElementById(item.stdWindowId).textContent = drvRangeText;
            document.getElementById(item.drvWindowId).textContent = drvRangeText;
            document.getElementById(item.pasWindowId).textContent = pasRangeText;

            if (item.stdWaiveId) {
                document.getElementById(item.stdWaiveId).textContent = formatTime(addMinutes(base, item.stdWaiveMin + shift));
            }

            if (isTravel) {
                alarmTriggers.push({
                    id: `${item.cardId}-drv`,
                    timeMs: drvStart.getTime(),
                    title: `${item.label} (Driver)`,
                    body: `Window is now open (${drvRangeText})`
                });
                alarmTriggers.push({
                    id: `${item.cardId}-pas`,
                    timeMs: pasStart.getTime(),
                    title: `${item.label} (Passengers)`,
                    body: `Window is now open (${pasRangeText})`
                });
            } else {
                alarmTriggers.push({
                    id: `${item.cardId}-std`,
                    timeMs: drvStart.getTime(),
                    title: item.label,
                    body: `Window is now open (${drvRangeText})`
                });
            }

            return {
                cardId: item.cardId,
                statusId: item.statusId,
                category: item.category,
                drvStart,
                drvEnd,
                pasStart,
                pasEnd
            };
        });

        updateWindowColors();
    }
    function checkAlarms(nowMs) {
        alarmTriggers.forEach(alarm => {
            if (!firedAlarms.has(alarm.id) && nowMs >= alarm.timeMs && nowMs < alarm.timeMs + 5000) {
                firedAlarms.add(alarm.id);
                triggerAlarmNotification(alarm.title, alarm.body);
            }
        });
    }

    function updateWindowColors() {
        const isTravel = chkTravel.checked;
        const nowMs = Date.now();

        scheduleWindows.forEach(win => {
            const cardEl = document.getElementById(win.cardId);
            const statusEl = document.getElementById(win.statusId);

            cardEl.classList.remove("status-green", "status-yellow", "status-red", "status-driver", "status-passenger", "status-driver-missed");
            statusEl.classList.remove("text-green", "text-yellow", "text-red");
            statusEl.classList.add("hidden");
            statusEl.textContent = "";

            let statusText = "";
            let textClass = "";

            if (!isTravel) {
                const startMs = win.drvStart.getTime();
                const endMs = win.drvEnd.getTime();
                const warnMs = startMs + (endMs - startMs) * 0.75;

                if (nowMs >= endMs) {
                    cardEl.classList.add("status-red");
                    statusText = `${win.category} Window Missed`;
                    textClass = "text-red";
                } else if (nowMs >= warnMs) {
                    cardEl.classList.add("status-yellow");
                    statusText = `${win.category} Window Closing`;
                    textClass = "text-yellow";
                } else if (nowMs >= startMs) {
                    cardEl.classList.add("status-green");
                    statusText = `${win.category} Window Open`;
                    textClass = "text-green";
                }
            } else {
                const dStart = win.drvStart.getTime();
                const dEnd = win.drvEnd.getTime();
                const dWarn = dStart + (dEnd - dStart) * 0.75;

                const pStart = win.pasStart.getTime();
                const pEnd = win.pasEnd.getTime();
                const pWarn = pStart + (pEnd - pStart) * 0.75;

                if (nowMs >= pEnd) {
                    cardEl.classList.add("status-red");
                    statusText = `Passenger ${win.category} Window Missed`;
                    textClass = "text-red";
                } else if (nowMs >= pWarn) {
                    cardEl.classList.add("status-yellow");
                    statusText = `Passenger ${win.category} Window Closing`;
                    textClass = "text-yellow";
                } else if (nowMs >= pStart) {
                    cardEl.classList.add("status-passenger");
                    statusText = `Passenger ${win.category} Window Open`;
                    textClass = "text-green";
                } else if (nowMs >= dEnd) {
                    cardEl.classList.add("status-driver-missed");
                    statusText = `Driver: ${win.category} Window Missed`;
                    textClass = "text-red";
                } else if (nowMs >= dWarn) {
                    cardEl.classList.add("status-yellow");
                    statusText = `Driver: ${win.category} Window Closing`;
                    textClass = "text-yellow";
                } else if (nowMs >= dStart) {
                    cardEl.classList.add("status-driver");
                    statusText = `Driver ${win.category} Window Open`;
                    textClass = "text-green";
                }
            }

            if (statusText) {
                statusEl.textContent = statusText;
                statusEl.classList.add(textClass);
                statusEl.classList.remove("hidden");
            }
        });
    }

    function updateClock() {
        const now = new Date();
        const use24 = chk24Hour.checked;
        liveClockEl.textContent = now.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: !use24,
            hourCycle: use24 ? "h23" : "h12"
        });
        updateWindowColors();
        checkAlarms(now.getTime());
    }

    startTimeInput.addEventListener("input", () => {
        ensureNotificationPermission();
        calculateSchedule();
    });
    chkTravel.addEventListener("change", toggleTravelMode);
    chkLegacy.addEventListener("change", () => {
        ensureNotificationPermission();
        calculateSchedule();
    });
    chk24Hour.addEventListener("change", () => {
        calculateSchedule();
        updateClock();
    });

    calculateSchedule();
    setInterval(updateClock, 1000);
    updateClock();
});

