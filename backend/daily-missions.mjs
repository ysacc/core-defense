import { one, rows } from './db.mjs';

const options = [
  { game:'click-sprint', title:'Click Sprint', score:20, credits:5 },
  { game:'2048', title:'2048 Evolution', score:128, credits:6 },
  { game:'snake', title:'Snake', score:3, credits:5 },
  { game:'space-survivor', title:'Space Survivor', score:100, credits:8 },
  { game:'overdrive', title:'Core Defense: Overdrive', score:100, credits:8 },
];
const utcDay = "(now() AT TIME ZONE 'UTC')::date::text";
const bonusCredits = 12;
const bonusReason = day => 'mission:daily-board:' + day;
const reason = (day, game) => 'mission:daily-score:' + day + ':' + game;

function rotation(day) {
  const offset = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000) % options.length;
  return [...options.slice(offset), ...options.slice(0,offset)].slice(0,3);
}

export async function dailyBoard(db, profile = null) {
  const {day} = await one(db, 'SELECT ' + utcDay + ' AS day');
  const missions = rotation(day).map(mission=>({
    ...mission,
    objective:{type:'verified_score',target:mission.score},
    playPath:'/juegos/'+mission.game+'/',
  }));
  if (!profile) return { day, missions, bonus:{credits:bonusCredits,total:missions.length} };
  const results = await rows(db, `SELECT game_slug, max(score)::text AS score FROM leaderboards
    WHERE profile_id=$1 AND verified AND game_slug=ANY($2::text[])
      AND (created_at AT TIME ZONE 'UTC')::date=$3::date GROUP BY game_slug`, [profile,missions.map(mission=>mission.game),day]);
  const awarded = await rows(db, 'SELECT reason FROM wallet_transactions WHERE profile_id=$1 AND reason=ANY($2::text[])',
    [profile,[...missions.map(mission=>reason(day,mission.game)),bonusReason(day)]]);
  const credited = new Set(awarded.map(entry=>entry.reason));
  return {day, bonus:{credits:bonusCredits,total:missions.length,
    completed:missions.filter(mission=>credited.has(reason(day,mission.game))).length,
    credited:credited.has(bonusReason(day))}, missions:missions.map(mission=>({...mission,
    progress:Number(results.find(result=>result.game_slug===mission.game)?.score ?? 0),
    credited:credited.has(reason(day,mission.game)),
  }))};
}

// The caller holds the player's wallet row lock in the same transaction.
export async function awardDailyScore(db, entry, moveCredits) {
  const mission = rotation(entry.day).find(candidate=>candidate.game===entry.game_slug && Number(entry.score)>=candidate.score);
  if(!mission)return;
  const key = reason(entry.day, mission.game);
  if(await one(db,'SELECT 1 FROM wallet_transactions WHERE profile_id=$1 AND reason=$2 LIMIT 1',[entry.profile_id,key]))return;
  await moveCredits(db,entry.profile_id,mission.credits,key);
  const keys = rotation(entry.day).map(candidate=>reason(entry.day,candidate.game));
  const {completed,paid} = await one(db,`SELECT count(DISTINCT reason) FILTER (WHERE reason=ANY($2::text[]))::int AS completed,
    coalesce(bool_or(reason=$3),false) AS paid FROM wallet_transactions
    WHERE profile_id=$1 AND (reason=ANY($2::text[]) OR reason=$3)`,[entry.profile_id,keys,bonusReason(entry.day)]);
  if(completed===keys.length && !paid)await moveCredits(db,entry.profile_id,bonusCredits,bonusReason(entry.day));
}
