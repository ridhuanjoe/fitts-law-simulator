
    const CONDITIONS = {
      W1A2: { width: 1, amplitude: 2, id: Math.log2((2 * 2) / 1) },
      W1A8: { width: 1, amplitude: 8, id: Math.log2((2 * 8) / 1) },
      W1A16: { width: 1, amplitude: 16, id: Math.log2((2 * 16) / 1) },
      W2A2: { width: 2, amplitude: 2, id: Math.log2((2 * 2) / 2) },
      W2A8: { width: 2, amplitude: 8, id: Math.log2((2 * 8) / 2) },
      W2A16: { width: 2, amplitude: 16, id: Math.log2((2 * 16) / 2) }
    };

    const TRIAL_SEQUENCE = [
      'W1A8', 'W2A2', 'W2A8', 'W1A16', 'W2A16', 'W1A2',
      'W2A8', 'W1A16', 'W1A2', 'W2A16', 'W1A8', 'W2A2',
      'W2A16', 'W1A2', 'W1A8', 'W2A8', 'W1A16', 'W2A2',
      'W2A8', 'W1A8', 'W1A16', 'W2A16', 'W2A2', 'W1A2'
    ];

    const TRIAL_DURATION_MS = 10000;
    const REST_DURATION_MS = 10000;
    const PRACTICE_DURATION_MS = 15000;

    const state = {
      mode: 'idle', // idle | practice | countdown | active | rest | completed
      trialIndex: -1,
      trialStartMs: null,
      activeConditionKey: null,
      conditionCounts: {},
      expectedSide: 'right',
      hits: 0,
      misses: 0,
      animationFrameId: null,
      countdownTimerId: null,
      restTimerId: null,
      countdownValue: 3,
      currentTrialRecord: null,
      records: []
    };

    const el = {
      startExperimentBtn: document.getElementById('startExperimentBtn'),
      practiceBtn: document.getElementById('practiceBtn'),
      fullscreenBtn: document.getElementById('fullscreenBtn'),
      resetBtn: document.getElementById('resetBtn'),
      skipRestBtn: document.getElementById('skipRestBtn'),
      trialCounter: document.getElementById('trialCounter'),
      conditionLabel: document.getElementById('conditionLabel'),
      timeRemaining: document.getElementById('timeRemaining'),
      hitsValue: document.getElementById('hitsValue'),
      missesValue: document.getElementById('missesValue'),
      accuracyValue: document.getElementById('accuracyValue'),
      currentInstruction: document.getElementById('currentInstruction'),
      widthReadout: document.getElementById('widthReadout'),
      amplitudeReadout: document.getElementById('amplitudeReadout'),
      idReadout: document.getElementById('idReadout'),
      conditionTrialReadout: document.getElementById('conditionTrialReadout'),
      trialProgressBar: document.getElementById('trialProgressBar'),
      taskBoard: document.getElementById('taskBoard'),
      leftTarget: document.getElementById('leftTarget'),
      rightTarget: document.getElementById('rightTarget'),
      boardOverlay: document.getElementById('boardOverlay'),
      overlayBadge: document.getElementById('overlayBadge'),
      overlayBig: document.getElementById('overlayBig'),
      overlayText: document.getElementById('overlayText'),
      overlayButtons: document.getElementById('overlayButtons'),
      totalHitsValue: document.getElementById('totalHitsValue'),
      totalMissesValue: document.getElementById('totalMissesValue'),
      overallAccuracyValue: document.getElementById('overallAccuracyValue'),
      completedTrialsValue: document.getElementById('completedTrialsValue'),
      trialTable: document.getElementById('trialTable'),
      summaryTable: document.getElementById('summaryTable'),
      plotCanvas: document.getElementById('plotCanvas'),
      regressionReadout: document.getElementById('regressionReadout'),
      downloadTrialsBtn: document.getElementById('downloadTrialsBtn'),
      downloadSummaryBtn: document.getElementById('downloadSummaryBtn')
    };

    function formatNumber(value, digits = 2) {
      if (!Number.isFinite(value)) return '-';
      return Number(value).toFixed(digits);
    }

    function formatPercent(value) {
      if (!Number.isFinite(value)) return '0%';
      return `${(value * 100).toFixed(1)}%`;
    }

    function getActiveCondition() {
      return state.activeConditionKey ? CONDITIONS[state.activeConditionKey] : null;
    }

    function updateBoardLayout() {
      const condition = getActiveCondition() || CONDITIONS.W2A8;
      const boardRect = el.taskBoard.getBoundingClientRect();
      const usableWidth = Math.max(240, boardRect.width - 40);
      const unitPx = Math.min(usableWidth / 18, 42);
      const widthPx = condition.width * unitPx;
      const amplitudePx = condition.amplitude * unitPx;
      const targetHeight = Math.min(Math.max(boardRect.height * 0.38, 72), 130);
      const centerX = boardRect.width / 2;
      const centerY = boardRect.height / 2;
      const leftCenterX = centerX - amplitudePx / 2;
      const rightCenterX = centerX + amplitudePx / 2;

      const sharedStyles = {
        width: `${widthPx}px`,
        height: `${targetHeight}px`,
        top: `${centerY}px`
      };

      Object.assign(el.leftTarget.style, sharedStyles, { left: `${leftCenterX}px` });
      Object.assign(el.rightTarget.style, sharedStyles, { left: `${rightCenterX}px` });
    }

    function setActiveTarget(side) {
      state.expectedSide = side;
      const isLeft = side === 'left';
      el.leftTarget.classList.toggle('active', isLeft);
      el.leftTarget.classList.toggle('inactive', !isLeft);
      el.rightTarget.classList.toggle('active', !isLeft);
      el.rightTarget.classList.toggle('inactive', isLeft);
      el.currentInstruction.textContent = isLeft
        ? 'Tap the left target next.'
        : 'Tap the right target next.';
    }

    function showOverlay({ badge, big, text, buttons = [] }) {
      el.overlayBadge.textContent = badge;
      el.overlayBig.textContent = big;
      el.overlayText.innerHTML = text;
      el.overlayButtons.innerHTML = '';
      buttons.forEach(({ label, className = '', onClick }) => {
        const btn = document.createElement('button');
        btn.textContent = label;
        btn.className = className;
        btn.addEventListener('click', onClick);
        el.overlayButtons.appendChild(btn);
      });
      el.boardOverlay.classList.remove('hidden');
    }

    function hideOverlay() {
      el.boardOverlay.classList.add('hidden');
    }

    function clearTimers() {
      if (state.animationFrameId) cancelAnimationFrame(state.animationFrameId);
      if (state.countdownTimerId) clearInterval(state.countdownTimerId);
      if (state.restTimerId) clearInterval(state.restTimerId);
      state.animationFrameId = null;
      state.countdownTimerId = null;
      state.restTimerId = null;
    }

    function resetLiveCounters() {
      state.hits = 0;
      state.misses = 0;
      el.hitsValue.textContent = '0';
      el.missesValue.textContent = '0';
      el.accuracyValue.textContent = '0%';
      el.timeRemaining.textContent = '10.0s';
    }

    function updateLiveReadout() {
      const attempts = state.hits + state.misses;
      const accuracy = attempts > 0 ? state.hits / attempts : 0;
      el.hitsValue.textContent = String(state.hits);
      el.missesValue.textContent = String(state.misses);
      el.accuracyValue.textContent = formatPercent(accuracy);
    }

    function computeConditionTrialNumber(conditionKey) {
      const priorSameCondition = state.records.filter(r => r.condition === conditionKey && !r.practice).length;
      return priorSameCondition + 1;
    }

    function updateConditionReadout() {
      const conditionKey = state.activeConditionKey;
      const condition = getActiveCondition();
      if (!conditionKey || !condition) {
        el.conditionLabel.textContent = 'Not started';
        el.widthReadout.textContent = '-';
        el.amplitudeReadout.textContent = '-';
        el.idReadout.textContent = '-';
        el.conditionTrialReadout.textContent = '-';
        return;
      }

      el.conditionLabel.textContent = conditionKey;
      el.widthReadout.textContent = `${condition.width} unit${condition.width > 1 ? 's' : ''}`;
      el.amplitudeReadout.textContent = `${condition.amplitude} units`;
      el.idReadout.textContent = `${formatNumber(condition.id, 2)} bits`;
      el.conditionTrialReadout.textContent = `${computeConditionTrialNumber(conditionKey)} of 4`;
    }

    function updateTopSummary() {
      const officialRecords = state.records.filter(r => !r.practice);
      const totalHits = officialRecords.reduce((sum, r) => sum + r.hits, 0);
      const totalMisses = officialRecords.reduce((sum, r) => sum + r.misses, 0);
      const attempts = totalHits + totalMisses;
      const overallAccuracy = attempts > 0 ? totalHits / attempts : 0;
      el.totalHitsValue.textContent = String(totalHits);
      el.totalMissesValue.textContent = String(totalMisses);
      el.overallAccuracyValue.textContent = formatPercent(overallAccuracy);
      el.completedTrialsValue.textContent = `${officialRecords.length} / 24`;
      el.downloadTrialsBtn.disabled = officialRecords.length === 0;
      el.downloadSummaryBtn.disabled = officialRecords.length === 0;
    }

    function getConditionSummaries() {
      return Object.keys(CONDITIONS).map((key) => {
        const condition = CONDITIONS[key];
        const rows = state.records.filter(r => r.condition === key && !r.practice);
        const hitsArray = rows.map(r => r.hits);
        const missesArray = rows.map(r => r.misses);
        const mtArray = rows.map(r => r.movementTimeSec).filter(Number.isFinite);
        const accArray = rows.map(r => r.accuracy).filter(Number.isFinite);
        const mean = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN;
        const sd = (arr) => {
          if (arr.length < 2) return NaN;
          const m = mean(arr);
          return Math.sqrt(arr.reduce((sum, value) => sum + (value - m) ** 2, 0) / (arr.length - 1));
        };
        return {
          condition: key,
          width: condition.width,
          amplitude: condition.amplitude,
          id: condition.id,
          trialsCompleted: rows.length,
          meanHits: mean(hitsArray),
          meanMisses: mean(missesArray),
          meanAccuracy: mean(accArray),
          meanMovementTime: mean(mtArray),
          sdMovementTime: sd(mtArray)
        };
      });
    }

    function renderTrialTable() {
      const officialRecords = state.records.filter(r => !r.practice);
      const headers = ['Trial', 'Condition', 'Condition Trial', 'Width', 'Amplitude', 'ID', 'Hits', 'Misses', 'Accuracy', 'Movement Time (s)'];
      const thead = `<thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
      const tbodyRows = officialRecords.length
        ? officialRecords.map(r => `
          <tr>
            <td>${r.trialNumber}</td>
            <td>${r.condition}</td>
            <td>${r.conditionTrialNumber}</td>
            <td>${r.width}</td>
            <td>${r.amplitude}</td>
            <td>${formatNumber(r.id, 2)}</td>
            <td>${r.hits}</td>
            <td>${r.misses}</td>
            <td>${formatPercent(r.accuracy)}</td>
            <td>${formatNumber(r.movementTimeSec, 3)}</td>
          </tr>
        `).join('')
        : `<tr><td colspan="10">No official trials completed yet.</td></tr>`;
      el.trialTable.innerHTML = `${thead}<tbody>${tbodyRows}</tbody>`;
    }

    function renderSummaryTable() {
      const summaries = getConditionSummaries();
      const headers = ['Condition', 'Width', 'Amplitude', 'ID', 'Trials', 'Mean Hits', 'Mean Misses', 'Mean Accuracy', 'Mean MT (s)', 'SD MT'];
      const thead = `<thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
      const tbody = summaries.map(s => `
        <tr>
          <td>${s.condition}</td>
          <td>${s.width}</td>
          <td>${s.amplitude}</td>
          <td>${formatNumber(s.id, 2)}</td>
          <td>${s.trialsCompleted}</td>
          <td>${formatNumber(s.meanHits, 2)}</td>
          <td>${formatNumber(s.meanMisses, 2)}</td>
          <td>${formatPercent(s.meanAccuracy)}</td>
          <td>${formatNumber(s.meanMovementTime, 3)}</td>
          <td>${formatNumber(s.sdMovementTime, 3)}</td>
        </tr>
      `).join('');
      el.summaryTable.innerHTML = `${thead}<tbody>${tbody}</tbody>`;
    }

    function computeRegression(points) {
      if (points.length < 2) return null;
      const n = points.length;
      const sumX = points.reduce((s, p) => s + p.x, 0);
      const sumY = points.reduce((s, p) => s + p.y, 0);
      const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
      const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);
      const denominator = (n * sumXX) - (sumX * sumX);
      if (denominator === 0) return null;
      const slope = ((n * sumXY) - (sumX * sumY)) / denominator;
      const intercept = (sumY - slope * sumX) / n;
      return { slope, intercept };
    }

    function renderPlot() {
      const canvas = el.plotCanvas;
      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const width = rect.width;
      const height = rect.height;
      ctx.clearRect(0, 0, width, height);

      const summaries = getConditionSummaries();
      const points = summaries
        .filter(s => Number.isFinite(s.meanMovementTime))
        .map(s => ({ x: s.id, y: s.meanMovementTime, label: s.condition }));

      ctx.fillStyle = 'rgba(15, 23, 42, 1)';
      ctx.fillRect(0, 0, width, height);

      const margin = { top: 24, right: 24, bottom: 56, left: 70 };
      const plotW = width - margin.left - margin.right;
      const plotH = height - margin.top - margin.bottom;

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
      ctx.lineWidth = 1;

      const xMin = 0;
      const xMax = 6;
      const yValues = points.map(p => p.y);
      const yMax = Math.max(0.25, ...(yValues.length ? yValues : [0.25]));
      const yTop = Math.max(0.4, yMax * 1.2);

      const xToPx = (x) => margin.left + ((x - xMin) / (xMax - xMin)) * plotW;
      const yToPx = (y) => margin.top + plotH - (y / yTop) * plotH;

      for (let i = 0; i <= 6; i += 1) {
        const x = xToPx(i);
        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, margin.top + plotH);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText(String(i), x - 4, height - 24);
      }

      const yTicks = 5;
      for (let i = 0; i <= yTicks; i += 1) {
        const value = (yTop / yTicks) * i;
        const y = yToPx(value);
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(margin.left + plotW, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText(value.toFixed(2), 18, y + 4);
      }

      ctx.strokeStyle = 'rgba(229, 231, 235, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(margin.left, margin.top);
      ctx.lineTo(margin.left, margin.top + plotH);
      ctx.lineTo(margin.left + plotW, margin.top + plotH);
      ctx.stroke();

      ctx.fillStyle = 'rgba(229, 231, 235, 0.95)';
      ctx.font = '14px Inter, sans-serif';
      ctx.fillText('Index of difficulty (bits)', width / 2 - 68, height - 10);
      ctx.save();
      ctx.translate(18, height / 2 + 50);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Average movement time (s)', 0, 0);
      ctx.restore();

      if (points.length) {
        points.forEach((point) => {
          const px = xToPx(point.x);
          const py = yToPx(point.y);
          ctx.beginPath();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.95)';
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(229, 231, 235, 0.95)';
          ctx.font = '12px Inter, sans-serif';
          ctx.fillText(point.label, px + 8, py - 8);
        });
      }

      const regression = computeRegression(points);
      if (regression) {
        const startX = Math.min(...points.map(p => p.x));
        const endX = Math.max(...points.map(p => p.x));
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.95)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(xToPx(startX), yToPx(regression.intercept + regression.slope * startX));
        ctx.lineTo(xToPx(endX), yToPx(regression.intercept + regression.slope * endX));
        ctx.stroke();
        el.regressionReadout.textContent = `Line of best fit: MT = ${formatNumber(regression.intercept, 3)} + ${formatNumber(regression.slope, 3)} × ID`;
      } else {
        el.regressionReadout.textContent = 'Complete at least two conditions to generate the line of best fit.';
      }
    }

    function refreshResults() {
      updateTopSummary();
      renderTrialTable();
      renderSummaryTable();
      renderPlot();
    }

    function recordTrial({ practice = false, trialNumber = null, conditionKey, durationMs, hits, misses }) {
      const condition = CONDITIONS[conditionKey];
      const attempts = hits + misses;
      const accuracy = attempts > 0 ? hits / attempts : 0;
      const movementTimeSec = hits > 0 ? durationMs / 1000 / hits : NaN;
      const conditionTrialNumber = practice ? 0 : state.records.filter(r => r.condition === conditionKey && !r.practice).length + 1;
      const record = {
        practice,
        trialNumber,
        condition: conditionKey,
        conditionTrialNumber,
        width: condition.width,
        amplitude: condition.amplitude,
        id: condition.id,
        hits,
        misses,
        accuracy,
        movementTimeSec,
        durationSec: durationMs / 1000,
        timestampIso: new Date().toISOString()
      };
      state.records.push(record);
      refreshResults();
    }

    function finishPractice() {
      clearTimers();
      state.mode = 'idle';
      recordTrial({ practice: true, conditionKey: 'W2A8', durationMs: PRACTICE_DURATION_MS, hits: state.hits, misses: state.misses });
      updateBoardLayout();
      setActiveTarget('right');
      resetLiveCounters();
      showOverlay({
        badge: 'Practice complete',
        big: 'Nice work',
        text: 'You can now start the <strong>official 24-trial experiment</strong>. Practice data is not counted in the official results tables.',
        buttons: [
          { label: 'Start official experiment', onClick: startOfficialExperiment },
          { label: 'Practice again', className: 'secondary', onClick: startPractice }
        ]
      });
    }

    function finishTrial() {
      clearTimers();
      state.mode = 'rest';
      const trialNumber = state.trialIndex + 1;
      const conditionKey = state.activeConditionKey;
      recordTrial({ practice: false, trialNumber, conditionKey, durationMs: TRIAL_DURATION_MS, hits: state.hits, misses: state.misses });
      el.skipRestBtn.classList.remove('hidden');

      if (trialNumber >= TRIAL_SEQUENCE.length) {
        state.mode = 'completed';
        el.skipRestBtn.classList.add('hidden');
        showOverlay({
          badge: 'Complete',
          big: 'All 24 trials done',
          text: 'Your on-screen results, summaries, graph, and CSV downloads are now ready below.',
          buttons: [
            { label: 'Run again from the start', onClick: resetAll },
            { label: 'Download trial CSV', className: 'secondary', onClick: downloadTrialCsv }
          ]
        });
        return;
      }

      let restRemaining = REST_DURATION_MS;
      el.timeRemaining.textContent = `${(restRemaining / 1000).toFixed(1)}s`;
      showOverlay({
        badge: 'Rest interval',
        big: '10 seconds',
        text: `Trial ${trialNumber} is complete. Rest briefly, then get ready for <strong>Trial ${trialNumber + 1}</strong>.`,
        buttons: [
          { label: 'Skip rest and continue', onClick: beginNextTrial }
        ]
      });

      state.restTimerId = setInterval(() => {
        restRemaining -= 100;
        el.timeRemaining.textContent = `${Math.max(0, restRemaining / 1000).toFixed(1)}s`;
        el.overlayBig.textContent = `${Math.ceil(Math.max(0, restRemaining) / 1000)} seconds`;
        if (restRemaining <= 0) {
          beginNextTrial();
        }
      }, 100);
    }

    function animateTrial() {
      if (state.mode !== 'active' && state.mode !== 'practice') return;
      const duration = state.mode === 'practice' ? PRACTICE_DURATION_MS : TRIAL_DURATION_MS;
      const elapsed = performance.now() - state.trialStartMs;
      const remaining = Math.max(0, duration - elapsed);
      el.timeRemaining.textContent = `${(remaining / 1000).toFixed(1)}s`;
      if (remaining <= 0) {
        if (state.mode === 'practice') {
          finishPractice();
        } else {
          finishTrial();
        }
        return;
      }
      state.animationFrameId = requestAnimationFrame(animateTrial);
    }

    function beginActivePhase(durationLabel = '10 seconds') {
      hideOverlay();
      resetLiveCounters();
      setActiveTarget('right');
      state.trialStartMs = performance.now();
      state.mode = state.mode === 'practice' ? 'practice' : 'active';
      animateTrial();
      el.currentInstruction.textContent = `Move back and forth. The first required hit is on the right target. (${durationLabel})`;
    }

    function startCountdown(nextStep) {
      clearTimers();
      state.mode = 'countdown';
      state.countdownValue = 3;
      showOverlay({
        badge: 'Get set',
        big: String(state.countdownValue),
        text: 'Start from the <strong>left</strong> target. When the countdown finishes, tap the <strong>right</strong> target first.',
        buttons: []
      });
      state.countdownTimerId = setInterval(() => {
        state.countdownValue -= 1;
        if (state.countdownValue > 0) {
          el.overlayBig.textContent = String(state.countdownValue);
        } else {
          clearInterval(state.countdownTimerId);
          state.countdownTimerId = null;
          nextStep();
        }
      }, 1000);
    }

    function beginNextTrial() {
      clearTimers();
      el.skipRestBtn.classList.add('hidden');
      state.trialIndex += 1;
      const trialNumber = state.trialIndex + 1;
      state.activeConditionKey = TRIAL_SEQUENCE[state.trialIndex];
      updateConditionReadout();
      updateBoardLayout();
      setActiveTarget('right');
      el.trialCounter.textContent = `${trialNumber} / 24`;
      el.trialProgressBar.style.width = `${(trialNumber / 24) * 100}%`;
      startCountdown(() => {
        state.mode = 'active';
        beginActivePhase('10 seconds');
      });
    }

    function startOfficialExperiment() {
      clearTimers();
      state.mode = 'idle';
      state.trialIndex = -1;
      beginNextTrial();
    }

    function startPractice() {
      clearTimers();
      state.activeConditionKey = 'W2A8';
      updateConditionReadout();
      updateBoardLayout();
      state.mode = 'practice';
      el.conditionLabel.textContent = 'Practice: W2A8';
      el.widthReadout.textContent = '2 units';
      el.amplitudeReadout.textContent = '8 units';
      el.idReadout.textContent = `${formatNumber(CONDITIONS.W2A8.id, 2)} bits`;
      el.conditionTrialReadout.textContent = 'Practice';
      el.trialCounter.textContent = 'Practice';
      startCountdown(() => {
        state.mode = 'practice';
        beginActivePhase('15 seconds');
      });
    }

    function getPointerPosition(event) {
      const rect = el.taskBoard.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      };
    }

    function targetHitTest(targetEl, point) {
      const rect = targetEl.getBoundingClientRect();
      const boardRect = el.taskBoard.getBoundingClientRect();
      const left = rect.left - boardRect.left;
      const top = rect.top - boardRect.top;
      return point.x >= left && point.x <= left + rect.width && point.y >= top && point.y <= top + rect.height;
    }

    function handleBoardInteraction(event) {
      if (!(state.mode === 'active' || state.mode === 'practice')) return;
      event.preventDefault();
      const point = getPointerPosition(event);
      const expectedTarget = state.expectedSide === 'left' ? el.leftTarget : el.rightTarget;
      const wasHit = targetHitTest(expectedTarget, point);

      if (wasHit) {
        state.hits += 1;
        setActiveTarget(state.expectedSide === 'left' ? 'right' : 'left');
      } else {
        state.misses += 1;
      }
      updateLiveReadout();
    }

    function resetAll() {
      clearTimers();
      state.mode = 'idle';
      state.trialIndex = -1;
      state.trialStartMs = null;
      state.activeConditionKey = null;
      state.expectedSide = 'right';
      state.hits = 0;
      state.misses = 0;
      state.records = [];
      el.trialCounter.textContent = '0 / 24';
      el.conditionLabel.textContent = 'Not started';
      el.timeRemaining.textContent = '10.0s';
      el.widthReadout.textContent = '-';
      el.amplitudeReadout.textContent = '-';
      el.idReadout.textContent = '-';
      el.conditionTrialReadout.textContent = '-';
      el.trialProgressBar.style.width = '0%';
      setActiveTarget('right');
      updateBoardLayout();
      resetLiveCounters();
      refreshResults();
      el.skipRestBtn.classList.add('hidden');
      showOverlay({
        badge: 'Ready',
        big: '24 trials',
        text: 'Press <strong>Start official experiment</strong> when you are ready. Or try a quick practice round first.',
        buttons: [
          { label: 'Start official experiment', onClick: startOfficialExperiment },
          { label: 'Practice first', className: 'secondary', onClick: startPractice }
        ]
      });
    }

    function toCsv(rows) {
      return rows.map(row => row.map(value => {
        const stringValue = value == null ? '' : String(value);
        if (/[",\n]/.test(stringValue)) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')).join('\n');
    }

    function downloadFile(filename, content, mimeType = 'text/csv;charset=utf-8;') {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }

    function downloadTrialCsv() {
      const officialRecords = state.records.filter(r => !r.practice);
      const rows = [
        ['trial_number', 'condition', 'condition_trial_number', 'width', 'amplitude', 'id_bits', 'hits', 'misses', 'accuracy_pct', 'movement_time_s', 'duration_s', 'timestamp_iso'],
        ...officialRecords.map(r => [
          r.trialNumber,
          r.condition,
          r.conditionTrialNumber,
          r.width,
          r.amplitude,
          formatNumber(r.id, 3),
          r.hits,
          r.misses,
          (r.accuracy * 100).toFixed(2),
          formatNumber(r.movementTimeSec, 4),
          formatNumber(r.durationSec, 2),
          r.timestampIso
        ])
      ];
      downloadFile('fitts_law_trials.csv', toCsv(rows));
    }

    function downloadSummaryCsv() {
      const summaries = getConditionSummaries();
      const rows = [
        ['condition', 'width', 'amplitude', 'id_bits', 'trials_completed', 'mean_hits', 'mean_misses', 'mean_accuracy_pct', 'mean_movement_time_s', 'sd_movement_time_s'],
        ...summaries.map(s => [
          s.condition,
          s.width,
          s.amplitude,
          formatNumber(s.id, 3),
          s.trialsCompleted,
          formatNumber(s.meanHits, 3),
          formatNumber(s.meanMisses, 3),
          Number.isFinite(s.meanAccuracy) ? (s.meanAccuracy * 100).toFixed(2) : '',
          formatNumber(s.meanMovementTime, 4),
          formatNumber(s.sdMovementTime, 4)
        ])
      ];
      downloadFile('fitts_law_summary.csv', toCsv(rows));
    }

    async function toggleFullscreen() {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.warn('Fullscreen not available:', error);
      }
    }

    window.addEventListener('resize', () => {
      updateBoardLayout();
      renderPlot();
    });

    el.taskBoard.addEventListener('pointerdown', handleBoardInteraction, { passive: false });
    el.startExperimentBtn.addEventListener('click', startOfficialExperiment);
    el.practiceBtn.addEventListener('click', startPractice);
    el.resetBtn.addEventListener('click', resetAll);
    el.skipRestBtn.addEventListener('click', beginNextTrial);
    el.downloadTrialsBtn.addEventListener('click', downloadTrialCsv);
    el.downloadSummaryBtn.addEventListener('click', downloadSummaryCsv);
    el.fullscreenBtn.addEventListener('click', toggleFullscreen);

    resetAll();
  