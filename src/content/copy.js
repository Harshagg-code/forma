// All UI copy for scenes 1-2. Edit text here.
export const COPY = {
  hint: 'WASD to move · Click to look',
  scan: {
    prompt: 'Begin your Face Fit analysis',
    analysing: 'Analysing…',
  },
  result: {
    title: 'Face Fit Score',
    outOf: '/100',
    metrics: [
      { label: 'Facial symmetry', value: 71 },
      { label: 'Facial proportions', value: 64 },
      { label: 'Contour definition', value: 62 },
      { label: 'Trend alignment', value: 58 },
    ],
    improvements: 'Personalised improvements are available.',
    cta: 'Design your ideal',
  },
  design: {
    heading: 'Design your ideal',
    hint: 'Choose a face',
    options: [
      { id: 'refined', name: 'Refined', score: 82, line: 'Softer symmetry, quietly balanced.' },
      { id: 'elevated', name: 'Elevated', score: 91, line: 'Sharper contours and a lifted profile.' },
      { id: 'signature', name: 'Signature', score: 98, line: 'A one-of-one face, entirely yours.' },
    ],
    confirm: 'Confirm design',
  },
}
