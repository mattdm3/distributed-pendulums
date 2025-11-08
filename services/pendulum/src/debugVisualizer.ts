import { Pendulum } from "./physics";

export function renderPendulum(pendulum: Pendulum) {
  const { x, y } = pendulum.getState();
  const width = 60;
  const mid = Math.floor(width / 2);
  const position = Math.floor(mid + (x ?? 0) * 10);

  let line = "";
  for (let i = 0; i < width; i++) {
    if (i === mid) line += "|";
    else if (i === position) line += "O";
    else line += " ";
  }
  console.log(line);
}
