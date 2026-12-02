# 白龙繁饰造型素材

以提供的白龙 JPG 为原图。透明 PNG 通过 Codex 内置 ImageGen 生成，保留了分节龙角、旋花流苏、披袖、叠裙、蝠翼和画面左侧的鳞片卷尾。

| 文件 | 用途 |
| --- | --- |
| `idle.png` | 睁眼微笑的全身立绘 |
| `blink.png` | 闭眼表情，可用于眨眼或遮眼 |
| `shy.png` | 垂眼脸红的全身立绘 |
| `happy.png` | 闭眼笑、露小虎牙的全身立绘 |
| `tired.png` | 白眼、流口水的全身立绘 |
| `drowsy.png`、`asleep.png`、`awake.png` | 半眯眼、闭眼打盹和刚醒时的表情源图 |
| `closing.png`、`opening.png` | 接近闭眼和半睁眼的过渡源图 |
| `body.png` | 可分层渲染的躯干，保留头发、翅膀和裙装 |
| `limbs.png` | 左袖与手、右袖与手、鳞片尾巴 |

全身图与躯干画布为 1007 × 1562。表情切换时可以在同一个躯干图上叠加脸部区域，保持翅膀、披袖和服装稳定。

KuroCat 使用 `runtime/` 内的半尺寸 WebP 躯干和肢体图集。表情 WebP 取自原图的 `(260, 500, 480, 332)` 区域，再缩为 240 × 166。卷尾从图集采样原有鳞片纹理，纹理随右腰发出的曲线变形，拍键时只有尾尖落在键盘上方。

## 绮装新版

运行时使用 `runtime/v2/` 的躯干和脸部图块，袖子和右侧卷尾继续使用 `runtime/limbs.webp`。新版脸部裁切区域为原画坐标 `(258, 524, 488, 306)`。

右尾的根部固定在右腰，待机时向上卷起。拍键时外侧弧段展开，尾端约在第 170 毫秒轻压键面，随后卷回。连按期间让当前动作完整收尾，再拍最后一个等待的键。

| 表情 | 触发 |
| --- | --- |
| 观望 | 连续闲置 6.5 到 10 秒 |
| 专注 | 2.8 秒内有至少 4 次按键，并仍在打字 |
| 傲娇 | 鼠标交互后约 1.75 秒，或进入脸红的中等打字强度 |
| 困倦 | 连续闲置 15 到 20 秒 |
| 累趴 | 连续闲置 20 到 31 秒，或首次进入高强度打字、收到摸头反馈时显示 4.2 秒 |
| 睡着与醒来 | 闲置 31 秒后闭眼入睡，键鼠活动触发约 1 秒的醒来表情 |

旧版全身立绘和旧脸部图块保留为素材档案。绮装版的「开心」脸、抬袖和星光已从运行时移除。密码遮眼优先于这些表情。

肢体图集为 2172 × 724。以下裁切矩形包含透明边距，坐标以图集左上角为原点。

| 部件 | X | Y | 宽 | 高 |
| --- | ---: | ---: | ---: | ---: |
| 画面左手 | 210 | 145 | 287 | 461 |
| 画面右手 | 885 | 145 | 285 | 461 |
| 卷尾 | 1416 | 192 | 623 | 399 |

## ImageGen 提示词

### idle.png

Use case: precise-object-edit. Asset type: master character sprite for KuroCat. Image 1 is the exact reference and edit target. Preserve this specific chibi white dragon girl’s costume, silhouette, pose, and rendering with near pixel-level fidelity. Keep the pale lavender scalloped segmented dragon horns, curled ahoge, long wavy silver-white hair, pointed ears, woven knot hair ornament and its hanging tassel on viewer right, two fully visible outstretched bat wings, ornate high-collar white and pale lilac dress, billowing off-shoulder sleeves, twin waist knots and tassels, asymmetric layered embroidered skirt, garters, knot shoes, and scaly curl tail at viewer left. Preserve the original fine dark-lilac outlines, pale flat anime colors, hands and full front-facing chibi proportions. Change only her exhausted expression into a natural sweet relaxed closed-mouth smile, with large clear amethyst purple irises and small crisp highlights, no drool and no blue under the mouth. Remove the white background to real transparency, including in the gaps around wings, hair and costume. Single full body, straight-on, same stance, same centering, generous but modest clear margin around dragon horns, both wings and tail. No props, floor, shadow, text, outline border, redesign, 3D render, or cropped elements.

### blink.png



### shy.png



### happy.png



### tired.png

Use case: background-extraction. Asset type: transparent expression reference for KuroCat, exhausted white dragon. Image 1 is the edit target and exact reference. Preserve the original line art, coloring, stance, full body and entire facial expression, including blank white eyes, warm blush, wavy open mouth and two pale blue drool drops. Keep both segmented frilled horns, ahoge, the silver Celtic-knot tassel at viewer right, full pale-lavender wing span, both arms and ornate white dress with its tassels, shoes, and the existing scaly tail curling on viewer left. Change only the pure white surroundings to a true transparent background including gaps. Preserve opaque near-white hair and white fabric. Do not add another character, extra motion marks, text, shadows, new outlines, a canvas border or any props. Maintain centered full body with no cropped horns, wings or tail.

### body.png



### limbs.png

Use case: precise-object-edit. Asset type: removable limb parts atlas for a KuroCat 2D desktop pet. Reference 1 shows the exact lavish white-and-pale-lavender chibi dragon outfit. Draw only three detached parts, in a single horizontal row on a fully transparent wide canvas, with large transparent gutters and padding. Left cell: the character's viewer-left arm with the original flared white off-shoulder sleeve, shoulder floral trim, delicate lavender shadow, rounded bare hand, closed fingertips. Center cell: the matching viewer-right arm and hand, independently drawn, equivalent length and matching original right sleeve. Both arms extend straight down with shoulders at the top and the hands below, showing enough shoulder for an animation pivot. Right cell: only the entire pale-lavender scaly dragon tail, with a broader root on the right and the original hook curling up toward viewer-left, with wide scales visible. Faithfully match the reference's hand-painted fine anime line art, silver-white fabric, light purple shadows, skin, contour colors, and delicate outfit decoration. No body, head, face, wings, detached decorations, lettering, guides, boxes, shadow, interface, or background. No part should touch another or be cut off.


### drowsy.png

Edit the exact alpha-transparent Ornate White Dragon Girl master for a single drowsy expression sprite. Change only the face. Her upper eyelids droop gently over half of both big amethyst irises, sleepy focus below eye level, tiny relaxed closed mouth, faint natural cheek blush. Keep the exact head angle, face placement and scale, eye locations, fringe contours and pale lavender hue. Preserve silhouette, pose, hands, lavender scalloped horns, hair curl, woven knot ornament and tassel on viewer right, both bat wings, white embroidered dress and left scaly curled tail. The frame must register precisely to the input. Single subject, genuinely transparent alpha, no text, Z marks, props, symbols or background.

### asleep.png

Edit the exact alpha-transparent Ornate White Dragon Girl master for one peacefully sleeping expression sprite. Change only the eyes, eyebrows and mouth: fully closed softly relaxed eyelashes, subtle flushed cheeks and a tiny oval breathing mouth. Keep the same cheeks and head angle, same hair and bangs, face proportions and position. Preserve pose and all other pixels as much as possible, including her original pale white-lilac hair, horns, woven knot and tassel on viewer right, bat wings, hands, embroidered dress and curled scaly tail on viewer left. This will be a patch over the original face, so align all edges closely. True transparent background. No lettering, cartoon Zs or props.

### awake.png

Edit the exact alpha-transparent Ornate White Dragon Girl master for one just-woken expression sprite. Change only her facial expression: clear wider amethyst eyes, eyebrows gently raised a little in the same region, a small rounded parted mouth, shy warm cheeks. Subtle surprised recognition, not frightened. The face is to be composited over the exact original coordinates, so keep her fringe outline, hairstyle, camera angle, head size, position and all outline edges fixed. Preserve eyes and original color identity, horns, woven knot hair tassel on viewer right, both wings, standing pose, sleeves, embroidered white dress and scaly tail unchanged. Genuine alpha-transparent background and no text, motion lines or props.


### closing.png

Identity-preserving face expression edit. Image 1 is the exact registered master for Ornate White Dragon Girl, the pale-lilac white-haired chibi dragon with curved horns, right-hand knot tassel, purple eyes and white embroidered dress. Image 2 is the existing expression endpoint, for geometry and color guidance. Make a single intermediate face sprite in the exact same canvas, framing, pose and head position as image 1. Change only brows, eyelids and tiny mouth. The upper eyelids are almost closed, with just a narrow 12–20% sliver of the original irises showing under the dark lashes. Brows are down and relaxed. Give her a tiny soft round breathing mouth, the same shape and location as the sleeping endpoint. Expression falls between drowsy and asleep; no change to head position. Keep all hair strands, bangs, cheek contours, iris color, clothes, accessories, sleeves, tail and body fixed. Reference image 1 governs coordinates. Real alpha transparency, no background, no symbols, no lettering, no motion streaks, no props.

### opening.png

Identity-preserving face expression edit. Image 1 is the exact registered master for Ornate White Dragon Girl, the pale-lilac white-haired chibi dragon with curved horns, right-hand knot tassel, purple eyes and white embroidered dress. Image 2 is the existing expression endpoint, for geometry and color guidance. Make a single intermediate face sprite in the exact same canvas, framing, pose and head position as image 1. Change only brows, eyelids and tiny mouth. The upper eyelids just lifted, revealing about 50–60% of the original amethyst or ocean-blue irises. Eyes are trying to focus, with a subtle lifted inner brow and the same tiny round parting of the lips as the awakened endpoint. It must look halfway between closed sleeping eyes and fully open newly-woken eyes. Keep all hair strands, bangs, cheek contours, iris color, clothes, accessories, sleeves, tail and body fixed. Reference image 1 governs coordinates. Real alpha transparency, no background, no symbols, no lettering, no motion streaks, no props.

