"use strict";

/* Comeback Mode — prototype logic.
   Demo data stands in for Hevy API responses:
   - workouts: last workout date + pre-break working weights
   - routines: the user's usual split
   The ramp rules are deliberately transparent so judges/users can see
   exactly why each number was chosen. */

const DEMO_SPLITS = {
  upperLower: {
    label: "Upper A",
    exercises: [
      { name: "Bench Press (Barbell)", sets: 4, reps: 6, weightKg: 80 },
      { name: "Bent Over Row (Barbell)", sets: 4, reps: 8, weightKg: 70 },
      { name: "Overhead Press (Barbell)", sets: 3, reps: 8, weightKg: 45 },
      { name: "Lat Pulldown (Cable)", sets: 3, reps: 10, weightKg: 60 },
      { name: "Incline Curl (Dumbbell)", sets: 3, reps: 12, weightKg: 14 },
    ],
  },
  ppl: {
    label: "Push A",
    exercises: [
      { name: "Bench Press (Barbell)", sets: 4, reps: 6, weightKg: 80 },
      { name: "Incline Bench Press (Dumbbell)", sets: 3, reps: 10, weightKg: 30 },
      { name: "Overhead Press (Barbell)", sets: 3, reps: 8, weightKg: 45 },
      { name: "Lateral Raise (Dumbbell)", sets: 3, reps: 15, weightKg: 10 },
      { name: "Triceps Pushdown (Cable)", sets: 3, reps: 12, weightKg: 32.5 },
    ],
  },
  fullBody: {
    label: "Full Body A",
    exercises: [
      { name: "Squat (Barbell)", sets: 4, reps: 5, weightKg: 110 },
      { name: "Bench Press (Barbell)", sets: 3, reps: 6, weightKg: 80 },
      { name: "Romanian Deadlift (Barbell)", sets: 3, reps: 8, weightKg: 100 },
      { name: "Lat Pulldown (Cable)", sets: 3, reps: 10, weightKg: 60 },
      { name: "Plank", sets: 3, reps: 45, weightKg: 0, timed: true },
    ],
  },
};

/* Ramp tiers by break length. load/volume are fractions of pre-break
   working weight / set count for week 1; each following week steps up. */
function rampFor(days, reason) {
  let tier;
  if (days <= 7)       tier = { weeks: [0.90],               volume: 0.80, label: "a short break" };
  else if (days <= 14) tier = { weeks: [0.80, 0.90],         volume: 0.70, label: "about two weeks away" };
  else if (days <= 28) tier = { weeks: [0.70, 0.80, 0.90],   volume: 0.60, label: "three to four weeks away" };
  else if (days <= 56) tier = { weeks: [0.60, 0.70, 0.80, 0.90], volume: 0.50, label: "one to two months away" };
  else                 tier = { weeks: [0.50, 0.60, 0.70, 0.80, 0.90], volume: 0.50, label: "a long break" };

  // Returning from illness: start a little more conservatively.
  if (reason === "illness") {
    tier = { ...tier, weeks: tier.weeks.map((w, i) => (i === 0 ? Math.max(0.4, w - 0.05) : w)) };
  }
  return tier;
}

function roundToIncrement(kg, units) {
  if (kg <= 0) return 0;
  if (units === "lb") {
    const lb = kg * 2.20462;
    return Math.round(lb / 5) * 5; // nearest 5 lb
  }
  return Math.round(kg / 2.5) * 2.5; // nearest 2.5 kg
}

function fmtWeight(kg, units) {
  if (kg <= 0) return "bodyweight";
  const v = roundToIncrement(kg, units);
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ${units}`;
}

function comebackSets(sets, volume) {
  return Math.max(2, Math.round(sets * volume));
}

const $ = (id) => document.getElementById(id);
let currentPlan = null;
/* User-edited pre-break weights, in kg, keyed "split:index".
   Lets anyone try Comeback Mode with their own numbers before
   Hevy OAuth is wired up — and lets a shared link carry a plan. */
const weightOverrides = {};

function effectiveWeightKg(splitKey, idx, ex) {
  const v = weightOverrides[`${splitKey}:${idx}`];
  return typeof v === "number" && v > 0 ? v : ex.weightKg;
}
function displayWeight(kg, units) {
  if (kg <= 0) return 0;
  if (units === "lb") {
    const lb = kg * 2.20462;
    const nearest5 = Math.round(lb / 5) * 5;
    return Math.abs(lb - nearest5) < 2 ? nearest5 : Math.round(lb * 10) / 10;
  }
  return Math.round(kg * 10) / 10;
}
function toKg(value, units) {
  return units === "lb" ? value / 2.20462 : value;
}

function render() {
  const days = Number($("days").value);
  const reason = $("reason").value;
  const units = $("units").value;
  const splitKey = $("split").value;
  const split = DEMO_SPLITS[splitKey];
  const ramp = rampFor(days, reason);

  $("daysLabel").textContent = `${days} day${days === 1 ? "" : "s"}`;

  const firstPct = Math.round(ramp.weeks[0] * 100);
  $("verdict").innerHTML =
    `After <strong>${ramp.label}</strong> (${days} days), start week 1 at about ` +
    `<strong>${firstPct}% of your old working weights</strong> and ` +
    `<strong>${Math.round(ramp.volume * 100)}% of your usual sets</strong>, ` +
    `then step up over <strong>${ramp.weeks.length} week${ramp.weeks.length === 1 ? "" : "s"}</strong> ` +
    `before testing your old numbers again. Leave 3–4 reps in the tank in week 1 — ` +
    `the goal is to rebuild tolerance, not to prove fitness on day one.`;

  const caution = $("caution");
  if (reason === "injury") {
    caution.hidden = false;
    caution.textContent = "Returning from injury or pain: treat these numbers as a ceiling, not a target. " +
      "Pain during a movement means stop that movement, and it's worth checking with a clinician or physio before loading it again.";
  } else if (reason === "illness") {
    caution.hidden = false;
    caution.textContent = "Returning from illness: week 1 is dialled back an extra 5%. If you still feel wiped out, " +
      "repeat week 1 instead of progressing — the ramp waits for you.";
  } else {
    caution.hidden = true;
  }

  $("weeks").innerHTML = ramp.weeks.map((load, i) => {
    const vol = Math.min(1, ramp.volume + i * 0.15);
    const note = i === 0 ? "Rebuild tolerance. RPE cap ~6–7."
      : i === ramp.weeks.length - 1 ? "Nearly back. RPE cap ~8. Test old weights next week if this feels smooth."
      : "Add load only if last week felt controlled. RPE cap ~7–8.";
    return `<article class="week">
      <div class="wk">Week ${i + 1}</div>
      <div class="pct">${Math.round(load * 100)}%</div>
      <div>of old working weight · ${Math.round(vol * 100)}% of usual sets</div>
      <div class="bar"><i style="width:${Math.round(load * 100)}%"></i></div>
      <p>${note}</p>
    </article>`;
  }).join("");

  $("sessionSub").textContent = splitKey === "hevy"
    ? `${split.label} — your first session back, built from your real pre-break weights in Hevy.`
    : `${split.label} — your first session back, using your pre-break weights (demo data, editable).`;

  const rows = split.exercises.map((ex, idx) => {
    const weightKg = effectiveWeightKg(splitKey, idx, ex);
    const before = ex.timed
      ? `${ex.sets} × ${ex.reps}s`
      : `${ex.sets} × ${ex.reps} @ <span class="weight-edit"><input class="weight-input" type="number" min="0" step="2.5" inputmode="decimal" data-idx="${idx}" value="${displayWeight(weightKg, units)}" aria-label="Your pre-break weight for ${ex.name} in ${units}"> ${units}</span>`;
    const sets = comebackSets(ex.sets, ramp.volume);
    const reps = ex.timed ? Math.round(ex.reps * ramp.weeks[0]) : ex.reps;
    const after = ex.timed
      ? `<span class="new">${sets} × ${reps}s</span>`
      : `<span class="new">${sets} × ${reps} @ ${fmtWeight(weightKg * ramp.weeks[0], units)}</span>`;
    return { ex, before, after, sets, reps, weightKg };
  });

  $("sessionBody").innerHTML = rows.map(({ ex, before, after }) =>
    `<tr><td><strong>${ex.name}</strong></td><td>${before}</td><td>${after}</td>` +
    `<td>${firstPct}% load, fewer sets — same movement pattern, less soreness risk.</td></tr>`
  ).join("");

  currentPlan = { days, reason, units, splitKey, splitLabel: split.label, ramp, rows };
  $("payload").hidden = true;
  $("actionNote").textContent = "";
}

function planText() {
  const p = currentPlan;
  const lines = [
    `Comeback Mode — ${p.splitLabel}`,
    `Break: ${p.days} days (${p.reason}). Ramp: ${p.ramp.weeks.map((w) => Math.round(w * 100) + "%").join(" → ")} of old working weights.`,
    "",
    "Session one:",
    ...p.rows.map(({ ex, sets, reps, weightKg }) =>
      `- ${ex.name}: ${sets} × ${reps}${ex.timed ? "s" : ` @ ${fmtWeight(weightKg * p.ramp.weeks[0], p.units)}`}`),
    "",
    "Leave 3-4 reps in the tank in week 1. Progress only if the previous week felt controlled.",
  ];
  return lines.join("\n");
}

$("days").addEventListener("input", render);
$("reason").addEventListener("change", render);
$("units").addEventListener("change", render);
$("split").addEventListener("change", render);

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(planText());
    $("actionNote").textContent = "Copied — paste it anywhere, or keep it as your session-one checklist.";
  } catch {
    $("actionNote").textContent = "Copy didn't work in this browser — the plan above is still yours to screenshot.";
  }
});

$("jsonBtn").addEventListener("click", () => {
  const p = currentPlan;
  // Shape mirrors a Hevy routine create payload; exercise_template_id values
  // will come from the real Hevy API once OAuth is wired up.
  const payload = {
    routine: {
      title: `${p.splitLabel} — Comeback Week 1`,
      notes: `Generated by Comeback Mode after a ${p.days}-day break. ${Math.round(p.ramp.weeks[0] * 100)}% of pre-break working weights. Approved by user before saving.`,
      exercises: p.rows.map(({ ex, sets, reps, weightKg }) => ({
        exercise_template_id: "<from Hevy API>",
        title: ex.name,
        sets: Array.from({ length: sets }, () => ({
          type: "normal",
          weight_kg: ex.timed ? null : Math.round(weightKg * p.ramp.weeks[0] * 10) / 10,
          reps: ex.timed ? null : reps,
          duration_seconds: ex.timed ? reps : null,
        })),
      })),
    },
  };
  const el = $("payload");
  el.textContent = JSON.stringify(payload, null, 2);
  el.hidden = false;
  $("actionNote").textContent = "This is what Comeback Mode would send to Hevy — only after you approve it.";
});

let hevyConnected = false;
$("connectBtn").addEventListener("click", () => {
  if (hevyConnected) {
    document.getElementById("simulator").scrollIntoView({ behavior: "smooth" });
    return;
  }
  location.href = "/api/auth/login";
});

/* If connected, pull the real break length + pre-break weights from Hevy
   and make them the plan's starting point. Demo data stays available. */
async function loadHevy() {
  try {
    const me = await (await fetch("/api/me")).json();
    if (!me.connected) {
      if (new URLSearchParams(location.search).get("connect") === "failed") {
        $("connectNote").textContent = "Hevy sign-in didn't complete — try Connect Hevy again, or use the simulator below.";
      }
      return;
    }
    hevyConnected = true;
    $("connectBtn").textContent = `Connected as ${me.username}`;
    $("connectNote").textContent = "Reading your Hevy history…";
    const s = await (await fetch("/api/summary")).json();
    if (!s.exercises || !s.exercises.length) {
      $("connectNote").textContent = `Connected as ${me.username}. No workouts found yet — log one in Hevy, or try the simulator below.`;
      return;
    }
    DEMO_SPLITS.hevy = {
      label: s.lastWorkout && s.lastWorkout.title ? s.lastWorkout.title : "Your last session",
      exercises: s.exercises.map((ex) => ({
        name: ex.name,
        sets: ex.sets,
        reps: ex.timed ? (ex.durationSeconds || 45) : (ex.reps || 8),
        weightKg: ex.weightKg || 0,
        timed: ex.timed,
        templateId: ex.exercise_template_id,
      })),
    };
    const splitSel = $("split");
    if (!splitSel.querySelector('option[value="hevy"]')) {
      const opt = document.createElement("option");
      opt.value = "hevy";
      opt.textContent = "My Hevy history";
      splitSel.prepend(opt);
    }
    splitSel.value = "hevy";
    $("days").value = String(Math.min(90, Math.max(1, s.daysSince)));
    // Weights logged in lb arrive as odd kg numbers (83.9 kg = 185 lb).
    // If most convert back to round 5 lb steps, default to pounds.
    const weighted = s.exercises.filter((ex) => ex.weightKg > 0);
    const lbLike = weighted.filter((ex) => {
      const lb = ex.weightKg * 2.20462;
      return Math.abs(lb - Math.round(lb / 5) * 5) < 0.6;
    }).length;
    if (weighted.length && lbLike / weighted.length >= 0.6) $("units").value = "lb";
    $("saveBtn").hidden = false;
    $("disconnectBtn").hidden = false;
    $("connectNote").textContent =
      `Connected as ${me.username}. Last workout was ${s.daysSince} day${s.daysSince === 1 ? "" : "s"} ago` +
      (s.lastWorkout ? ` (${s.lastWorkout.title})` : "") +
      " — your plan below starts from those real weights. Drag the slider to simulate a longer break.";
    render();
  } catch {
    $("connectNote").textContent = "Couldn't reach Hevy just now — the simulator below still works.";
  }
}

$("saveBtn").addEventListener("click", async () => {
  const p = currentPlan;
  if (!p || p.splitKey !== "hevy") return;
  const title = `${p.splitLabel} — Comeback Week 1`;
  if ($("saveBtn").dataset.armed !== "1") {
    $("saveBtn").dataset.armed = "1";
    $("saveBtn").textContent = "Tap again to save to Hevy";
    $("actionNote").textContent =
      `Save "${title}" as a new routine in your Hevy account? ${Math.round(p.ramp.weeks[0] * 100)}% of your pre-break weights, session one only. Nothing else in Hevy changes. Tap the button again to confirm.`;
    setTimeout(() => {
      $("saveBtn").dataset.armed = "";
      $("saveBtn").textContent = "Save session one to Hevy";
    }, 120000);
    return;
  }
  $("saveBtn").dataset.armed = "";
  $("saveBtn").textContent = "Save session one to Hevy";
  $("saveBtn").disabled = true;
  $("actionNote").textContent = "Saving to Hevy…";
  try {
    const r = await fetch("/api/create-routine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        notes: `Generated by Comeback Mode after a ${p.days}-day break. ${Math.round(p.ramp.weeks[0] * 100)}% of pre-break working weights. Approved by you before saving.`,
        exercises: p.rows.map(({ ex, sets, reps, weightKg }) => ({
          exercise_template_id: ex.templateId,
          sets: Array.from({ length: sets }, () => ({
            weight_kg: ex.timed ? null : Math.round(weightKg * p.ramp.weeks[0] * 10) / 10,
            reps: ex.timed ? null : reps,
            duration_seconds: ex.timed ? reps : null,
          })),
        })),
      }),
    });
    const data = await r.json().catch(() => ({}));
    $("actionNote").textContent = r.ok
      ? `Saved "${title}" to Hevy — open the Hevy app and it'll be in your routines.`
      : (data.error || "Saving didn't work — nothing was written to Hevy.");
  } catch {
    $("actionNote").textContent = "Saving didn't work — nothing was written to Hevy.";
  } finally {
    $("saveBtn").disabled = false;
  }
});

/* Editing a pre-break weight recalculates the whole plan.
   "change" (not "input") so re-rendering doesn't steal focus mid-typing. */
$("sessionBody").addEventListener("change", (e) => {
  const input = e.target.closest(".weight-input");
  if (!input || !currentPlan) return;
  const value = Number(input.value);
  if (!(value > 0)) { render(); return; }
  weightOverrides[`${currentPlan.splitKey}:${input.dataset.idx}`] =
    Math.round(toKg(value, currentPlan.units) * 100) / 100;
  render();
  $("actionNote").textContent = "Plan updated around your weights. Copy it or share the link below.";
});

$("resetBtn").addEventListener("click", () => {
  Object.keys(weightOverrides).forEach((k) => delete weightOverrides[k]);
  render();
  $("actionNote").textContent = "Back to the demo weights.";
});

$("shareBtn").addEventListener("click", async () => {
  const p = currentPlan;
  const params = new URLSearchParams({
    d: String(p.days), r: p.reason, u: p.units, s: p.splitKey,
    w: p.rows.map(({ weightKg }) => Math.round(weightKg * 10) / 10).join(","),
  });
  const base = location.origin && location.origin !== "null"
    ? `${location.origin}${location.pathname}`
    : location.href.split(/[?#]/)[0];
  const url = `${base}?${params}#simulator`;
  try {
    await navigator.clipboard.writeText(url);
    $("actionNote").textContent = "Share link copied — whoever opens it sees this exact plan, with your weights.";
  } catch {
    $("actionNote").textContent = url;
  }
});

/* A shared link restores the exact plan it was copied from. */
(function loadFromUrl() {
  const q = new URLSearchParams(location.search);
  if (!q.has("d")) return;
  const days = Math.min(90, Math.max(1, Number(q.get("d")) || 21));
  $("days").value = String(days);
  if (["life", "travel", "illness", "injury"].includes(q.get("r"))) $("reason").value = q.get("r");
  if (["kg", "lb"].includes(q.get("u"))) $("units").value = q.get("u");
  if (DEMO_SPLITS[q.get("s")]) $("split").value = q.get("s");
  const weights = (q.get("w") || "").split(",").map(Number);
  weights.forEach((kg, idx) => {
    if (kg > 0) weightOverrides[`${$("split").value}:${idx}`] = kg;
  });
})();

render();

loadHevy();

$("disconnectBtn").addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  location.href = location.pathname;
});
