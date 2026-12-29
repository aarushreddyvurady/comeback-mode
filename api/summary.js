"use strict";
const { accessToken, hevyFetch } = require("./_lib");

/* Reads recent Hevy workouts + routines and reduces them to what the
   comeback plan needs: how long the break is, and the pre-break working
   weights from the most recent session. Nothing is written here. */
module.exports = async (req, res) => {
  try {
    const auth = await accessToken(req, res);
    if (!auth) { res.status(401).json({ error: "Not connected to Hevy." }); return; }
    const { token, session } = auth;

    const workouts = [];
    for (let page = 1; page <= 5; page++) {
      const data = await hevyFetch(token, `/v1/workouts?page=${page}&pageSize=10`);
      const batch = data.workouts || [];
      workouts.push(...batch);
      if (!batch.length || page >= (data.page_count || 1)) break;
    }
    workouts.sort((a, b) => new Date(b.start_time) - new Date(a.start_time));

    let routines = [];
    try {
      const data = await hevyFetch(token, "/v1/routines?page=1&pageSize=10");
      routines = (data.routines || []).map((r) => ({ id: r.id, title: r.title }));
    } catch { /* routines are a nice-to-have */ }

    if (!workouts.length) {
      res.status(200).json({ username: session.username, workoutsFound: 0, routines });
      return;
    }

    const last = workouts[0];
    const daysSince = Math.max(0, Math.floor((Date.now() - new Date(last.start_time)) / 86400000));

    const exercises = (last.exercises || []).map((ex) => {
      const sets = (ex.sets || []).filter((s) => s.type !== "warmup");
      const weighted = sets.filter((s) => typeof s.weight_kg === "number" && s.weight_kg > 0);
      const top = weighted.sort((a, b) => b.weight_kg - a.weight_kg)[0];
      const timed = sets.find((s) => s.duration_seconds);
      return {
        name: ex.title,
        exercise_template_id: ex.exercise_template_id,
        sets: Math.max(1, sets.length),
        reps: top ? top.reps : (sets[0] ? sets[0].reps : null),
        weightKg: top ? top.weight_kg : 0,
        timed: Boolean(!top && timed),
        durationSeconds: timed ? timed.duration_seconds : null,
      };
    }).filter((ex) => ex.name);

    res.status(200).json({
      username: session.username,
      workoutsFound: workouts.length,
      daysSince,
      lastWorkout: { title: last.title, start_time: last.start_time },
      exercises,
      routines,
    });
  } catch (err) {
    res.status(err.status === 401 ? 401 : 502).json({ error: "Could not read your Hevy data. Try reconnecting." });
  }
};
