/** Fills the lawn with walking test players: npm run bots -- 20 http://localhost:5173 */
import { SHIRTS, type Pose, type ServerMessage } from '../shared/protocol.ts';

const count = Number(process.argv[2] ?? 8);
const url = `${(process.argv[3] ?? 'http://localhost:5173').replace(/^http/, 'ws')}/ws`;
const LINES = ['Salam!', 'DAA ka paper kaisa tha?', 'Chai?', 'Library chalein?', 'Kal class hai?'];

for (let i = 0; i < count; i++) {
  const ws = new WebSocket(url);
  let pose: Pose | null = null, turn = Math.random() * 6.28, walking = true;
  ws.onopen = () => ws.send(JSON.stringify({ t: 'join', name: `Bot ${i + 1}`, shirt: i % SHIRTS.length }));
  ws.onmessage = (e) => {
    if (typeof e.data !== 'string' || !e.data.startsWith('{')) return;
    const msg = JSON.parse(e.data) as ServerMessage;
    if (msg.t === 'welcome') pose = msg.you.pose;
    if (msg.t === 'refused') console.log(`Bot ${i + 1} refused: ${msg.reason}`);
  };
  ws.onclose = () => console.log(`Bot ${i + 1} disconnected`);
  setInterval(() => {
    if (!pose || ws.readyState !== WebSocket.OPEN) return;
    if (Math.random() < 0.02) walking = !walking;
    if (Math.random() < 0.002) ws.send(JSON.stringify({ t: 'chat', text: LINES[Math.floor(Math.random() * LINES.length)] }));
    if (!walking) return;
    turn += (Math.random() - 0.5) * 0.35;
    const speed = i % 4 === 0 ? 6.2 : 3;
    let x = pose[0] - Math.sin(turn) * speed * 0.1, z = pose[2] - Math.cos(turn) * speed * 0.1;
    if (x < 16 || x > 64 || z < -88 || z > -19) {
      turn = Math.atan2(-(40 - pose[0]), -(-45 - pose[2]));
      [x, , z] = pose;
    }
    pose = [x, 0, z, turn];
    ws.send(JSON.stringify({ t: 'move', p: pose }));
  }, 100);
}
console.log(`${count} bots joining ${url}. Ctrl+C to stop.`);
