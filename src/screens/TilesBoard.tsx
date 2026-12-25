import { useState } from 'react';

/**
 * Sound boxes with letter tiles: tap a tile to put it in the next empty box,
 * tap a box to take its tile back, then Check.
 * `right` marks the result (on the teacher's own device); leave it out to just send.
 */
export default function TilesBoard({
  boxes,
  tiles,
  onCheck,
  right,
}: {
  boxes: number;
  tiles: string[];
  onCheck: (spelled: string) => void;
  right?: boolean | null;
}) {
  // Which tile (by its place in `tiles`) sits in each box.
  const [placed, setPlaced] = useState<(number | null)[]>(() => Array.from({ length: boxes }, () => null));
  const [checked, setChecked] = useState(false);
  const used = new Set(placed.filter((x): x is number => x !== null));
  const full = placed.every((x) => x !== null);

  const put = (tile: number) => {
    const at = placed.indexOf(null);
    if (at < 0 || checked) return;
    setPlaced(placed.map((x, i) => (i === at ? tile : x)));
  };
  const takeBack = (box: number) => {
    if (checked) return;
    setPlaced(placed.map((x, i) => (i === box ? null : x)));
  };

  return (
    <div className={`tiles-board${checked && right === true ? ' right' : ''}${checked && right === false ? ' wrong' : ''}`}>
      <div className="sound-boxes" aria-label="Sound boxes">
        {placed.map((t, i) => (
          <button
            key={i}
            className={t === null ? 'sound-box' : 'sound-box filled'}
            aria-label={t === null ? `Box ${i + 1}, empty` : `Box ${i + 1}: ${tiles[t]}`}
            onClick={() => takeBack(i)}
          >
            {t === null ? '' : tiles[t]}
          </button>
        ))}
      </div>
      <div className="tile-bank" aria-label="Letter tiles">
        {tiles.map((t, i) => (
          <button key={i} className="tile" disabled={used.has(i) || checked} onClick={() => put(i)}>
            {used.has(i) ? '' : t}
          </button>
        ))}
      </div>
      <div className="tiles-actions">
        {checked ? (
          <button
            className="big"
            onClick={() => {
              setChecked(false);
              setPlaced(placed.map(() => null));
            }}
          >
            Try again
          </button>
        ) : (
          <button
            className="primary big"
            disabled={!full}
            onClick={() => {
              setChecked(true);
              onCheck(placed.map((x) => (x === null ? '' : tiles[x])).join(''));
            }}
          >
            Check
          </button>
        )}
      </div>
    </div>
  );
}
