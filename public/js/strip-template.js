// THE PHOTOSTRIP DESIGN. This is the only file to change for a new design.
//
// Put your picture beside index.html, then set:
//   width, height : its size in pixels
//   background    : a picture drawn UNDER the photos (this one), or
//   overlay       : a PNG with see-through windows drawn OVER the photos
//   slots         : where the three photos go. All three must be the same size;
//                   the live camera view takes its shape from them.
export const template = {
  width: 1366,
  height: 4098,
  paper: '#14104a',
  background: 'strip-new-year-2027.jpg',
  overlay: null,
  slots: [
    { x: 135, y: 980, w: 1096, h: 906 },
    { x: 135, y: 1914, w: 1096, h: 906 },
    { x: 135, y: 2850, w: 1096, h: 906 },
  ],
  // Today's date as MM/DD/YYYY; null for none. y is the line the numbers sit on.
  date: { x: 157, y: 944, font: '400 42px Urbanist', color: '#ffffff' },
};
