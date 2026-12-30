// STARTER FILM. Replace the shots with your own story. Two full films to learn from are in src/film/examples/.
import {F, P, act, ramp, ease, HD, ITEM, bigHand, sin, abs, PI, Y, fc, say, fist, open, who, me, walk, gab, cam, bang, day, director, makeFilm} from '../engine/kit.js';
export const FORMAT = '16:9'; // '16:9' or '9:16'
const {L, S} = director(), OUT = PI;
S(0, "It's Monday. You open the front door.", {set: 'cottage', setOpts: {place: 'desert'}, label: day('Monday'), cam: cam([-.2, 1.6, 4.2], [.9, 1.1, -1.2], 40, [.7, 1.5, 2.8], [1.5, 1.15, -2]), U: ({s}, T) => { s.clock(7, 0); s.leaf(ramp(T, 2.5, 3.0)); },
  C: (t, T) => [walk('kobi', T, [[0, [-1.0, 0, 1.6]], [2.1, [1.75, 0, -1.55]]], {end: OUT}, fc(F.sleepy, t, .4), T > 2.05 ? {hands: HD('kobi', T, [[0, [{}, {}]], [2.1, [{}, fist(190, -520, null, {rot: -.6})]], [2.95, [{}, {}]]])} : {})]});
S(3.4, 'There is a desert.', {set: 'outside', setOpts: {place: 'desert'}, open: () => 1, cam: cam([1.6, 1.9, 7], [0, 1.5, -.6], 40, [2.4, 4.4, 17], [0, 1.8, -2]), camEase: ease.out, C: t => [me([0, .06, .14], 0, fc(F.wide, t, 2))]});
S(5.6, '"Is this normal?" asks Mina.', {set: 'outside', setOpts: {place: 'desert'}, open: () => 1, cam: cam([.7, 1.35, 4.6], [.1, 1.0, .9], 34), C: (t, T) => { const m = say(T, [5.8, 6.7]); return [me([-.35, 0, 1.1], act(T, [[0, 0], [5.9, PI / 2]], .3), fc(F.raise, t, 2)), who('mina', [.55, 0, 1.15], -PI / 2, fc(F.happy, t, 1, m), {headRoll: .06 * sin(T * 4), hands: HD('mina', T, [[0, [{}, {}]], [5.8, [open(-190, -480, {rot: 2.9}), {}]]]).map((h, i) => gab(h, T, i ? 0 : m, i))})]; }});
S(7.6, 'Grandma gives you soup.', {set: 'cottage', setOpts: {place: 'desert'}, dof: 30, focus: .7, cam: cam([-.3, 1.5, 3.4], [-.8, 1.1, 0], 34), C: t => [{insert: (x, W, H) => bigHand(x, W, H, {who: 'grandma', shape: 'open', px: .5, py: .86 + .02 * sin(t * 3), size: .5})}]});
export const film = makeFilm(L, {format: FORMAT, end: 9.4, audio: null, sfx: null, title: 'Starter'});
