/* SCHEDULE ALGO */
const items = [
    { abbrev: "FCFS",  definition: "First Come, First Serve"},
    { abbrev: "SJF", definition: "Shortest Job First"},
    { abbrev: "SRT", definition: "Shortest Remaining Time"},
    { abbrev: "RR", definition: "Round Robin"},
    { abbrev: "PS(P)", definition: "Priority Scheduling (Preemptive)"},
    { abbrev: "PS(NP)", definition: "Priority Scheduling (Non-preemptive)"},
    { abbrev: "PS(RR)", definition: "Priority Scheduling (Round Robin)" },
  ];

document.addEventListener("DOMContentLoaded", () => {  
  const page = document.body.dataset.page;

  if (page === "index") {
      let current = 0, animating = false;
      const stage = document.getElementById("stage");

      const panels = items.map((item, i) => {
        const el = document.createElement("div");
        el.className = "panel" + (i === 0 ? " active" : "");
        el.innerHTML = `
          <div class="abbrev-box">${item.abbrev}</div>
          <div class="def-box">${item.definition}</div>
        `;
        stage.insertBefore(el, stage.firstChild);
        return el;
      });

      function go(dir) {
        if (animating) return;
        animating = true;
        const prev = current;
        current = (current + dir + items.length) % items.length;
        const exitClass = dir === 1 ? "exit-left" : "exit-right";
        panels[prev].classList.remove("active");
        panels[prev].classList.add(exitClass);
        panels[current].style.transform = dir === 1 ? "translateX(60px)" : "translateX(-60px)";
        panels[current].style.opacity = "0";
        panels[current].classList.add("active");
        requestAnimationFrame(() => requestAnimationFrame(() => {
          panels[current].style.transform = "";
          panels[current].style.opacity = "";
        }));
        setTimeout(() => { panels[prev].classList.remove(exitClass); animating = false; }, 240);
      }

      document.getElementById("prev-btn").addEventListener("click", () => go(-1));
      document.getElementById("next-btn").addEventListener("click", () => go(1));
      document.addEventListener("keydown", e => {
        if (e.key === "ArrowLeft")  go(-1);
        if (e.key === "ArrowRight") go(1);
      });

      document.getElementById("select-btn").addEventListener("click", () => {
        localStorage.setItem("selectedAlgo", JSON.stringify(items[current]));
        window.location.href = "process.html";
      });
  }
/* END OF SCHEDULE ALGO */

/* NUMBER OF PROCESSES */
  if (page === "process") {
    const raw = localStorage.getItem("selectedAlgo");
    if (!raw) { window.location.href = "index.html"; return; }

    const algo = JSON.parse(raw);
    document.getElementById("picked-abbrev").textContent = algo.abbrev;
    document.getElementById("picked-def").textContent    = algo.definition;

    document.getElementById("confirm-btn").addEventListener("click", () => {
      const val = parseInt(document.getElementById("proc-input").value);
      const inp = document.getElementById("proc-input");
      if (!val || val < 3 || val > 20) {
        inp.classList.add("error");
        setTimeout(() => inp.classList.remove("error"), 600);
        return;
      }
      localStorage.setItem("processCount", val);
      window.location.href = "options.html";
    });
  }
/* END OF NUMBER OF PROCESSES */

/* INPUT OPTIONS */
if (page === "inputs") {
  const raw   = localStorage.getItem("selectedAlgo");
  const count = parseInt(localStorage.getItem("processCount"));
  if (!raw || !count) { window.location.href = "index.html"; return; }

  const algo = JSON.parse(raw);
  const n    = count;

  const NO_PRIORITY = ["FCFS", "SJF", "SRT", "RR"];
  const HAS_QUANTUM = ["RR", "PS(RR)"];
  const disablePriority = NO_PRIORITY.includes(algo.abbrev);
  const enableQuantum   = HAS_QUANTUM.includes(algo.abbrev);

  const collected = {
    burstTimes:   [],
    arrivalTimes: [],
    priorities:   [],
    processIds:   [],
    timeQuantum:  null,
  };

  const burstInput    = document.getElementById("burst-input");
  const burstAdd      = document.getElementById("burst-add");
  const arrivalInput  = document.getElementById("arrival-input");
  const arrivalAdd    = document.getElementById("arrival-add");
  const priorityInput = document.getElementById("priority-input");
  const priorityAdd   = document.getElementById("priority-add");
  const procIdInput   = document.getElementById("procid-input");
  const quantumInput  = document.getElementById("quantum-input");
  const enterBtn      = document.getElementById("enter-btn");

  function setPlaceholder(input, idx) {
    input.placeholder = "Enter value for Process " + (idx);
  }

  function lockRow(input, btn) {
    input.disabled = true;
    input.classList.remove("error");
    input.classList.add("done");
    if (btn) {
      btn.disabled = true;
      btn.classList.add("done");
      btn.textContent = "✓";
    }
  }

  function unlockRow(input, btn) {
    input.disabled = false;
    input.classList.remove("done");
    if (btn) {
      btn.disabled = false;
      btn.classList.remove("done");
      btn.textContent = "Add →";
    }
    input.focus();
  }

  function flash(el) {
    el.classList.add("error");
    setTimeout(() => el.classList.remove("error"), 600);
  }

  function checkAllDone() {
    const burstDone    = collected.burstTimes.length === n;
    const arrivalDone  = collected.arrivalTimes.length === n;
    const priorityDone = disablePriority || collected.priorities.length === n;
    const procIdDone   = collected.processIds.length === n;
    const quantumDone  = !enableQuantum || collected.timeQuantum !== null;

    if (burstDone && arrivalDone && priorityDone && procIdDone && quantumDone) {
      enterBtn.disabled = false;
      enterBtn.classList.add("ready");
    }
  }


  let burstIdx = 0;
  setPlaceholder(burstInput, 0);

  function handleBurst() {
    const val = parseInt(burstInput.value);
    if (isNaN(val) || val < 1) { flash(burstInput); return; }

    collected.burstTimes.push(val);
    burstInput.value = "";
    burstIdx++;

    if (burstIdx >= n) {
      lockRow(burstInput, burstAdd);

      const maxBurst = Math.max(...collected.burstTimes);
      quantumInput.max = maxBurst;

      if (enableQuantum) {
        quantumInput.placeholder = "(1-" + maxBurst + ")";
      } else {
        quantumInput.placeholder = "";
      }

      unlockRow(arrivalInput, arrivalAdd);
      setPlaceholder(arrivalInput, 0);
    } else {
      setPlaceholder(burstInput, burstIdx);
    }
  }

  burstAdd.addEventListener("click", handleBurst);
  burstInput.addEventListener("keydown", e => { if (e.key === "Enter") handleBurst(); });


  let arrivalIdx = 0;

    function handleArrival() {
      const val = parseInt(arrivalInput.value);
      const totalBurst = collected.burstTimes.reduce((a, b) => a + b, 0);

      if (isNaN(val) || val < 0 || val > totalBurst) { flash(arrivalInput); return; }

      collected.arrivalTimes.push(val);
      arrivalInput.value = "";
      arrivalIdx++;

      if (arrivalIdx >= n) {
        lockRow(arrivalInput, arrivalAdd);
        if (disablePriority) {
          collected.priorities = Array(n).fill(0);
          unlockProcIdAndQuantum();
        } else {
          unlockRow(priorityInput, priorityAdd);
          priorityInput.min = 1;
          priorityInput.max = n;
          setPlaceholder(priorityInput, 0);
        }
      } else {
        setPlaceholder(arrivalInput, arrivalIdx);
      }
    }

  arrivalAdd.addEventListener("click", handleArrival);
  arrivalInput.addEventListener("keydown", e => { if (e.key === "Enter") handleArrival(); });

  
  let priorityIdx = 0;

  function handlePriority() {
    const val = parseInt(priorityInput.value);
    if (isNaN(val) || val < 1 || val > n) { flash(priorityInput); return; }

    collected.priorities.push(val);
    priorityInput.value = "";
    priorityIdx++;

    if (priorityIdx >= n) {
      lockRow(priorityInput, priorityAdd);
      unlockProcIdAndQuantum();
    } else {
      setPlaceholder(priorityInput, priorityIdx);
    }
  }

  priorityAdd.addEventListener("click", handlePriority);
  priorityInput.addEventListener("keydown", e => { if (e.key === "Enter") handlePriority(); });


  function unlockProcIdAndQuantum() {
    procIdInput.disabled = false;
    procIdInput.classList.remove("done");
    procIdInput.value = "";
    procIdInput.placeholder = "A-Z";
    procIdInput.maxLength = 1;
    procIdInput.focus();

    if (enableQuantum) {
      quantumInput.disabled = false;
      quantumInput.classList.remove("done");
    }
  }


  function handleProcId() {
    if (procIdInput.disabled) return;
    const val = procIdInput.value.trim().toUpperCase();

    if (!/^[A-Z]$/.test(val)) { flash(procIdInput); return; }
    const ids = Array.from({ length: n }, (_, i) => val + (i));
    collected.processIds = ids;

    lockRow(procIdInput, null);
    procIdInput.value = ids.join(", ");  
    checkAllDone();
  }

  procIdInput.addEventListener("keydown", e => { if (e.key === "Enter") handleProcId(); });
  procIdInput.addEventListener("blur", () => {
    if (collected.processIds.length === 0 && procIdInput.value.trim() !== "") handleProcId();
  });


  if (enableQuantum) {
    function handleQuantum() {
      const max = parseInt(quantumInput.max) || 99;
      const val = parseInt(quantumInput.value);
      if (isNaN(val) || val < 1 || val > max) { flash(quantumInput); return; }
      collected.timeQuantum = val;
      lockRow(quantumInput, null);
      checkAllDone();
    }
    quantumInput.addEventListener("keydown", e => { if (e.key === "Enter") handleQuantum(); });
    quantumInput.addEventListener("blur", () => {
      if (collected.timeQuantum === null && quantumInput.value.trim() !== "") handleQuantum();
    });
  }

  enterBtn.addEventListener("click", () => {
    if (!enterBtn.classList.contains("ready")) return;
    localStorage.setItem("processInputs", JSON.stringify(collected));
    window.location.href = "result.html";
  });
}
/* END OF PROCESS OPTIONS */

/* CPU SCHEDULE RESULT */
  if (page === "result") {
    const raw    = localStorage.getItem("selectedAlgo");
    const count  = localStorage.getItem("processCount");
    const inputs = localStorage.getItem("processInputs");
    if (!raw || !count || !inputs) { window.location.href = "index.html"; return; }

    const algo   = JSON.parse(raw);
    const n      = parseInt(count);
    const data   = JSON.parse(inputs);

    const processes = Array.from({ length: n }, (_, i) => ({
      id:       data.processIds[i] || ("P" + (i + 1)),
      burst:    data.burstTimes[i],
      arrival:  data.arrivalTimes[i],
      priority: data.priorities[i] || null,
    }));

    const quantum = data.timeQuantum || 1;


    function fcfs(procs) {
      const sorted = [...procs].sort((a, b) => a.arrival - b.arrival);
      const gantt = [];
      let time = 0;
      const result = sorted.map(p => {
        if (time < p.arrival) time = p.arrival;
        const start = time;
        time += p.burst;
        gantt.push({ id: p.id, start, end: time });
        return { ...p, completion: time, tat: time - p.arrival, wt: time - p.arrival - p.burst };
      });
      return { result, gantt };
    }


    function sjf(procs) {
      const done = new Array(n).fill(false);
      const result = new Array(n);
      const gantt = [];
      let time = 0, completed = 0;
      while (completed < n) {
        let idx = -1;
        for (let i = 0; i < n; i++) {
          if (!done[i] && procs[i].arrival <= time) {
            if (idx === -1 || procs[i].burst < procs[idx].burst) idx = i;
          }
        }
        if (idx === -1) { time++; continue; }
        const p = procs[idx];
        const start = time;
        time += p.burst;
        gantt.push({ id: p.id, start, end: time });
        result[idx] = { ...p, completion: time, tat: time - p.arrival, wt: time - p.arrival - p.burst };
        done[idx] = true;
        completed++;
      }
      return { result, gantt };
    }


    function srt(procs) {
      const remaining = procs.map(p => p.burst);
      const done = new Array(n).fill(false);
      const completion = new Array(n).fill(0);
      const gantt = [];
      let time = 0, completed = 0;
      let prev = -1;

      while (completed < n) {
        let idx = -1;
        for (let i = 0; i < n; i++) {
          if (!done[i] && procs[i].arrival <= time && remaining[i] > 0) {
            if (idx === -1 || remaining[i] < remaining[idx]) idx = i;
          }
        }
        if (idx === -1) { time++; prev = -1; continue; }

        if (prev !== idx) {
          if (gantt.length && gantt[gantt.length - 1].end === time && gantt[gantt.length - 1].id === procs[idx].id) {
          } else {
            gantt.push({ id: procs[idx].id, start: time, end: time + 1 });
          }
          prev = idx;
        } else {
          gantt[gantt.length - 1].end = time + 1;
        }

        remaining[idx]--;
        time++;
        if (remaining[idx] === 0) {
          done[idx] = true;
          completion[idx] = time;
          completed++;
        }
      }

      const result = procs.map((p, i) => ({
        ...p,
        completion: completion[i],
        tat: completion[i] - p.arrival,
        wt:  completion[i] - p.arrival - p.burst,
      }));

      const merged = [];
      for (const block of gantt) {
        if (merged.length && merged[merged.length - 1].id === block.id) {
          merged[merged.length - 1].end = block.end;
        } else {
          merged.push({ ...block });
        }
      }

      return { result, gantt: merged };
    }


    function rr(procs, q) {
      const m = procs.length;
      if (m === 0) return { result: [], gantt: [] };

      const processes = procs.map((p, i) => ({ ...p, origIdx: i }));
      processes.sort((a, b) =>
        a.arrival !== b.arrival ? a.arrival - b.arrival : a.origIdx - b.origIdx
      );

      const remaining = processes.map(p => p.burst);
      const completion = new Array(m).fill(0);
      const gantt = [];
      let completed = 0;
      let time = Math.min(...processes.map(p => p.arrival));
      let cursor = 0;

      while (completed < m) {
        const idx = cursor % m;
        cursor++;

        if (remaining[idx] === 0) continue;

        if (time < processes[idx].arrival) {
          time = processes[idx].arrival;
        }

        const exec = Math.min(q, remaining[idx]);
        const start = time;
        time += exec;
        remaining[idx] -= exec;
        gantt.push({ id: processes[idx].id, start, end: time });

        if (remaining[idx] === 0) {
          completion[idx] = time;
          completed++;
        }
      }

      const result = procs.map((p, origIdx) => {
        const sortedIdx = processes.findIndex(sp => sp.origIdx === origIdx);
        const ct = completion[sortedIdx];
        return {
          ...p,
          completion: ct,
          tat: ct - p.arrival,
          wt: ct - p.arrival - p.burst,
        };
      });

      return { result, gantt };
    }


    function priorityNonPreemptive(procs) {
      const done = new Array(n).fill(false);
      const result = new Array(n);
      const gantt = [];
      let time = 0, completed = 0;

      while (completed < n) {
        let idx = -1;
        for (let i = 0; i < n; i++) {
          if (!done[i] && procs[i].arrival <= time) {
            if (idx === -1 || procs[i].priority < procs[idx].priority) idx = i;
          }
        }
        if (idx === -1) { time++; continue; }

        const p = procs[idx];
        const start = time;
        time += p.burst;
        gantt.push({ id: p.id, start, end: time });
        result[idx] = {
          ...p,
          completion: time,
          tat: time - p.arrival,
          wt:  time - p.arrival - p.burst,
        };
        done[idx] = true;
        completed++;
      }
      return { result, gantt };
    }


    function priorityPreemptive(procs) {
      const remaining = procs.map(p => p.burst);
      const done      = new Array(n).fill(false);
      const completion= new Array(n).fill(0);
      const gantt     = [];
      let time = 0, completed = 0, prev = -1;

      while (completed < n) {
        let idx = -1;
        for (let i = 0; i < n; i++) {
          if (!done[i] && procs[i].arrival <= time && remaining[i] > 0) {
            if (idx === -1 || procs[i].priority < procs[idx].priority) idx = i;
          }
        }
        if (idx === -1) { time++; prev = -1; continue; }

        if (prev === idx && gantt.length > 0) {
          gantt[gantt.length - 1].end = time + 1;
        } else {
          gantt.push({ id: procs[idx].id, start: time, end: time + 1 });
        }

        remaining[idx]--;
        time++;
        prev = idx;

        if (remaining[idx] === 0) {
          done[idx]       = true;
          completion[idx] = time;
          completed++;
        }
      }

      const merged = [];
      for (const block of gantt) {
        if (merged.length && merged[merged.length - 1].id === block.id) {
          merged[merged.length - 1].end = block.end;
        } else {
          merged.push({ ...block });
        }
      }

      const result = procs.map((p, i) => ({
        ...p,
        completion: completion[i],
        tat: completion[i] - p.arrival,
        wt:  completion[i] - p.arrival - p.burst,
      }));
      return { result, gantt: merged };
    }


    function priorityRR(procs, q) {
      const m = procs.length;
      if (m === 0) return { result: [], gantt: [] };

      const quantum = Math.max(1, Number(q) || 1);
      const processes = procs.map((p, i) => ({ ...p, origIdx: i }));
      processes.sort((a, b) =>
        a.arrival !== b.arrival ? a.arrival - b.arrival : a.origIdx - b.origIdx
      );

      const remaining = processes.map(p => p.burst);
      const completion = new Array(m).fill(0);
      /** Index has been admitted to its priority queue at least once (or is currently running). */
      const admitted = new Array(m).fill(false);
      const queuesByPriority = new Map();
      const gantt = [];

      let completed = 0;
      let time = Math.min(...processes.map(p => p.arrival));

      function prioOf(idx) {
        return processes[idx].priority ?? 0;
      }

      /** Same semantics as Array.sort: negative if aIdx precedes bIdx (earlier arrival wins). */
      function arrivalTie(aIdx, bIdx) {
        const a = processes[aIdx], b = processes[bIdx];
        if (a.arrival !== b.arrival) return a.arrival - b.arrival;
        return a.origIdx - b.origIdx;
      }

      function ensureQueue(pr) {
        if (!queuesByPriority.has(pr)) queuesByPriority.set(pr, []);
        return queuesByPriority.get(pr);
      }

      /** First time ready: order by arrival (then origIdx). After a quantum, callers use push (RR tail). */
      function insertByArrival(queue, idx) {
        let k = 0;
        while (k < queue.length && arrivalTie(queue[k], idx) <= 0) k++;
        queue.splice(k, 0, idx);
      }

      function admitArrivals(upToTime) {
        for (let i = 0; i < m; i++) {
          if (admitted[i] || remaining[i] <= 0) continue;
          if (processes[i].arrival <= upToTime) {
            const pr = prioOf(i);
            insertByArrival(ensureQueue(pr), i);
            admitted[i] = true;
          }
        }
      }

      function smallestNonEmptyPriority() {
        let best = null;
        for (const [pr, queue] of queuesByPriority.entries()) {
          if (queue.length > 0 && (best === null || pr < best)) best = pr;
        }
        return best;
      }

      /** Next time in (from, until) when a not-yet-admitted job arrives with priority strictly higher than levelPr. */
      function nextHigherPriorityArrival(from, until, levelPr) {
        let t = null;
        for (let j = 0; j < m; j++) {
          if (admitted[j] || remaining[j] <= 0) continue;
          const aj = processes[j].arrival;
          if (aj <= from || aj >= until) continue;
          if (prioOf(j) < levelPr) t = t === null ? aj : Math.min(t, aj);
        }
        return t;
      }

      function nextFutureArrival(from) {
        let t = null;
        for (let j = 0; j < m; j++) {
          if (admitted[j] || remaining[j] <= 0) continue;
          const aj = processes[j].arrival;
          if (aj > from) t = t === null ? aj : Math.min(t, aj);
        }
        return t;
      }

      while (completed < m) {
        admitArrivals(time);

        let levelPr = smallestNonEmptyPriority();
        if (levelPr === null) {
          const jump = nextFutureArrival(time);
          if (jump === null) break;
          time = jump;
          continue;
        }

        const queue = queuesByPriority.get(levelPr);
        const idx = queue.shift();

        const start = time;
        const maxRun = Math.min(quantum, remaining[idx]);
        const naiveEnd = time + maxRun;
        const preemptAt = nextHigherPriorityArrival(time, naiveEnd, levelPr);
        const end = preemptAt === null ? naiveEnd : preemptAt;
        const run = end - time;

        time = end;
        remaining[idx] -= run;
        gantt.push({ id: processes[idx].id, start, end: time });

        admitArrivals(time);

        if (remaining[idx] > 0) {
          ensureQueue(levelPr).push(idx);
        } else {
          completion[idx] = time;
          completed++;
        }
      }

      const sortedIndexByOrig = new Array(m);
      for (let i = 0; i < m; i++) sortedIndexByOrig[processes[i].origIdx] = i;

      const result = procs.map((p, origIdx) => {
        const si = sortedIndexByOrig[origIdx];
        const ct = completion[si];
        return {
          ...p,
          completion: ct,
          tat: ct - p.arrival,
          wt: ct - p.arrival - p.burst,
        };
      });

      return { result, gantt };
    }

   
    let output;
    switch (algo.abbrev) {
      case "FCFS": output = fcfs(processes);                      break;
      case "SJF":  output = sjf(processes);                       break;
      case "SRT": output = srt(processes);                      break;
      case "RR":   output = rr(processes, quantum);               break;
      case "PS(NP)": output = priorityNonPreemptive(processes);     break;
      case "PS(P)":  output = priorityPreemptive(processes);        break;
      case "PS(RR)": output = priorityRR(processes, quantum);       break;
      default:     output = fcfs(processes);
    }

    const { result, gantt } = output;

    document.getElementById("res-title").textContent =
      algo.abbrev + " Scheduling Result";
    document.getElementById("res-subtitle").textContent =
      "Dataset: " + n + " processes" +
      (data.timeQuantum ? ", " + algo.abbrev + " quantum = " + quantum : "");

    const BLOCKS_PER_ROW = 20;
    const ganttWrapper   = document.getElementById("gantt-scroll-wrapper");

    for (let i = 0; i < gantt.length; i += BLOCKS_PER_ROW) {
      const rowBlocks = gantt.slice(i, i + BLOCKS_PER_ROW);

      const row = document.createElement("div");
      row.className = "gantt-row";

      rowBlocks.forEach(block => {
        const div = document.createElement("div");
        div.className = "gantt-block";
        div.innerHTML = `
          <span class="gantt-block-label">${block.id}</span>
          <span class="gantt-block-time">${block.start}-${block.end}</span>
        `;
        row.appendChild(div);
      });

      ganttWrapper.appendChild(row);
    }

    const tbody = document.getElementById("metrics-body");
    result.forEach(p => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${p.id}</td>
        <td>${p.burst}</td>
        <td>${p.arrival}</td>
        <td>${p.priority ?? 0}</td>
        <td>${p.completion}</td>
        <td>${p.wt}</td>
        <td>${p.tat}</td>
      `;
      tbody.appendChild(tr);
    });

    const total  = result.length;
    const avgWT  = (result.reduce((s, p) => s + p.wt,  0) / total).toFixed(2);
    const avgTAT = (result.reduce((s, p) => s + p.tat, 0) / total).toFixed(2);
    document.getElementById("avg-wt").innerHTML  =
      "Average Waiting Time: <strong>" + avgWT + "</strong>";
    document.getElementById("avg-tat").innerHTML =
      "Average Turnaround Time: <strong>" + avgTAT + "</strong>";

    document.getElementById("reset-btn").addEventListener("click", () => {
      localStorage.removeItem("selectedAlgo");
      localStorage.removeItem("processCount");
      localStorage.removeItem("processInputs");
      window.location.href = "index.html";
    });
    window.addEventListener("beforeunload", () => {
    });
  }
});

/* END OF CPU SCHEDULE RESULT */
