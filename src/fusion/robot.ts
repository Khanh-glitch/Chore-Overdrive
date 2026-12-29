import {ball,box,lathe,cyl,Part,tube} from '../game/gfx/geo';
export const robotParts = () => {
  const p: Part[] = [lathe([[0, 0.015], [0.22, 0.015], [0.245, 0.035], [0.245, 0.075], [0.225, 0.096], [0, 0.102]], 32, 30).paint(0xf6f1ff, 0xa9a0d0), lathe([[0.244, 0.03], [0.264, 0.04], [0.264, 0.066], [0.244, 0.078]], 32, 0).paint(0xff3646, 0x8f1530), cyl(0.07, 0.014, 20).at(0, 0.1, -0.07).paint(0x2a2433)];
  for (const s of [1, -1]) p.push(ball(0.05, 0.045, 0.042, 14, 10).at(s * 0.07, 0.125, 0.1).paint(0xffffff, 0xcfc8ea, { line: 0.7 }), ball(0.02, 0.024, 0.014, 10, 8).at(s * 0.062, 0.128, 0.138).paint(0x160d1b, 0x160d1b, { line: 0 }), box(0.082, 0.02, 0.03, 0.006, 1).rot(0, 0, s * 20).at(s * 0.07, 0.172, 0.112).paint(0x2a2433, 0x2a2433, { line: 0 }));
  p.push(tube([[0.12, 0.1, -0.1], [0.12, 0.34, -0.13]], [0.006, 0.006], { seg: 6 }).paint(0x3a3040), box(0.15, 0.09, 0.01, 0.003, 1).at(0.2, 0.3, -0.125).paint(0xffd426, 0xd0801a));
  return p;
};
