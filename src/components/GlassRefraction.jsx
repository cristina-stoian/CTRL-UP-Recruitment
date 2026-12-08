import React, {useState} from 'react';

// The red and green channels shift the backdrop along the bevel's normals.
// The flat center stays neutral, so only the rim bends the light.
function createBevelMap() {
  // Some engines parse backdrop URLs without rendering displacement. Keep their native blur.
  const chromium = /\b(?:Chrome|HeadlessChrome|Chromium)\//.test(navigator.userAgent);
  if (!chromium || !CSS.supports('backdrop-filter', 'url("#ctrl-glass-card")')) return '';

  const size = 128;
  const radius = 0.18;
  const bevel = 0.19;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return '';

  const image = context.createImageData(size, size);
  const {data} = image;

  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const x = (2 * column + 1) / size - 1;
      const y = (2 * row + 1) / size - 1;
      const horizontal = Math.abs(x) - (1 - radius);
      const vertical = Math.abs(y) - (1 - radius);
      const cornerX = Math.max(horizontal, 0);
      const cornerY = Math.max(vertical, 0);
      const cornerLength = Math.hypot(cornerX, cornerY);
      const distance = cornerLength + Math.min(Math.max(horizontal, vertical), 0) - radius;
      const normalX = cornerLength ? cornerX / cornerLength : Number(horizontal > vertical);
      const normalY = cornerLength ? cornerY / cornerLength : Number(vertical >= horizontal);
      const strength = Math.max(0, 1 - Math.abs(distance) / bevel) ** 2 * 120;
      const index = (row * size + column) * 4;

      data[index] = 128 - Math.sign(x) * normalX * strength;
      data[index + 1] = 128 - Math.sign(y) * normalY * strength;
      data[index + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

const filters = [
  {id: 'ctrl-glass-card', strength: 29},
  {id: 'ctrl-glass-button', strength: 13},
];

export function GlassRefraction() {
  const [map] = useState(createBevelMap);
  if (!map) return null;

  return (
    <svg className="glass-filter-definitions" aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        {filters.map(({id, strength}) => (
          <filter key={id} id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={map} preserveAspectRatio="none" result="bevel"/>
            <feDisplacementMap in="SourceGraphic" in2="bevel" scale={strength}
              xChannelSelector="R" yChannelSelector="G"/>
          </filter>
        ))}
      </defs>
    </svg>
  );
}
