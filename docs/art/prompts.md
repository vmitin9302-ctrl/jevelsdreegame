# Долина Яблоневого ручья

Палитра объединяет изумрудную листву, тёплый мёд, светлый пергамент и сливовые тени. Свет падает слева сверху.
У деревьев и построек округлые силуэты. Цвет различается и по форме камня. Крупные блики хорошо читаются на телефоне.

[Полные промты и ограничения](asset-manifest.json) записаны для каждой иллюстрации. При генерации объединяем prompt и negative, сохраняем прозрачность. Размеры и альфа-канал сверены с файлами. Для значков PWA один и тот же квадратный оригинал сохранён в PNG со сторонами 64, 128, 192, 256 и 512 пикселей. У значка maskable отдельный оригинал с полями. Надписи интерфейса и название на рамке логотипа накладываются шрифтом.

## Расширение

До генерации составлена смета `timber.plan` в реестре. Запланировано 13 атласов и 6 новых панорам. Для 24 объектов учтены 54 дизайна, по три ступени на дизайн. Общие украшения позволяют собрать 162 вида без дублирования файлов. Объекты с ключами `building_design_stage` перечислены в `timber.designs` с указанием исходного кадра и переднего плана. Сцены двух триптихов разделены на шесть портретных изображений.

При запросе отдельного оригинала используйте поле `prompt` листа и ограничение `negative`. Для листа пород в каждой строке слева помещается голова, справа — туловище. Для миниатюр ферм оставляйте прозрачные промежутки и вид под углом сверху. Инструмент ImageGen не вернул числовой seed этих иллюстраций. Точные файлы хранятся в Git, буквальное совпадение при повторной генерации не гарантируется.

## Релиз 1.1

В реестре 45 файлов. Пара arrival и revival рассказывает о высохшем ручье и встрече с Искрой. Из второй картины получены вертикальные заставки. Пустая рамка logo оставляет центр под живую надпись Jevels Dree. Версия maskable-512 сохраняет мотив рубина и цветков яблони, с широким бирюзовым полем. Для всех записей сохранены поле prompt и отрицательные ограничения. Seed игрового генератора не связан с генерацией иллюстраций.

## Долина · 1.3.0

Встроенный ImageGen. Полные запросы и ограничения сохранены в реестре. В `wonders` 16 прозрачных кадров по 156×156. Первый ряд содержит садовника, библиотекаря, Цаплю и Барсука. Второй и начало третьего — фонарь, дорожка, скамья, пруд, тележка и арка. Затем корона и кубок. Внизу три окраски детёнышей и дух. Для трюков используются части с листов `pets0–4`. Картина `spring` показывает возвращение воды к мельнице. Сжатие в WebP выполняется при упаковке.

## Оправа и кристаллы · 1.4

### logo · Рисованный логотип Jevels Dree

Create a finished original high-end casual mobile game logotype on a fully TRANSPARENT background. Wide horizontal 3:2 framing, one central compact wordmark. The exact English text must be “Jevels Dree” (J-e-v-e-l-s then D-r-e-e). Two tightly stacked lines: Jevels on top, Dree below, both equally large and fully legible as miniature. No other words. Chunky rounded curving storybook serif letters with bold thick cream and bright honey gold bevels, highlights from upper left, dark burnt sienna facets along the sides, rich deep teal-green raised outer enamel keyline and warm gold leaf edging. Slight jaunty tilt. On the crown a beautiful large single luminous faceted emerald flanked by two glossy fresh green apple leaves. A few tiny apple blossoms, twinkling points and bright gilt flourishes accent only the left and right edges, symmetrical balance. Sunlit magical spring garden theme, meticulously hand-painted, jubilant, juicy artistic polish and confident bold graphic shapes. Entire silhouette visible. Do not use the letter w, spells "Jevels Dree". No landscape, plaque, ribbons, no backdrop, no badges or extra emblems. HD, no watermark.

### gems · Кристаллы, предметы, ресурсы и инструменты

Original match-three gem art. Redraw ONLY the six colored gemstones from the reference at much higher resolution, for a landscape 3 columns by 2 rows transparent game atlas. EXACTLY six objects floating separately, centered in equally sized square tiles. Top three at y=25%: 1 ruby red heart, 2 round sapphire cobalt blue circle, 3 square emerald green. Bottom three at y=75%: 4 pointed golden-yellow diamond rhombus, 5 purple amethyst hexagon, 6 vivid tangerine-orange teardrop. Keep this precise order. Each is one chunky vivid faceted crystal, fills 85 percent of its tile. Crisp dark narrow outline with a colored rim, gorgeous vibrant internal luminescence and refracted light from bottom right through clear central facet. Dazzling white tiny four point sharp star glint upper left. Few, very decisive, broad, readable facets, balanced similar size and highlights between gems, perfect silhouette readable at 36px. Straight-on orthographic front view. Translucent glass color with candy polish, dramatic contrast between rich dark inner edges and highlights. Full real transparency outside each object. No writing, frames, other objects, symbols, gradients outside gems, no borders, cell lines or cast shadows. Premium polished mobile puzzle game.

### panel · Рамка карточки из девяти частей

Original finely finished 2D mobile game UI element, one SQUARE nine-slice creamy parchment panel on a transparent background, front-on orthographic. Each side straight, very gently rounded corners. Fill 96% of square image leaving a thin clear margin. Premium cozy summer storybook game style. An elegant thin raised warm brown carved pearwood frame with double gold fillet outlines encloses a completely EMPTY softly luminous pale ivory centre, ever so slightly warmer on the very edges, minimal texture. Extremely restrained crisp detailing. At each of the four corners a delicate small gold scrollwork accent with two shiny dark green leaves and a single five-petal pink apple blossom, maximum 12 percent of image width. No decorations on straight edges. All four sides must be straight and symmetrical for nine-slice stretching. Gentle warm directional light from upper left and thin umber shadow outlines. Lots of clean empty warm cream space. No typography, no lines, no buttons, no dividing marks, no characters, no objects in middle, no perspective tilt or visible backdrop. Entire frame fully visible, alpha transparent outside, no extra objects.

### cheer · Портреты Миры и Искры для комбо и победы

In the visual style of this portrait reference, prepare a brand new 2 by 2 character portrait atlas, transparent PNG square. Four separate heads only. No body parts below chins, no frames, no typography. Four equally sized spacious tiles. In each tile center a fully visible character head leaving 7% margin all around. Upper row: SAME cheerful auburn-haired gardener girl in the SAME flowered straw hat with emerald bow, freckles, chestnut curls. Upper LEFT head has closed crescent eyes and is laughing in joy with open-mouth brilliant happy smile. Upper RIGHT head is delighted with wide shining amber eyes and little round surprised mouth in awe. Lower row: SAME extremely cute small cream magical fennec fox fairy spirit, leafy sprout between tall mint tipped pointy ears. Lower LEFT head fox with joyful happy closed smiling eyes laughing, lower RIGHT same fox excited with big sparkling amber eyes and delighted happy open mouth. Rich, bright, crisply painted, summer golden light from the top left, elegant precise outlines and confident expressive silhouettes, cutouts for 2-D skeleton for a premium storybook casual game. Ensure the art of all four heads is fully separated by empty transparency. No outlines of tiles, no extra symbols, neck, bust or limbs. Transparent background. Match the faces to the supplied concept.

### glints · Общий атлас частиц, спецфигур, ленточки, венков и короны

SQUARE, production-ready premium transparent game texture atlas. EXACTLY 16 individually isolated magical visual effects game sprites on a transparent background. Arrange into a STRICT RECTANGULAR GRID OF 4 COLUMNS and 4 ROWS. Each object centered in one square cell. Leave a safe transparent gutter around every sprite, no overlap. Match-3 fantasy enchanted garden with jewel-like highlights. Each icon readable in miniature. No visible grid, no letters or words.
ROW 1 left to right: (1) a thin blazing horizontal laser beam of white and mint light with comet-shaped ends (2) round magical bright white and gold explosion flash with long rays (3) perfectly circular expanding clean fiery golden shockwave ring with a big TRANSPARENT center (4) fine mint green four point sparkle with a soft glimmer.
ROW 2: (5) two bold triangular solid bright white and gold arrowheads pointing OUTWARDS to left AND right linked by a white luminous horizontal stripe (6) a polished charcoal spherical BOMB with glowing golden star emblem and burning fuse (7) gorgeous spherical glossy rainbow marble with vibrant colorful swirls and bright sparkles (8) perfect circular ring of sparkling rainbow light with entirely transparent center.
ROW 3: (9) chunk of sparkling icy diamond shard (10) cloud puff of soft white and pale yellow smoke (11) bright golden soft round blurry orb of light (12) one curved pink apple blossom petal.
ROW 4: (13) empty dark teal green wavy satin horizontal award ribbon banner, elegant thin gold edges, no text (14) round silver laurel wreath open center (15) shiny ornate round gold laurel wreath open center (16) miniature radiant golden royal crown with emerald jewel.
One separate sprite per square. Painted crisp AAA quality. No numbers, no writing or characters, no backdrop or drop shadows. Consistent light top left. Exactly FOUR in each row of FOUR rows. PNG with alpha.

## worksite · Площадка, строительные леса, корзина для яблок и ведро колодца

Original cozy fantasy orchard game asset atlas, exactly FOUR SEPARATE sprites in a strict 2 columns x 2 rows SQUARE contact sheet. Transparent background. One distinct object in each of FOUR equal square cells. Each centered at 25% or 75% of the image width and height, generous clear alpha margins around EACH object including at the center. The 2 by 2 grid has no visible lines or borders. Bright warm hand painted gouache, amber wood, moss green, tiny cream flowers, brass accents, soft light from top left, three-quarter farm game aerial perspective, rich simple silhouette and crisp highlights, enough contrast to read at 48 px, polished storybook miniatures.
TOP LEFT: empty woodland building lot. A square patch of bare earthy ochre soil with grass around the edges, four short wooden survey stakes on the corners connected by white cord. No house or sign.
TOP RIGHT: a small building visibly under construction, tall incomplete timber house frame, scaffolding, a ladder leaning against it, wooden planks stacked on the ground, no finished roof. Warm light.
BOTTOM LEFT: an EMPTY open honey-colored wide wicker harvest basket without a handle, large dark open mouth, 3/4 front, large and chunky, no contents, tiny emerald bow. For catching apples from above.
BOTTOM RIGHT: a little wooden well bucket with arched metal handle and visible sparkling blue water inside, three-quarter view. Separate prop with NO well, NO ground.
No letters, words, numbers, people, grid, frame or scenery. Only four clean separated spot objects. PNG alpha.
