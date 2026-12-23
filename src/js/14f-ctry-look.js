/* Odwiedzone kraje na mapie MapLibre: jeden kolor, ledwo widoczny i znikający po przybliżeniu */
function cmPaint(light, sum) {
  const z = light ? [0.17, 0.11, 0.045] : [0.1, 0.065, 0.027];
  return {
    color: sum ? (light ? "#a58a66" : "#cfb591") : light ? "#5b7394" : "#93b4e0",
    opacity: ["interpolate", ["linear"], ["zoom"], 3.5, z[0], 4.5, z[1], 5.5, z[2], 6.5, 0]
  };
}
