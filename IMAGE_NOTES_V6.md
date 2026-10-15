# Immagini corrette · Memento Food V6

15 ottobre 2026. Quattro immagini B create con imagegen in modalità modifica, usando la foto A corrispondente come riferimento. Sfondo nero, formato quadrato, nessun testo. Output poi convertiti in WebP; le fotografie A non sono state rigenerate.

Pulled bites, Straccetti e Pepite sostituiscono i tre WebP precedenti che avevano piatto e composizione diversi. Fondente sostituisce il PNG incompleto. Le altre coppie A/B restano quelle della V5, convertite in WebP.

## pulled

Riferimento: `assets/menu/pulled-a.webp` (PNG originale al momento della generazione).

Output: `assets/menu/pulled-b-v6.webp`.

Prompt finale:

```
Use case: precise-object-edit. Asset type: interactive food catalog A/B matched pair, square 1:1. The supplied photo is the edit target and exact spatial anchor. Create its B state by lifting food into the empty upper half. KEEP THE PLATE PIXEL-ALIGNED IN THE SAME POSITION, SIZE, perspective, camera angle, and illumination: a wide rectangular matte charcoal plate, rear corners near x=10% and 89%, y=54%; front corners near x=2% and 98%, y=95%. The plate is seen from a low three-quarter frontal angle, NOT overhead. Keep the pure black seamless background, soft studio lighting, appetizing realistic textures and existing food identity. Do not zoom or reframe. The whole plate stays in frame with black below it. Leave a small black safety margin at the top. No text, no hands, no utensils, no new dish or ingredients.
These are breaded pulled-pork croquettes, not chicken nuggets. Lift exactly three EXISTING whole croquettes from the back row into a gentle triangular composition at x=30%,50%,70%, y=23–43%, with subtle different rotations. Keep the two front cut halves exposing glossy shredded brown pork and the two front whole croquettes on the original plate in their exact original positions. Do not add eggs, raw meat, sauce cups, chili slices or extra croquettes. Same golden coarse breadcrumb texture, round shape and size as the reference.
```

## straccetti

Riferimento: `assets/menu/straccetti-a.webp` (PNG originale al momento della generazione).

Output: `assets/menu/straccetti-b-v6.webp`.

Prompt finale:

```
Use case: precise-object-edit. Asset type: interactive food catalog A/B matched pair, square 1:1. The supplied photo is the edit target and exact spatial anchor. Create its B state by lifting food into the empty upper half. KEEP THE PLATE PIXEL-ALIGNED IN THE SAME POSITION, SIZE, perspective, camera angle, and illumination: a wide rectangular matte charcoal plate, rear corners near x=10% and 89%, y=54%; front corners near x=2% and 98%, y=95%. The plate is seen from a low three-quarter frontal angle, NOT overhead. Keep the pure black seamless background, soft studio lighting, appetizing realistic textures and existing food identity. Do not zoom or reframe. The whole plate stays in frame with black below it. Leave a small black safety margin at the top. No text, no hands, no utensils, no new dish or ingredients.
These are golden, elongated crispy chicken strips. Lift exactly three EXISTING strips from the top of the pile into the black upper half at x=28%,53%,73%, y=23–43%, with a flowing diagonal arrangement and subtle varied rotations. Keep the remaining strips on the plate at their exact scale and positions. Show cooked chicken breading only. Do not add red peppers, eggs, lemon, raw chicken, sauce or flying crumbs. The same rectangular plate must stay completely unchanged.
```

## pepite

Riferimento: `assets/menu/pepite-a.webp` (PNG originale al momento della generazione).

Output: `assets/menu/pepite-b-v6.webp`.

Prompt finale:

```
Use case: precise-object-edit. Asset type: interactive food catalog A/B matched pair, square 1:1. The supplied photo is the edit target and exact spatial anchor. Create its B state by lifting food into the empty upper half. KEEP THE PLATE PIXEL-ALIGNED IN THE SAME POSITION, SIZE, perspective, camera angle, and illumination: a wide rectangular matte charcoal plate, rear corners near x=10% and 89%, y=54%; front corners near x=2% and 98%, y=95%. The plate is seen from a low three-quarter frontal angle, NOT overhead. Keep the pure black seamless background, soft studio lighting, appetizing realistic textures and existing food identity. Do not zoom or reframe. The whole plate stays in frame with black below it. Leave a small black safety margin at the top. No text, no hands, no utensils, no new dish or ingredients.
These are small oval golden chicken nuggets. Lift exactly three EXISTING whole nuggets from the back row into a gentle triangular arrangement in the upper black half at x=30%,52%,73%, y=23–44%. Keep all remaining front nuggets, especially the two front cut halves exposing white COOKED chicken, on the original plate in exactly the same positions. Do not add raw pink meat, eggs, peppers, or extra nuggets. Match the same coarse breadcrumb texture, color and oval nugget shapes.
```

## fondente

Riferimento: `assets/menu/fondente-a.webp` (PNG originale al momento della generazione).

Output: `assets/menu/fondente-b-v6.webp`.

Prompt finale:

```
Use case: precise-object-edit. Asset type: interactive food catalog A/B matched pair, square 1:1. The supplied photo is the edit target and exact spatial anchor. Create its B state by lifting food into the empty upper half. KEEP THE PLATE PIXEL-ALIGNED IN THE SAME POSITION, SIZE, perspective, camera angle, and illumination: a wide rectangular matte charcoal plate, rear corners near x=10% and 89%, y=54%; front corners near x=2% and 98%, y=95%. The plate is seen from a low three-quarter frontal angle, NOT overhead. Keep the pure black seamless background, soft studio lighting, appetizing realistic textures and existing food identity. Do not zoom or reframe. The whole plate stays in frame with black below it. Leave a small black safety margin at the top. No text, no hands, no utensils, no new dish or ingredients.
Explode only the BURGER vertically while its bottom bun remains anchored exactly on the left of the plate and the entire fries pile remains IDENTICAL on the right. Burger axis stays x=36% of the square. From bottom to top: bottom bun spread with red nduja at its original plate position; thick grilled beef patty with melting gorgonzola cheese lifted to y=59%; sun-dried tomatoes at y=43%; crisp bacon strips at y=31%; the same golden top bun at y=15%. Maintain the burger diameter from the original. Clear airy gaps between layers. Preserve every ingredient identity and the exact lower bread/fries/plate framing. No lettuce, fresh tomato, pickles, or extra cheese types. No duplication of burger layers.
```

