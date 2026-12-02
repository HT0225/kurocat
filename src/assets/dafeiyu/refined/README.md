# 大肥鱼·精绘

以用户提供的三视图为设计基准，以小小桌宠的大肥鱼立绘和动作帧复核角色特征。立绘、表情和肢体图集均由 Codex 内置 ImageGen 生成。

| 素材 | 用途 |
| --- | --- |
| `idle.png` | 全身常态立绘，含鲸鱼围裙、裙边金线、双叶鲸尾 |
| `body.png` | 身体底图，供动画叠加袖子和尾巴 |
| `blink.png`、`shy.png`、`happy.png` | 全身表情源图 |
| `drowsy.png`、`asleep.png`、`awake.png` | 眯眼、打盹和醒来时的全身表情源图 |
| `closing.png`、`opening.png` | 接近闭眼和半睁眼的过渡源图 |
| `limbs.png` | 从左到右为左袖、右袖和鲸尾鳍 |

`runtime/` 存放半尺寸 WebP。表情取自源图的 `(364, 380, 430, 280)` 区域，根据键鼠状态叠在底图上。

精绘版在闲置约 30 秒后眯眼，约 3 秒后低头打盹，收到键鼠操作时恢复。鼠标移动时，瞳孔先跟随，头部姿势随后轻摆。快速连续打字进入开心状态时，会冒出最多三颗泡泡。

参考「小小桌宠」蓝毛小女仆的动作，给精绘版加入三个用现有分层素材渲染的动作。闲置约 6 秒时抬手张望，约 14 秒时托腮并冒出小泡泡，点击角色本体时抬手打招呼。打字、尾巴拍键和密码模式有优先权。

动画鲸尾沿用原版大肥鱼的曲线和触键朝向，尾柄加粗后从精绘版的右腰接出。双叶鳍面参考三视图重绘，一叶上挑、一叶外展，并保留深海蓝渐变和鳍条。鲸鳍落到键帽后短暂停留，长按时保持接触，松键后回收。肢体图集中的鲸鳍保留作造型参考。

鳍面参考三视图加宽上鳍和外展叶，鳍条由深色鳍根向两侧展开。绘制时复用鳍面轮廓和鳍条路径。

## ImageGen 提示词

### master

Use case: identity-preserve. Asset type: master KuroCat BigFish desktop pet redraw. Image 1 is the exact three-view turnaround reference; isolate the FRONT VIEW only. Image 2 is supporting reference for the identity and existing desk silhouette. Repaint the same adorable whale-maid, front-facing full body, preserve the exact original chibi proportions, bent ahoge, big ocean-blue gradient eyes and gentle curious face, long deep indigo hair fading smoothly to true sea blue, fin-shaped ears with white frilled undersides and the blue bow on viewer right, white layered scalloped maid bonnet and matching bright white apron with a simple blue whale and three little droplets, navy period-style layered dress, thin warm-gold embroidered hem with legible shell and wave motifs, gold waist bows and tiny Mary Jane shoes. Preserve the characteristic waist-attached whale tail on viewer right, compact with two broad unequal-perspective blue flukes, soft radiating fin rays. Refine the line quality, embroidery, lace and lighting with polished precise 2D hand-painted anime cel colors; retain strong readable volumes at very small scale and softly lit pale cheeks. Give her a calm tiny closed-mouth smile with open eyes. Single front-facing figure tightly framed, all feet, tail, ears and bonnet visible, real transparent background and clean edges. No lettering, background, ground shadow, keyboard, variants, closeups, other characters or new accessories.

### body

Use case: precise-object-edit. Asset type: detachable animated BigFish body base. The provided image is the exact neutral master. Preserve its pose, viewpoint, pixel framing and scale, her face and blue irises, bonnet, fin-shaped ears, right-side blue bow, matching hair shape and gradients, all frills and navy costume, port-side hair loops, little gold shell embroidery, blue whale apron design and tiny shoes. Remove both arms completely: remove navy sleeves and both hands between the shoulder attachment and hands, retaining the upright apron straps and embroidered bodice. Remove the entire double fluke at lower viewer right, cleanly reconstruct missing hair and skirt outline as needed. Let the hair and dressed torso edge remain visible naturally. Keep the whole character framed exactly as in the supplied image, with actual alpha transparency, no shadows, props or text.

### blink

Use case: identity-preserve. Edit this exact transparent BigFish master for a natural blink. Close both eyes, with soft lowered gently arced dark navy lids, natural fringe overlap; keep the tiny closed-mouth smile and same cheeks. Preserve all contours, framing, outfit, bonnet, fin ears, blue bow, hair and whale tail in the same position as the input. True transparency. Nothing else added.

### shy

Use case: identity-preserve. Edit this exact transparent BigFish master for shy typing focus. Keep big ocean blue irises; point the gaze very slightly down, soften the brows, add rose blush and a tiny shy coy mouth. Keep her head and original position, hair silhouette and highlights, maid outfit, bonnet, ears and attached tail perfectly aligned to the input. True transparency. No symbols or props.

### happy

Use case: identity-preserve. Edit this exact transparent BigFish master for excited typing success. Give her expressive crescent closed eyes, gentle pink blush and a small joyful open mouth. Keep her original chibi face shape and all hair, outfit, tail silhouette, pose, scale and position aligned to the master. Keep the original clean pastel/ink style. Actual transparent background. No floating hearts, text or props.

### parts

Use case: precise-object-edit. Asset type: isolated drawable sleeve and whale-tail parts for KuroCat. Image 1 is exact reference for the character clothing and fluke shown across three angles, image 2 supports the existing identity. Draw exactly three disconnected parts in a horizontal atlas on a truly transparent canvas, equal transparent gutters, far from edges. Left side: viewer-left navy maid sleeve with the actual shape and soft indigo folds, thin gold cuff line and tiny gold button, scalloped ivory lace cuff and a compact chibi lightly closed pale hand, oriented shoulder at top and fingers below. Center: matching viewer-right sleeve, separate mirror anatomy, same garment and dimensions. Right side: only one detached whale tail with a slender connected navy root entering at the bottom-left and a single large fluke divided into two blue leaves at a natural angle, with a clear notch between both lobes, dark ink contours and rich deep-to-light sea-blue radial details matching the back view. Preserve chibi hand-drawn anime line work, compact proportions and navy/ocean-blue colors, no visible joints or cut marks. No torso, hair, face, body, text, labels, guides, floor, shadow, keyboards or extra objects.


### drowsy

The supplied transparent image is the exact master sprite for BigFish. Make a single new expression frame in that same exact pose, framing, viewpoint, lighting and palette. Change only the face: ocean-blue eyes half-lidded and gently drooping, a calm sleepy gaze downward with eyelids covering the upper half of the irises, tiny relaxed closed mouth. Same cheek shape, bangs, weight, and geometry. Preserve the exact blue whale maid identity, head dress, hair, eyes, nose, right blue bow, frills, dress, hands and tail. Do not move the head or change any costume details. Genuine alpha transparency, no props, text, Z symbols or background. Facial artwork will be composited over the master; keep eyebrows, hair and both eyes registered.

### asleep

Edit the exact transparent master sprite of BigFish to make one quiet sleeping face frame for a chibi desktop pet. Her face stays at its exact angle and scale, softly closed eyes with gentle short relaxed down-curved lashes and a small softly open oval breathing mouth, subtle blush. Change only the eyes, brows and mouth. Keep the fringe outline, eyes' location, face size, colors, lighting, pose, entire blue whale maid body and tail fixed in position. Transparent background. No symbols, text, accessories, or additional poses.

### awake

Edit the exact transparent BigFish master sprite for a single frame briefly surprised awake. Same rich marine-blue irises, slightly widened awake eyes, lifted eyebrows and tiny small rounded open mouth. Make the reaction subtle and endearing. Preserve the original bangs, cheek outline, face size, blue bow, maid hood, hair shape, body, pose, lighting and full canvas framing exactly. Actual alpha transparency. No motion lines, symbols, tears, words, props or extra pose. This is a face patch and must align with the master.


### closing.png

Identity-preserving face expression edit. Image 1 is the exact registered master for BigFish, the navy-to-ocean-blue chibi whale maid, white bonnet and apron, ruffled fins and blue bow. Image 2 is the existing expression endpoint, for geometry and color guidance. Make a single intermediate face sprite in the exact same canvas, framing, pose and head position as image 1. Change only brows, eyelids and tiny mouth. The upper eyelids are almost closed, with just a narrow 12–20% sliver of the original irises showing under the dark lashes. Brows are down and relaxed. Give her a tiny soft round breathing mouth, the same shape and location as the sleeping endpoint. Expression falls between drowsy and asleep; no change to head position. Keep all hair strands, bangs, cheek contours, iris color, clothes, accessories, sleeves, tail and body fixed. Reference image 1 governs coordinates. Real alpha transparency, no background, no symbols, no lettering, no motion streaks, no props.

### opening.png

Identity-preserving face expression edit. Image 1 is the exact registered master for BigFish, the navy-to-ocean-blue chibi whale maid, white bonnet and apron, ruffled fins and blue bow. Image 2 is the existing expression endpoint, for geometry and color guidance. Make a single intermediate face sprite in the exact same canvas, framing, pose and head position as image 1. Change only brows, eyelids and tiny mouth. The upper eyelids just lifted, revealing about 50–60% of the original amethyst or ocean-blue irises. Eyes are trying to focus, with a subtle lifted inner brow and the same tiny round parting of the lips as the awakened endpoint. It must look halfway between closed sleeping eyes and fully open newly-woken eyes. Keep all hair strands, bangs, cheek contours, iris color, clothes, accessories, sleeves, tail and body fixed. Reference image 1 governs coordinates. Real alpha transparency, no background, no symbols, no lettering, no motion streaks, no props.

