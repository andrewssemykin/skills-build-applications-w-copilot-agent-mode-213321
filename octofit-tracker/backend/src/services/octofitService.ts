import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function recordPoints(type: string, minutes: number) {
  const multiplier: Record<string, number> = {
    run: 1,
    walk: 1,
    cycle: 1,
    strength: 1,
  };
  return minutes * (multiplier[type.toLowerCase()] ?? 1);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Activity input is required');
  const { userId, teamId, type, minutes } = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)) throw httpError(400, 'Valid userId is required');
  if (typeof teamId !== 'string' || !mongoose.isValidObjectId(teamId)) throw httpError(400, 'Valid teamId is required');
  if (typeof type !== 'string' || !type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) throw httpError(400, 'Minutes must be positive');
  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');
  const normalizedType = type.trim();
  return Activity.create({
    user: user._id,
    team: team._id,
    type: normalizedType,
    minutes,
    points: recordPoints(normalizedType, minutes),
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Team input is required');
  const { name, mascot, members } = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'Team name is required');
  if (members !== undefined && !Array.isArray(members)) throw httpError(400, 'Team members must be an array');
  const memberIds = (members as unknown[] | undefined)?.map(String) ?? [];
  if (memberIds.some((id) => !mongoose.isValidObjectId(id))) throw httpError(400, 'Team members must contain valid IDs');
  if (memberIds.length) {
    const count = await User.countDocuments({ _id: { $in: memberIds } });
    if (count !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }
  return Team.create({
    name: name.trim(),
    mascot: typeof mascot === 'string' ? mascot.trim() : '',
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  const teams = await Team.find().lean();
  const leaderboard = teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return leaderboard;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase().trim() });
  if (!user) throw httpError(404, 'User not found');
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 });
  const activityFocus: Record<string, string> = {
    run: 'endurance',
    walk: 'mobility',
    cycle: 'endurance',
    strength: 'strength',
  };
  const focus = recentActivity?.type ? activityFocus[recentActivity.type.toLowerCase()] ?? user.fitnessGoal : user.fitnessGoal;
  const workout = await Workout.findOne({ focus }).sort({ minutes: 1 });
  if (!workout) return [];
  const reason = recentActivity
    ? `Based on your recent ${recentActivity.type} activity and ${focus} goal`
    : `Based on your ${focus} fitness goal`;
  return [{ ...workout.toObject(), reason }];
}

export { User };
