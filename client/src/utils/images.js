// Real Unsplash photography (Unsplash License – free for commercial use).
const img = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMAGES = {
  hero: img('photo-1542838132-92c53300491e', 1400),
  delivery: img('photo-1588964895597-cfccd6e2dbf9'),
  store: img('photo-1604719312566-8912e9227c6a'),
  produce: img('photo-1579113800032-c38bd7635818'),
  fruits: img('photo-1610832958506-aa56368176cf', 900),
  shopper: img('photo-1628102491629-778571d893a3', 900),
};
