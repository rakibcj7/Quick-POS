let counter = 0;

export function generateId(prefix = 'id') {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  const seq = (counter++).toString(36);
  return `${prefix}_${timestamp}_${random}_${seq}`;
}

export default generateId;