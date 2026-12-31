const axes = ['x', 'y', 'z'];

// All positions use the same units as the model and the actor.
export function cartoonDestination(beat, position, half, target, targetHalf) {
  const { dong_tac: action, truc: axis = 'y', diem_dich: point } = beat;
  const to = { ...position };
  if (target && point && ['cham', 'lap', 'dat', 'lan'].includes(action)) {
    for (const key of axes) to[key] = target[key] + point[key];
    to.y += half.y;
  } else if (target && ['cham', 'lap', 'dat'].includes(action)) {
    Object.assign(to, target);
    if (action !== 'lap') {
      const edgeAxis = action === 'dat' ? 'y' : axis;
      const side = edgeAxis === 'y' ? 1 : Math.sign(position[edgeAxis] - target[edgeAxis]) || 1;
      to[edgeAxis] += side * (targetHalf[edgeAxis] + half[edgeAxis]);
    }
  } else if (action === 'nhac' || action === 'tach') {
    const liftAxis = action === 'nhac' ? 'y' : axis;
    const side =
      target && liftAxis !== 'y' ? Math.sign(position[liftAxis] - target[liftAxis]) || 1 : 1;
    to[liftAxis] += side * 0.24;
  } else if (action === 'day' || action === 'keo') {
    const pushDirection = axis === 'x' ? 1 : -1;
    to[axis] += (action === 'day' ? pushDirection : -pushDirection) * 0.23;
  } else if (action === 'lan') {
    to.x += 0.32;
  }
  return to;
}
