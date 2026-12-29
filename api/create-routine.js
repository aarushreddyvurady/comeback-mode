"use strict";
const { accessToken, hevyFetch } = require("./_lib");

/* Creates ONE comeback routine in the user's Hevy account.
   The frontend only calls this after the user explicitly approves the plan. */
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only." }); return; }
  try {
    const auth = await accessToken(req, res);
    if (!auth) { res.status(401).json({ error: "Not connected to Hevy." }); return; }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const title = String(body.title || "Comeback Week 1").slice(0, 80);
    const notes = String(body.notes || "").slice(0, 500);
    const exercises = Array.isArray(body.exercises) ? body.exercises.slice(0, 20) : [];
    const clean = exercises
      .filter((ex) => ex && typeof ex.exercise_template_id === "string" && ex.exercise_template_id)
      .map((ex) => ({
        exercise_template_id: ex.exercise_template_id,
        rest_seconds: 90,
        sets: (Array.isArray(ex.sets) ? ex.sets.slice(0, 10) : []).map((s) => {
          const set = { type: "normal" };
          if (typeof s.weight_kg === "number") set.weight_kg = Math.round(s.weight_kg * 10) / 10;
          if (typeof s.reps === "number") set.reps = Math.round(s.reps);
          if (typeof s.duration_seconds === "number") set.duration_seconds = Math.round(s.duration_seconds);
          return set;
        }),
      }))
      .filter((ex) => ex.sets.length);
    if (!clean.length) { res.status(400).json({ error: "No exercises to save." }); return; }

    const created = await hevyFetch(auth.token, "/v1/routines", {
      method: "POST",
      body: JSON.stringify({ routine: { title, notes, exercises: clean } }),
    });
    const routine = created.routine || (created.routines && created.routines[0]) || created;
    res.status(200).json({ ok: true, routineId: routine && routine.id ? routine.id : null, title });
  } catch (err) {
    if (err.detail && err.detail.includes("routine-limit-exceeded")) {
      res.status(403).json({ error: "Hevy free accounts are limited to 4 routines, and yours is full. Delete or archive a routine in Hevy (or upgrade to Pro), then tap save again. Nothing was saved." });
      return;
    }
    res.status(err.status === 401 ? 401 : 502).json({ error: "Hevy didn't accept the routine. Nothing was saved." });
  }
};
