// the site's arrow: Eva's solid triangle (349 x 317, tip on the right), cut
// out of a box with clip-path so it fills like the words do: the ink colour
// at rest, the hair's electric gradient on hover (v2.css). dir turns it to
// point left (back) or down (to the list).
export default function Pointer({ dir = 'right', className = '' }) {
  return <span className={`pointer pointer-${dir} ${className}`.trim()} aria-hidden="true" />;
}
