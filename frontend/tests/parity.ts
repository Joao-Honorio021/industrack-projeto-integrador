import { initial, tick, command } from "../src/services/engine";
const d = command(initial(), { type: "scenario" });
for (let i = 0; i < 14; i++) tick(d);
command(d, { type: "start" });
for (let i = 0; i < 90; i++) tick(d);
process.stdout.write(JSON.stringify(d));
