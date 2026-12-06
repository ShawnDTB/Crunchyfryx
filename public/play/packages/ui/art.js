import { sprites } from './sprites.js?v=private3';
// Rascal can replace these temporary illustrations one at a time.
function pixelArt(id, className) {
  return '<img class="'+className+' pixel-art" alt="" draggable="false" src="'+sprites[id]+'">';
}
export function heroArt() {
  if (sprites.mascot) return pixelArt('mascot','ff-mascot');
  return `<span class="ff-mascot" aria-hidden="true"><span class="ff-stage">
    <i class="ff-shadow"></i>
    <i class="ff-boot ff-boot-left"></i><i class="ff-boot ff-boot-right"></i>
    <i class="ff-carton-back"></i>
    <span class="ff-spuds"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
    <i class="ff-arm ff-arm-left"></i><i class="ff-arm ff-arm-right"></i>
    <span class="ff-sleeve"><i class="ff-paper"></i>
      <i class="ff-eye ff-eye-left"></i><i class="ff-eye ff-eye-right"></i>
      <i class="ff-cheek ff-cheek-left"></i><i class="ff-cheek ff-cheek-right"></i>
      <i class="ff-smile"></i><i class="ff-fold"></i>
    </span>
    <i class="ff-spark ff-spark-big"></i><i class="ff-spark ff-spark-small"></i>
  </span></span>`;
}

const upgradeShapes = Object.freeze({
  basket: '<i class="fu-handle"></i><i class="fu-basket"></i>',
  peeler: '<i class="fu-grip"></i><i class="fu-frame"></i><i class="fu-blade"></i>',
  seasoning: '<i class="fu-shaker"></i><i class="fu-label"></i><i class="fu-cap"></i>',
  fryer: '<i class="fu-steam"></i><i class="fu-well"></i><i class="fu-machine"></i><i class="fu-dials"></i>'
});

export function upgradeArt(id) {
  if (Object.hasOwn(sprites,id)) return pixelArt(id,'ff-upgrade-art');
  if (!Object.hasOwn(upgradeShapes, id)) return '';
  return `<span class="ff-upgrade-art" aria-hidden="true"><span class="fu-stage fu-${id}-art">${upgradeShapes[id]}</span></span>`;
}
