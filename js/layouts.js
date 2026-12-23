// House floor plans. Every house: a hall along x (z -1..1), one row of rooms above (z -7..-1) and one below (z 1..7).
// Row entries are [roomType, width]; each row adds up to 2*W. Types: kid, parents, bath, living, kitchen, den, play.
export const LAYOUTS = [
  { name: 'Bungalow', W: 10, top: [['kid', 6.5], ['kid', 6.5], ['parents', 7]], bottom: [['living', 12], ['kitchen', 8]] },
  { name: 'Saltbox', W: 10, top: [['parents', 6.5], ['bath', 3.5], ['kid', 5], ['kid', 5]], bottom: [['kitchen', 8], ['living', 12]] },
  { name: 'Long Ranch', W: 11.5, top: [['kid', 6], ['play', 5], ['kid', 6], ['parents', 6]], bottom: [['den', 5], ['living', 10], ['kitchen', 8]] },
  { name: 'Cottage', W: 8, top: [['kid', 6], ['parents', 6], ['bath', 4]], bottom: [['living', 9], ['kitchen', 7]] },
  { name: 'Split-Level', W: 10, top: [['living', 11], ['kitchen', 9]], bottom: [['kid', 6], ['bath', 3.5], ['kid', 5], ['parents', 5.5]] },
  { name: 'Big Family Home', W: 11, top: [['kid', 5.5], ['kid', 5.5], ['kid', 5.5], ['parents', 5.5]], bottom: [['kitchen', 7], ['den', 5], ['living', 10]] },
];
export const kidCap = (w) => (w >= 6.3 ? 3 : w >= 4.8 ? 2 : 1);
