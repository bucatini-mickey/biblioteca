/**
 * regimen.ts - the Horarium's practice, written for a body that means to stay strong as it ages: the core and
 * back first (McGill's three, the bridge and the dead bug), the knees kept by the muscles round them (sit to
 * stand, split squat, the straight leg raise, the wall sit), balance, the hips and spine loosened, and a sit at
 * the end. Every move carries a drawing: a figure in its start position and its end position, side by side.
 *
 * General guidance of the kind the NHS, physiotherapists and the back researchers give; nothing here is
 * personal. Three stages, Gentle to Strong, change the dose, not the moves.
 */
import type { Routine } from './model.ts';

/**
 * A figure's joints in a box 48 wide and 36 tall, the floor at y 34: head, neck, pelvis, then elbow and hand of
 * the near arm and the far arm, then knee and foot of the near leg and the far leg (the far limbs are drawn
 * dimmer, behind). `bow` bends the spine (up, as in a cat, below 0); `top` is a view from above (no floor).
 */
export interface Pose { j: number[]; bow?: number; top?: boolean; prop?: ('chair' | 'wall')[]; at?: number }
export interface Drawing { a: Pose; b?: Pose }

const STAND = [24, 3, 24, 6.5, 24, 17, 25, 12.5, 25.5, 18.5, 23, 12.5, 22.5, 18.5, 24.5, 25.5, 25, 34, 23.5, 25.5, 23, 34];
const QUAD = [13.5, 20.5, 17, 22, 31, 23.5, 17.5, 28, 17, 34, 16.5, 28, 16, 34, 31.5, 33, 40, 34, 30.5, 33, 39, 34];
const BACK = [11, 31.5, 14.5, 31.5, 25.5, 31.5, 19, 32.5, 24, 32.5, 19, 32, 24, 32];
const up = (j: number[], dy: number) => j.map((v, i) => (i % 2 ? v - dy : v));

export const DRAWINGS: Record<string, Drawing> = {
	march: {
		a: { j: [24, 3, 24, 6.5, 24, 17, 21, 12, 19, 17, 27, 11.5, 31, 10, 31.5, 18.5, 31.5, 26, 23.5, 25.5, 23, 34] },
		b: { j: [24, 3, 24, 6.5, 24, 17, 27, 11.5, 31, 10, 21, 12, 19, 17, 24.5, 25.5, 25, 34, 31, 18.5, 31, 26] }
	},
	'cat-cow': {
		a: { j: [13.5, 26, 17, 22.5, 31, 24, 17.5, 28, 17, 34, 16.5, 28, 16, 34, 31.5, 33, 40, 34, 30.5, 33, 39, 34], bow: -4 },
		b: { j: [13, 18.5, 17, 22, 31, 24, 17.5, 28, 17, 34, 16.5, 28, 16, 34, 31.5, 33, 40, 34, 30.5, 33, 39, 34], bow: 3 }
	},
	'leg-swing': {
		a: { j: [26, 3, 26, 6.5, 26, 17, 31, 9, 37, 8, 30, 10, 37, 9, 31, 24, 36.5, 31, 25.5, 25.5, 25.5, 34], prop: ['wall'], at: 38 },
		b: { j: [26, 3, 26, 6.5, 26, 17, 31, 9, 37, 8, 30, 10, 37, 9, 21.5, 24.5, 16, 30.5, 25.5, 25.5, 25.5, 34], prop: ['wall'], at: 38 }
	},
	'curl-up': {
		a: { j: [11, 31.5, 14.5, 31.5, 25.5, 31.5, 19.5, 33, 24, 33, 19, 33, 23.5, 33, 30, 24.5, 34.5, 32.5, 34, 32, 42.5, 32] },
		b: { j: [12, 28, 15.3, 29.5, 25.5, 31.5, 19.5, 33, 24, 33, 19, 33, 23.5, 33, 30, 24.5, 34.5, 32.5, 34, 32, 42.5, 32] }
	},
	'side-plank': {
		a: { j: [12, 22.5, 15, 25, 26, 31.5, 15, 33, 20.5, 33.5, 20, 26.5, 25, 29.5, 34, 33, 40, 30.5, 33.5, 33.2, 39.5, 31] },
		b: { j: [12, 22.5, 15, 25, 25, 28.5, 15, 33, 20.5, 33.5, 15.5, 18.5, 16, 12.5, 34, 33, 40, 30.5, 33.5, 33.2, 39.5, 31] }
	},
	'bird-dog': {
		a: { j: QUAD },
		b: { j: [13.5, 20.5, 17, 22, 31, 23.5, 11, 21.5, 5, 21, 16.5, 28, 16, 34, 31.5, 33, 40, 34, 39.5, 22.5, 47, 21.5] }
	},
	'dead-bug': {
		a: { j: [11, 31.5, 14.5, 31.5, 25.5, 31.5, 15, 25.5, 15.5, 19.5, 14, 25.5, 14.5, 19.5, 25.5, 23, 34, 23, 24.5, 23, 33, 23] },
		b: { j: [11, 31.5, 14.5, 31.5, 25.5, 31.5, 9.5, 28.5, 4, 30, 14, 25.5, 14.5, 19.5, 25.5, 23, 34, 23, 33, 28.5, 41.5, 30] }
	},
	bridge: {
		a: { j: [...BACK, 30.5, 24.5, 35, 32.5, 30, 24.5, 34.5, 32.5] },
		b: { j: [11, 31.5, 14.5, 31.5, 25.5, 25.5, 19, 32.5, 24, 32.5, 19, 32, 24, 32, 33, 22.5, 35, 32.5, 32.5, 22.5, 34.5, 32.5] }
	},
	plank: {
		a: { j: [11.5, 25, 15, 26, 26, 29, 15, 33, 21, 33.5, 15.5, 33, 21.5, 33.5, 34, 33, 41, 30.5, 33.5, 33.2, 40.5, 31] },
		b: { j: [11.5, 25, 15, 26, 28, 28.5, 15, 33, 21, 33.5, 15.5, 33, 21.5, 33.5, 36, 30.8, 44, 33, 35.5, 31, 43.5, 33.2] }
	},
	sphinx: {
		a: { j: [13.5, 31.5, 17, 32, 28, 32, 16.5, 33, 11, 33, 16, 33, 10.5, 33, 36.5, 32.5, 45, 32.5, 36, 32.8, 44.5, 32.8] },
		b: { j: [13.5, 22, 17, 25, 28, 32, 17, 33, 11, 33, 16.5, 33, 10.5, 33, 36.5, 32.5, 45, 32.5, 36, 32.8, 44.5, 32.8], bow: 1.5 }
	},
	'open-book': {
		a: { j: [12, 22, 16, 22, 27, 22, 16.8, 27.5, 17.2, 33, 16, 27.5, 16.4, 33, 30.5, 29.5, 37, 30.5, 30, 30, 36.5, 31], top: true },
		b: { j: [12.2, 21.5, 16, 22, 27, 22, 16.5, 16.5, 17, 10.5, 16, 27.5, 16.4, 33, 30.5, 29.5, 37, 30.5, 30, 30, 36.5, 31], top: true }
	},
	'hip-flexor': {
		a: { j: [23, 10.5, 23, 14, 23, 25, 25.5, 19.5, 29, 24, 24.5, 19.5, 28, 24, 31, 25.5, 31, 34, 17.5, 33.5, 9.5, 33.5] },
		b: { j: [24.5, 11, 24.5, 14.5, 25.5, 26, 27, 20, 30.5, 24.5, 26, 20, 29.5, 24.5, 33, 26.5, 31, 34, 18, 33.5, 10, 33.5] }
	},
	hamstring: {
		a: { j: [...BACK.slice(0, 6), 19, 27, 27, 26, 18.5, 27.5, 26.5, 26.5, 27, 23, 33, 27.5, 34, 32, 42.5, 32] },
		b: { j: [...BACK.slice(0, 6), 19, 26, 26.5, 24, 18.5, 26.5, 26, 24.5, 28, 23.5, 31, 15.5, 34, 32, 42.5, 32] }
	},
	child: {
		a: { j: QUAD },
		b: { j: [24, 32.5, 27.5, 31.5, 38.5, 30, 21.5, 33, 15.5, 33.8, 21, 33, 15, 33.8, 31.5, 33, 40, 34, 30.5, 33, 39, 34], bow: -1.5 }
	},
	'sit-stand': {
		a: { j: [22.5, 9, 21, 12.5, 17, 22.5, 24, 16, 21.5, 13.5, 23.5, 15.5, 22, 13, 25.5, 23, 26, 34, 25, 23, 25, 34], prop: ['chair'], at: 16 },
		b: { j: [24, 3, 24, 6.5, 24, 17, 26.5, 11, 24, 9, 26, 11.5, 23.5, 9.5, 24.5, 25.5, 25, 34, 23.5, 25.5, 23, 34], prop: ['chair'], at: 16 }
	},
	'split-squat': {
		a: { j: [23.5, 3.5, 23.5, 7, 23.5, 17.5, 24.5, 13, 25, 19, 22.5, 13, 22, 19, 28.5, 25.5, 31, 34, 19.5, 25.5, 15, 33.5] },
		b: { j: [23.5, 9, 23.5, 12.5, 23.5, 23, 24.5, 18.5, 25, 24.5, 22.5, 18.5, 22, 24.5, 31, 25.5, 31, 34, 17, 32, 10.5, 33.5] }
	},
	'leg-raise': {
		a: { j: [...BACK, 34, 31.5, 42.5, 31.5, 30, 24.5, 34.5, 32.5] },
		b: { j: [...BACK, 33.5, 28.6, 41.5, 25.6, 30, 24.5, 34.5, 32.5] }
	},
	'wall-sit': {
		a: { j: [16, 10, 16, 13.5, 16, 24.5, 17.5, 19, 21, 22.5, 17, 19, 20.5, 22.5, 24.5, 24.5, 24.5, 33.5, 24, 24.8, 24, 33.5], prop: ['wall'], at: 13.5 }
	},
	'calf-raise': { a: { j: STAND }, b: { j: up(STAND, 2) } },
	clamshell: {
		a: { j: [11.5, 28.5, 15, 30, 26, 30, 13, 33, 9.5, 30, 17, 32, 21, 32, 32.5, 32, 38, 31, 32, 32.8, 38, 31.5] },
		b: { j: [11.5, 28.5, 15, 30, 26, 30, 13, 33, 9.5, 30, 17, 32, 21, 32, 31.5, 24.5, 38, 31, 32, 32.8, 38, 31.5] }
	},
	balance: {
		a: { j: [24, 3, 24, 6.5, 24, 17, 27, 12, 31.5, 13, 23, 12.5, 22.5, 18.5, 24.5, 25.5, 25, 34, 23.5, 25.5, 23, 34], prop: ['wall'], at: 32 },
		b: { j: [24, 3, 24, 6.5, 24, 17, 27.5, 12.5, 30, 17, 21, 12.5, 18.5, 17, 24.5, 25.5, 25, 34, 24, 25, 19.5, 29] }
	},
	sit: { a: { j: [24, 16.5, 24, 20, 24, 31, 26, 26.5, 30, 30, 22.5, 26.5, 27, 30, 31, 32, 21, 33.5, 30, 31.5, 22, 33] } }
};

const dose = (a: string, b: string, c: string) => ({ A: a, B: b, C: c });

export const REGIMEN: Routine = {
	stages: { A: 'Gentle: learning the moves', B: 'Steady: a few weeks in', C: 'Strong: the moves come easily' },
	timing_note: 'Each slot includes getting into position. A soft bell ends a move and the next begins; the gong ends the part.',
	sections: [
		{ id: 'warmup', name: 'Wake up', exercises: [
			{ id: 'march', name: 'March on the spot', seconds: 60, dose: dose('1 minute, easy', '1 minute, knees higher', '1 minute, brisk'), cues: ['Lift your knees in turn, arms swinging opposite.', 'Breathe steadily; warm, not puffed.'] },
			{ id: 'cat-cow', name: 'Cat and cow', seconds: 45, dose: dose('6 slow rounds', '8 rounds', '10 rounds'), cues: ['On hands and knees, hands under shoulders.', 'Round your back up, head down (cat); then let it dip, chest forward (cow).', 'Move one vertebra at a time, no forcing.'] },
			{ id: 'leg-swing', name: 'Leg swings', seconds: 60, dose: dose('8 each leg', '10 each leg', '12 each leg'), cues: ['One hand on a wall or chair.', 'Swing the outside leg forward and back from the hip, knee soft.', 'Let the swing grow as the hip warms. Then the other leg.'] }
		] },
		{ id: 'core', name: 'Core', exercises: [
			{ id: 'curl-up', name: 'Curl-up (McGill)', seconds: 60, dose: dose('5 holds of 8 s', '6 holds of 10 s', '8 holds of 10 s'), cues: ['On your back, one knee bent, the other leg straight; hands under the small of your back.', 'Lift head and shoulders a hand\'s width, chin tucked; the low back does not flatten.', 'Hold, breathing; lower. Swap legs halfway.'] },
			{ id: 'side-plank', name: 'Side plank', seconds: 70, dose: dose('3 holds of 8 s a side, from the knees', '4 holds of 10 s a side, knees', '4 holds of 10 s a side, feet'), cues: ['On your side, elbow under the shoulder, knees bent behind.', 'Lift your hips until body and thighs make one line.', 'Hold, breathing; lower gently. Then the other side.'] },
			{ id: 'bird-dog', name: 'Bird dog', seconds: 75, dose: dose('5 holds of 6 s a side', '6 holds of 8 s a side', '8 holds of 10 s a side'), cues: ['On hands and knees, back flat, as if a glass of water sat on it.', 'Reach one arm forward and the opposite leg back, to level only.', 'Hold, then sweep both back in. Change sides.'] },
			{ id: 'dead-bug', name: 'Dead bug', seconds: 60, dose: dose('6 each side, slow', '8 each side', '10 each side'), cues: ['On your back, arms to the ceiling, hips and knees bent square.', 'Press the low back softly down; lower one arm and the opposite leg towards the floor.', 'Go only as far as the back stays still. Back in; swap.'] },
			{ id: 'bridge', name: 'Bridge', seconds: 60, dose: dose('10 lifts', '12 lifts, 3 s at the top', '15 lifts, or one leg'), cues: ['On your back, knees bent, feet flat near your seat.', 'Squeeze your buttocks and lift your hips into a line from shoulders to knees.', 'Pause, lower slowly. Push through the heels.'] },
			{ id: 'plank', name: 'Plank', seconds: 45, dose: dose('3 holds of 10 s on the knees', '3 holds of 15 s', '2 holds of 30 s'), cues: ['Forearms down, elbows under shoulders.', 'Body in one straight line, ribs down, buttocks gently tight.', 'Breathe; stop before the low back sags.'] }
		] },
		{ id: 'back', name: 'Back and hips', exercises: [
			{ id: 'sphinx', name: 'Sphinx', seconds: 45, dose: dose('3 rests of 10 s', '3 rests of 15 s', '2 rests of 30 s'), cues: ['Lie face down, then come up onto your forearms.', 'Let the low back settle; shoulders down, away from the ears.', 'Easy and comfortable; ease off if it pinches.'] },
			{ id: 'open-book', name: 'Open book', seconds: 60, dose: dose('5 each side', '6 each side', '8 each side'), cues: ['Lie on your side, knees bent in front, arms straight out together.', 'Sweep the top arm over to the other side, eyes following the hand; knees stay together.', 'Breathe out as you open. Back, then the other side.'] },
			{ id: 'hip-flexor', name: 'Kneeling hip stretch', seconds: 60, dose: dose('20 s each side', '25 s each side', '30 s each side'), cues: ['Kneel on one knee (a cushion under it), the other foot flat in front.', 'Tuck your tail under and shift gently forward until the front of the back hip stretches.', 'Stay tall. Then the other side.'] },
			{ id: 'hamstring', name: 'Hamstring stretch', seconds: 60, dose: dose('20 s each leg', '25 s each leg', '30 s each leg'), cues: ['On your back, hold behind one thigh (or loop a towel round the foot).', 'Straighten the knee until the back of the thigh stretches, not the knee.', 'Breathe and let it ease. Swap.'] },
			{ id: 'child', name: 'Child\'s pose', seconds: 45, dose: dose('45 s', '45 s', '1 minute'), cues: ['From hands and knees, sit back towards your heels.', 'Reach your arms forward and let your chest sink.', 'Breathe into your back.'] }
		] },
		{ id: 'knees', name: 'Knees and balance', exercises: [
			{ id: 'sit-stand', name: 'Sit to stand', seconds: 60, dose: dose('8, hands may push', '10, arms crossed', '12 slow, from a lower seat'), cues: ['Sit near the front of a firm chair, feet hip width apart.', 'Lean forward, nose over toes, and stand up tall; knees track over the toes.', 'Sit back down slowly, under control.'] },
			{ id: 'split-squat', name: 'Split squat', seconds: 70, dose: dose('6 each leg, shallow', '8 each leg', '10 each leg, deeper'), cues: ['One foot forward, one back, a chair to hand.', 'Lower straight down; the front knee over the foot, not past the toes.', 'Push up through the front heel. Then the other leg.'] },
			{ id: 'leg-raise', name: 'Straight leg raise', seconds: 60, dose: dose('8 each leg', '10 each leg', '12 each leg, 3 s at the top'), cues: ['On your back, one knee bent. Tighten the thigh of the straight leg.', 'Lift it to the height of the other knee, keeping it locked straight.', 'Lower slowly. Swap legs. (Builds the quadriceps that steady the knee.)'] },
			{ id: 'wall-sit', name: 'Wall sit', seconds: 45, dose: dose('3 holds of 10 s, shallow', '3 holds of 15 s', '2 holds of 30 s, deeper'), cues: ['Back against a wall, slide down until your knees bend (not past a right angle).', 'Knees over ankles, weight in the heels.', 'Hold, breathing; slide up.'] },
			{ id: 'calf-raise', name: 'Heel raises', seconds: 45, dose: dose('10, hands on a counter', '15', '15 slow, or on one leg'), cues: ['Stand tall, hands lightly on a counter.', 'Rise onto your toes, pause, lower slowly.', 'Good for the ankles, the calves and the balance.'] },
			{ id: 'clamshell', name: 'Clamshell', seconds: 60, dose: dose('10 each side', '12 each side', '15 each side'), cues: ['Lie on your side, hips and knees bent, feet together.', 'Keeping the feet together, lift the top knee; don\'t let the hips roll back.', 'Lower slowly. Swap sides. (The hip muscles that keep the knee in line.)'] },
			{ id: 'balance', name: 'Stand on one leg', seconds: 60, dose: dose('15 s a side, a hand on the counter', '20 s a side, hands free', '30 s a side, eyes closed by the counter'), cues: ['Stand by a counter or wall.', 'Lift one foot and hold steady; let go if you can.', 'Swap. Balance is a skill, and it fades unless practised.'] }
		] },
		{ id: 'sit', name: 'Breathe and sit', exercises: [
			{ id: 'breath', name: 'Slow breathing', seconds: 120, dose: dose('2 minutes', '2 minutes', '3 minutes'), cues: ['Sit tall and easy.', 'Breathe in through the nose for four as the circle grows; out for six as it shrinks.', 'Let the out-breath be long and quiet.'] },
			{ id: 'meditate', name: 'Sitting', seconds: 300, dose: dose('5 minutes', '10 minutes', '15 minutes'), cues: ['Sit, eyes lowered. Count each out-breath, one to ten, then begin again.', 'When you lose count, notice it and start at one. That is the practice.', 'The gong begins and ends it.'] }
		] }
	],
	safety: {
		ask_first: [
			'If you have not exercised for a while, or have a heart, lung or joint condition, a recent injury or operation, ask your GP or a physiotherapist first.',
			'If you have back pain that runs down a leg, or numbness or weakness, see a GP before these moves.'
		],
		while_you_go: [
			'Work at an effort where you could still talk. Mild muscle ache is fine; sharp or joint pain is not.',
			'Move slowly and breathe out on the effort. Never hold your breath.',
			'Better a little most days than a lot now and then.'
		],
		stop: [
			'Stop at once if you feel pain, become dizzy or unwell.',
			'Call for help with chest pain or pressure, severe breathlessness or fainting.'
		]
	}
};

/** How long a move lasts at a stage: a few are longer the stronger the stage. */
export const secondsAt = (id: string, seconds: number, stage: string) =>
	id === 'meditate' ? ({ A: 300, B: 600, C: 900 } as Record<string, number>)[stage] ?? seconds : id === 'breath' && stage === 'C' ? 180 : seconds;
