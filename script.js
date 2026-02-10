// =====================================================
// CPU Scheduling Simulator
// Algorithms: FCFS, SJF (Non-Preemptive), Round Robin
// =====================================================

(function () {
    'use strict';

    // ===== State =====
    let selectedAlgorithm = 'fcfs';
    let processCount = 4;

    // ===== DOM References =====
    const algoTabs = document.getElementById('algo-tabs');
    const tqSection = document.getElementById('time-quantum-section');
    const tqInput = document.getElementById('time-quantum');
    const tqDec = document.getElementById('tq-dec');
    const tqInc = document.getElementById('tq-inc');
    const processTbody = document.getElementById('process-tbody');
    const addProcessBtn = document.getElementById('add-process-btn');
    const removeProcessBtn = document.getElementById('remove-process-btn');
    const calculateBtn = document.getElementById('calculate-btn');
    const resetBtn = document.getElementById('reset-btn');
    const outputSection = document.getElementById('output-section');
    const ganttContainer = document.getElementById('gantt-container');
    const resultsTbody = document.getElementById('results-tbody');
    const resultsTfoot = document.getElementById('results-tfoot');
    const metricsGrid = document.getElementById('metrics-grid');

    // ===== Algorithm Selection =====
    algoTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('.algo-tab');
        if (!tab) return;

        document.querySelectorAll('.algo-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        selectedAlgorithm = tab.dataset.algo;

        if (selectedAlgorithm === 'rr') {
            tqSection.classList.remove('hidden');
        } else {
            tqSection.classList.add('hidden');
        }
    });

    // ===== Time Quantum Controls =====
    tqDec.addEventListener('click', () => {
        let val = parseInt(tqInput.value) || 1;
        if (val > 1) tqInput.value = val - 1;
    });
    tqInc.addEventListener('click', () => {
        let val = parseInt(tqInput.value) || 1;
        tqInput.value = val + 1;
    });

    // ===== Process Management =====
    function createProcessRow(num) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="process-name">P${num}</td>
            <td><input type="number" min="0" step="1" value="0" class="arrival-input"></td>
            <td><input type="number" min="1" step="1" value="1" class="burst-input"></td>
        `;
        return tr;
    }

    addProcessBtn.addEventListener('click', () => {
        processCount++;
        processTbody.appendChild(createProcessRow(processCount));
    });

    removeProcessBtn.addEventListener('click', () => {
        if (processCount > 1) {
            processTbody.removeChild(processTbody.lastElementChild);
            processCount--;
        }
    });

    // ===== Reset =====
    resetBtn.addEventListener('click', () => {
        // Reset process table to 4 default processes
        processCount = 4;
        const defaults = [
            { at: 0, bt: 4 },
            { at: 1, bt: 3 },
            { at: 2, bt: 1 },
            { at: 3, bt: 2 },
        ];
        processTbody.innerHTML = '';
        defaults.forEach((d, i) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="process-name">P${i + 1}</td>
                <td><input type="number" min="0" step="1" value="${d.at}" class="arrival-input"></td>
                <td><input type="number" min="1" step="1" value="${d.bt}" class="burst-input"></td>
            `;
            processTbody.appendChild(tr);
        });

        // Reset algorithm
        document.querySelectorAll('.algo-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('[data-algo="fcfs"]').classList.add('active');
        selectedAlgorithm = 'fcfs';
        tqSection.classList.add('hidden');
        tqInput.value = 2;

        // Hide output
        outputSection.classList.add('hidden');
    });

    // ===== Get Input Data =====
    function getProcesses() {
        const rows = processTbody.querySelectorAll('tr');
        const processes = [];
        rows.forEach((row, i) => {
            const at = parseInt(row.querySelector('.arrival-input').value) || 0;
            let bt = parseInt(row.querySelector('.burst-input').value) || 1;
            if (bt < 1) bt = 1;
            processes.push({
                id: i,
                name: `P${i + 1}`,
                arrivalTime: at,
                burstTime: bt,
            });
        });
        return processes;
    }

    // ===== FCFS Algorithm =====
    function fcfs(processes) {
        const procs = processes.map(p => ({ ...p }));
        procs.sort((a, b) => a.arrivalTime - b.arrivalTime || a.id - b.id);

        const schedule = []; // { name, start, end, id }
        const results = new Array(processes.length);
        let currentTime = 0;

        procs.forEach(p => {
            if (currentTime < p.arrivalTime) {
                schedule.push({ name: 'Idle', start: currentTime, end: p.arrivalTime, id: -1 });
                currentTime = p.arrivalTime;
            }
            const start = currentTime;
            const end = start + p.burstTime;
            schedule.push({ name: p.name, start, end, id: p.id });

            const ct = end;
            const tat = ct - p.arrivalTime;
            const wt = tat - p.burstTime;
            const rt = start - p.arrivalTime;

            results[p.id] = {
                ...p,
                completionTime: ct,
                turnaroundTime: tat,
                waitingTime: wt,
                responseTime: rt,
            };
            currentTime = end;
        });

        return { schedule, results };
    }

    // ===== SJF (Non-Preemptive) Algorithm =====
    function sjf(processes) {
        const procs = processes.map(p => ({ ...p, done: false }));
        const n = procs.length;
        const schedule = [];
        const results = new Array(n);
        let currentTime = 0;
        let completed = 0;

        while (completed < n) {
            // Find available (arrived & not done) processes
            const available = procs.filter(p => !p.done && p.arrivalTime <= currentTime);

            if (available.length === 0) {
                // Find next arriving process
                const nextArrival = procs
                    .filter(p => !p.done)
                    .reduce((min, p) => Math.min(min, p.arrivalTime), Infinity);
                schedule.push({ name: 'Idle', start: currentTime, end: nextArrival, id: -1 });
                currentTime = nextArrival;
                continue;
            }

            // Pick shortest burst time (tie-break by arrival, then id)
            available.sort((a, b) => a.burstTime - b.burstTime || a.arrivalTime - b.arrivalTime || a.id - b.id);
            const p = available[0];

            const start = currentTime;
            const end = start + p.burstTime;
            schedule.push({ name: p.name, start, end, id: p.id });

            const ct = end;
            const tat = ct - p.arrivalTime;
            const wt = tat - p.burstTime;
            const rt = start - p.arrivalTime;

            results[p.id] = {
                ...p,
                completionTime: ct,
                turnaroundTime: tat,
                waitingTime: wt,
                responseTime: rt,
            };

            procs[p.id].done = true;
            currentTime = end;
            completed++;
        }

        return { schedule, results };
    }

    // ===== Round Robin Algorithm =====
    function roundRobin(processes, timeQuantum) {
        const n = processes.length;
        const procs = processes.map(p => ({ ...p }));
        procs.sort((a, b) => a.arrivalTime - b.arrivalTime || a.id - b.id);

        const remaining = new Array(n);
        const firstResponse = new Array(n).fill(-1);
        const completionTime = new Array(n).fill(0);

        // Map sorted index back to original id
        const sortedIds = procs.map(p => p.id);
        for (let i = 0; i < n; i++) {
            remaining[i] = procs[i].burstTime;
        }

        const schedule = [];
        const queue = []; // indices into procs array
        let currentTime = 0;
        let completed = 0;
        let nextArrivalIdx = 0;

        // Add processes arriving at time 0
        while (nextArrivalIdx < n && procs[nextArrivalIdx].arrivalTime <= currentTime) {
            queue.push(nextArrivalIdx);
            nextArrivalIdx++;
        }

        while (completed < n) {
            if (queue.length === 0) {
                // Jump to next arrival
                if (nextArrivalIdx < n) {
                    const idleEnd = procs[nextArrivalIdx].arrivalTime;
                    schedule.push({ name: 'Idle', start: currentTime, end: idleEnd, id: -1 });
                    currentTime = idleEnd;
                    while (nextArrivalIdx < n && procs[nextArrivalIdx].arrivalTime <= currentTime) {
                        queue.push(nextArrivalIdx);
                        nextArrivalIdx++;
                    }
                } else {
                    break;
                }
                continue;
            }

            const idx = queue.shift();
            const execTime = Math.min(remaining[idx], timeQuantum);
            const start = currentTime;
            const end = start + execTime;

            if (firstResponse[idx] === -1) {
                firstResponse[idx] = start;
            }

            schedule.push({ name: procs[idx].name, start, end, id: procs[idx].id });
            remaining[idx] -= execTime;
            currentTime = end;

            // Add newly arrived processes first
            while (nextArrivalIdx < n && procs[nextArrivalIdx].arrivalTime <= currentTime) {
                queue.push(nextArrivalIdx);
                nextArrivalIdx++;
            }

            if (remaining[idx] > 0) {
                queue.push(idx); // Re-add to queue
            } else {
                completionTime[idx] = currentTime;
                completed++;
            }
        }

        // Build results
        const results = new Array(n);
        for (let i = 0; i < n; i++) {
            const origId = procs[i].id;
            const ct = completionTime[i];
            const tat = ct - procs[i].arrivalTime;
            const wt = tat - procs[i].burstTime;
            const rt = firstResponse[i] - procs[i].arrivalTime;
            results[origId] = {
                ...procs[i],
                completionTime: ct,
                turnaroundTime: tat,
                waitingTime: wt,
                responseTime: rt,
            };
        }

        // Merge consecutive same-process blocks
        const mergedSchedule = [];
        for (const block of schedule) {
            if (mergedSchedule.length > 0 && mergedSchedule[mergedSchedule.length - 1].id === block.id) {
                mergedSchedule[mergedSchedule.length - 1].end = block.end;
            } else {
                mergedSchedule.push({ ...block });
            }
        }

        return { schedule: mergedSchedule, results };
    }

    // ===== Render Gantt Chart =====
    function renderGanttChart(schedule) {
        ganttContainer.innerHTML = '';

        if (schedule.length === 0) return;

        const totalTime = schedule[schedule.length - 1].end;
        const minBarWidth = 44;
        // Scale so total chart is at least reasonable
        const pixelsPerUnit = Math.max(minBarWidth, Math.min(80, 600 / totalTime));

        const chartDiv = document.createElement('div');
        chartDiv.className = 'gantt-chart';

        schedule.forEach((block, idx) => {
            const duration = block.end - block.start;
            const width = Math.max(minBarWidth, duration * pixelsPerUnit);

            const blockDiv = document.createElement('div');
            blockDiv.className = 'gantt-block';

            const bar = document.createElement('div');
            bar.className = 'gantt-bar';
            bar.style.width = width + 'px';

            if (block.id === -1) {
                bar.classList.add('gantt-idle');
                bar.textContent = 'Idle';
            } else {
                bar.classList.add(`gantt-color-${block.id % 10}`);
                bar.textContent = block.name;
            }

            // Time label (start time)
            const timeLabel = document.createElement('div');
            timeLabel.className = 'gantt-time';
            timeLabel.style.width = width + 'px';
            timeLabel.textContent = block.start;

            blockDiv.appendChild(bar);
            blockDiv.appendChild(timeLabel);

            // Last block: show end time too
            if (idx === schedule.length - 1) {
                const endLabel = document.createElement('div');
                endLabel.className = 'gantt-time-end';
                endLabel.textContent = block.end;
                blockDiv.appendChild(endLabel);
                blockDiv.style.position = 'relative';
            }

            chartDiv.appendChild(blockDiv);
        });

        // Add padding for the end label
        const wrapDiv = document.createElement('div');
        wrapDiv.style.paddingBottom = '24px';
        wrapDiv.appendChild(chartDiv);
        ganttContainer.appendChild(wrapDiv);
    }

    // ===== Render Results Table =====
    function renderResults(processes, results) {
        resultsTbody.innerHTML = '';
        resultsTfoot.innerHTML = '';

        let sumCT = 0, sumTAT = 0, sumWT = 0, sumRT = 0;
        const n = results.length;

        results.forEach((r, i) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="process-name">${r.name}</td>
                <td>${r.arrivalTime}</td>
                <td>${r.burstTime}</td>
                <td>${r.completionTime}</td>
                <td>${r.turnaroundTime}</td>
                <td>${r.waitingTime}</td>
                <td>${r.responseTime}</td>
            `;
            // Add staggered animation
            tr.style.animation = `fade-up 0.3s ease ${i * 0.05}s both`;
            resultsTbody.appendChild(tr);

            sumCT += r.completionTime;
            sumTAT += r.turnaroundTime;
            sumWT += r.waitingTime;
            sumRT += r.responseTime;
        });

        // Averages row
        const avgRow = document.createElement('tr');
        avgRow.innerHTML = `
            <td colspan="3">Average</td>
            <td>${(sumCT / n).toFixed(2)}</td>
            <td>${(sumTAT / n).toFixed(2)}</td>
            <td>${(sumWT / n).toFixed(2)}</td>
            <td>${(sumRT / n).toFixed(2)}</td>
        `;
        resultsTfoot.appendChild(avgRow);

        // Metrics cards
        renderMetrics(n, sumCT, sumTAT, sumWT, sumRT, results);
    }

    // ===== Render Metrics =====
    function renderMetrics(n, sumCT, sumTAT, sumWT, sumRT, results) {
        metricsGrid.innerHTML = '';

        const totalBurst = results.reduce((s, r) => s + r.burstTime, 0);
        const maxCT = Math.max(...results.map(r => r.completionTime));
        const cpuUtil = ((totalBurst / maxCT) * 100).toFixed(1);
        const throughput = (n / maxCT).toFixed(3);

        const metrics = [
            { label: 'Avg Turnaround', value: (sumTAT / n).toFixed(2) },
            { label: 'Avg Waiting', value: (sumWT / n).toFixed(2) },
            { label: 'Avg Response', value: (sumRT / n).toFixed(2) },
            { label: 'Avg Completion', value: (sumCT / n).toFixed(2) },
            { label: 'CPU Utilization', value: cpuUtil + '%' },
            { label: 'Throughput', value: throughput },
        ];

        metrics.forEach(m => {
            const card = document.createElement('div');
            card.className = 'metric-card';
            card.innerHTML = `
                <div class="metric-value">${m.value}</div>
                <div class="metric-label">${m.label}</div>
            `;
            metricsGrid.appendChild(card);
        });
    }

    // ===== Calculate Button =====
    calculateBtn.addEventListener('click', () => {
        const processes = getProcesses();
        if (processes.length === 0) return;

        let result;
        const algoNames = {
            fcfs: 'First Come First Serve (FCFS)',
            sjf: 'Shortest Job First (SJF)',
            rr: 'Round Robin (RR)',
        };

        switch (selectedAlgorithm) {
            case 'fcfs':
                result = fcfs(processes);
                break;
            case 'sjf':
                result = sjf(processes);
                break;
            case 'rr':
                const tq = parseInt(tqInput.value) || 2;
                result = roundRobin(processes, tq);
                break;
            default:
                result = fcfs(processes);
        }

        // Show output
        outputSection.classList.remove('hidden');

        // Render
        renderGanttChart(result.schedule);
        renderResults(processes, result.results);

        // Scroll to output
        setTimeout(() => {
            outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    });

    // ===== Input Validation =====
    document.addEventListener('change', (e) => {
        if (e.target.classList.contains('arrival-input')) {
            let val = parseInt(e.target.value);
            if (isNaN(val) || val < 0) e.target.value = 0;
            else e.target.value = val;
        }
        if (e.target.classList.contains('burst-input')) {
            let val = parseInt(e.target.value);
            if (isNaN(val) || val < 1) e.target.value = 1;
            else e.target.value = val;
        }
    });

})();