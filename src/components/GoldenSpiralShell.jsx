import React from 'react';
import './golden-spiral-shell.css';

const goldenRatio = (1 + Math.sqrt(5)) / 2;
const frame = {x: 16, y: 29, width: 192, height: 192 / goldenRatio};

function goldenRectangle() {
  let {x, y, width, height} = frame;
  const arcs = [`M${x} ${y + height}`];
  const divisions = [];

  for (let turn = 0; turn < 8; turn++) {
    const side = Math.min(width, height);
    switch (turn % 4) {
      case 0:
        x += side;
        width -= side;
        arcs.push(`A${side} ${side} 0 0 1 ${x} ${y}`);
        divisions.push(`M${x} ${y}v${side}`);
        break;
      case 1:
        y += side;
        height -= side;
        arcs.push(`A${side} ${side} 0 0 1 ${x + width} ${y}`);
        divisions.push(`M${x} ${y}h${side}`);
        break;
      case 2:
        width -= side;
        arcs.push(`A${side} ${side} 0 0 1 ${x + width} ${y + height}`);
        divisions.push(`M${x + width} ${y}v${side}`);
        break;
      default:
        height -= side;
        arcs.push(`A${side} ${side} 0 0 1 ${x} ${y + height}`);
        divisions.push(`M${x} ${y + height}h${side}`);
    }
  }

  return {spiral: arcs.join(' '), grid: divisions.join(' ')};
}

const {spiral, grid} = goldenRectangle();

export function GoldenSpiralShell() {
  return (
    <svg className="golden-spiral-shell" viewBox="0 0 224 176" width="224" height="176"
      fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect className="golden-spiral-shell__grid" {...frame} rx="4"/>
      <path className="golden-spiral-shell__grid" d={grid}/>
      <path className="golden-spiral-shell__spiral" d={spiral}/>
    </svg>
  );
}
