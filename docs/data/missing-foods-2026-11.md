# Missing everyday foods, Nov 2026 (gap audit)

Everyday UK foods people log that the built-in database did not have, checked on 30 Nov 2026 against every built-in name and alias through the shared search (`searchFoods` in `src/screens/food/foodModel.ts`, the same ranking web and native use). Source list: the UK CoFID 2021 workbook (McCance and Widdowson, 2,887 foods in the "1.3 Proximates" sheet), read group by group, plus the foods the NDNS reports as most commonly eaten. Benn found oyster sauce, Yorkshire pudding and scrambled eggs missing; those were added earlier (`food-audit-2026-11-eggs-yorkshire.json`).

## Counts

- 470 everyday foods checked (the two lagers, sourced from brand labels, are listed under Drinks); before this batch, plain searches for most of them returned nothing or only a chain's item.
- **156 added in batch 1**: 153 from CoFID (`src: 'cofid:<code>'`, values exactly as CoFID gives them) and three lagers from the brands' UK specifications (CoFID's lager reads about 25% low). Audit: `food-audit-2026-11-everyday.json`.
- 276 more that CoFID covers, for later batches.
- 15 were already in the database (a takeaway or curry-house entry on the same CoFID row), so not added again; 6 of them need an alias to be found. See "Search gaps".
- 23 have no CoFID row: they need the brand's UK figures or a pack label (or USDA as a last resort).

## How it is ranked

- **Very common**: a staple most adults eat weekly, or a top contributor in NDNS (bread and toast, breakfast cereals, milk, cheese, yogurt, boiled vegetables, potatoes, sausages and bacon, roast meats, biscuits, cakes, beer and wine, tea and coffee).
- **Common**: eaten by a large minority most months, or a seasonal staple (Christmas pudding, mince pies).
- **Occasional**: regional, seasonal or niche.

Within each group: very common first, then common, then occasional; within a level, what batch 1 added comes first. The query is what was searched (as a user would type it) before the batch.

## Breakfast and cereals

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Toast, white | "toast" | 11-1001 Bread, white, toasted | Batch 1 (added) |
| Very common | Toast, wholemeal | "wholemeal toast" | 11-982 Bread, wholemeal, toasted | Batch 1 (added) |
| Very common | Crumpet, toasted | "crumpet" | 11-989 Crumpets, toasted | Batch 1 (added) |
| Very common | Bran flakes | "bran flakes" | 11-763 Breakfast cereal, bran flakes, fortified | Batch 1 (added) |
| Very common | Shredded wheat | "shredded wheat" | 11-775 Breakfast cereal, shredded wheat type, unfortified | Batch 1 (added) |
| Very common | Crisped rice cereal | "rice krispies" | 11-750 Breakfast cereal, rice, toasted/crisp, fortified | Batch 1 (added) |
| Very common | Frosted cornflakes | "frosties" | 11-749 Breakfast cereal, cornflakes, frosted, fortified | Batch 1 (added) |
| Very common | Honey nut cornflakes | "crunchy nut" | 11-746 Breakfast cereal, cornflakes, crunchy / honey nut coated, fortified | Batch 1 (added) |
| Very common | Malted wheat squares | "shreddies" | 11-761 Breakfast cereal, malted wheat, fortified | Batch 1 (added) |
| Very common | Crisped rice cereal, chocolate | "coco pops" | 11-753 Breakfast cereal, rice, chocolate flavoured, fortified | Batch 1 (added) |
| Very common | Hot cross bun, homemade | "hot cross bun" | 11-1084 Hot cross buns, homemade | Batch 1 (added) |
| Very common | Teacake (currant bun) | "teacake" | 11-1009 Currant buns, retail | Batch 1 (added) |
| Common | Multigrain hoops | "cheerios" | 11-1019 Breakfast cereal, multigrain hoops, fortified | Batch 1 (added) |
| Common | Instant porridge, flavoured, made with milk | "porridge pot" | 11-795 Breakfast cereal, Oat, instant, flavoured, unfortified, made up with semi-skimmed milk | Batch 1 (added) |
| Common | Scone, plain | "scone" | 11-827 Scones, plain, retail | Batch 1 (added) |
| Common | Scone, fruit | "fruit scone" | 11-993 Scones, fruit, retail | Batch 1 (added) |
| Common | Honey hoops | "honey cheerios" | 11-755 Breakfast cereal, honey loops and hoops, including Honey and Nut Cheerios, fortified | Later batch |
| Common | Fruit and fibre cereal | "fruit and fibre" | 11-779 Breakfast cereal, fruit and fibre type, fortified | Later batch |
| Common | Bran cereal (bran sticks) | "all bran" | 11-767 Breakfast cereal, bran type cereal, fortified | Later batch |
| Common | Honey puffed wheat | "sugar puffs" | 11-757 Breakfast cereal, puffed wheat, honey coated, fortified | Later batch |
| Common | Instant hot oat cereal, dry | "ready brek" | 11-792 Breakfast cereal, instant hot oat, plain, raw, fortified | Later batch |
| Common | Porridge, made with whole milk | "porridge whole milk" | 11-1108 Porridge, made with whole milk | Later batch |
| Common | Scotch pancake | "scotch pancakes" | 11-544 Scotch pancakes, retail | Later batch |
| Common | Waffle | "waffle" | 11-1130 Waffles, homemade | Later batch |
| Common | Danish pastry | "danish pastry" | 11-841 Pastries, Danish, retail | Later batch |
| Occasional | Muesli, no added sugar | "muesli no added sugar" | 11-781 Muesli, Swiss style, no added sugar or salt, unfortified | Later batch |
| Occasional | Scone, cheese | "cheese scone" | 11-1112 Scones, cheese, homemade | Later batch |

## Bread and baked goods

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Bread roll, white, soft | "bread roll" | 11-1006 Bread rolls, white, soft | Batch 1 (added) |
| Very common | Seeded bread (slice) | "seeded bread" | 11-947 Bread, seeded | Batch 1 (added) |
| Very common | Chapati, made with fat | "chapati" | 11-987 Chapatis, made with fat, retail | Batch 1 (added) |
| Very common | Garlic bread (takeaway) | "garlic bread" | already cited (est-cofid:11-937) | Already in database |
| Common | Bread roll, white, crusty | "crusty roll" | 11-985 Bread rolls, white, crusty | Batch 1 (added) |
| Common | Bread roll, wholemeal | "wholemeal roll" | 11-986 Bread rolls, wholemeal | Batch 1 (added) |
| Common | Malted wheat bread (slice) | "granary bread" | 11-972 Bread, malted wheat | Batch 1 (added) |
| Common | Malt loaf | "malt loaf" | 11-462 Bread, malt, fruited | Batch 1 (added) |
| Common | Bread roll, brown, soft | "brown roll" | 11-983 Bread rolls, brown, soft | Later batch |
| Common | Ciabatta | "ciabatta" | 11-969 Bread, ciabatta | Later batch |
| Common | Rye crispbread | "ryvita" | 11-822 Crispbread, rye | Later batch |
| Common | Chapati | "chapati without fat" | already cited (est-cofid:11-459) | In database: needs an alias |
| Common | Paratha | "paratha" | already cited (est-cofid:11-1104) | Already in database |
| Occasional | Breadsticks | "breadsticks" | 11-826 Breadsticks, plain | Later batch |
| Occasional | Soda bread | "soda bread" | 11-1117 Bread, soda, made with white flour, homemade | Later batch |
| Occasional | Fried bread | "fried bread" | 11-1137 Bread, white, sliced, fried in rapeseed oil | Later batch |

## Dairy, spreads and alternatives

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Milk, 1% fat | "1% milk" | 12-512 Milk, 1% fat, pasteurised | Batch 1 (added) |
| Very common | Cheddar, 30% less fat | "light cheddar" | 12-548 Cheese, Cheddar type, '30% less fat' | Batch 1 (added) |
| Very common | Processed cheese slices | "cheese slices" | 12-527 Cheese, processed, plain | Batch 1 (added) |
| Very common | Cream cheese, light | "light cream cheese" | 12-538 Cheese, spreadable, medium fat, soft, white | Batch 1 (added) |
| Very common | Cottage cheese, reduced fat | "low fat cottage cheese" | 12-550 Cheese, cottage, plain, reduced fat | Batch 1 (added) |
| Very common | Yogurt, fat free, fruit | "muller light" | 12-532 Yogurt, virtually fat free/diet, fruit | Batch 1 (added) |
| Very common | Yogurt, low fat, plain | "low fat natural yogurt" | 12-379 Yogurt, low fat, plain | Batch 1 (added) |
| Very common | Greek-style yogurt, plain | "greek style yogurt" | 12-555 Yogurt, Greek style, plain | Batch 1 (added) |
| Very common | Spread, reduced fat (vegetable, 41-62% fat) | "flora" | 12-504 Fat spread, reduced fat (41-62%), not polyunsaturated | Batch 1 (added) |
| Very common | Custard, made with semi-skimmed milk | "custard made with milk" | 12-519 Custard, made up with semi-skimmed milk | Batch 1 (added) |
| Common | Cheese spread | "cheese spread" | 12-540 Cheese spread, plain | Batch 1 (added) |
| Common | Edam | "edam" | 12-355 Cheese, Edam | Batch 1 (added) |
| Common | Stilton | "stilton" | 12-367 Cheese, Stilton, blue | Batch 1 (added) |
| Common | Goats cheese, soft | "goats cheese" | 12-357 Cheese, goats milk, full fat, soft, white rind | Batch 1 (added) |
| Common | Yogurt, whole milk, fruit | "whole milk fruit yogurt" | 12-375 Yogurt, whole milk, fruit | Batch 1 (added) |
| Common | Clotted cream | "clotted cream" | 12-592 Cream, fresh, clotted | Batch 1 (added) |
| Common | Cheddar, half fat | "half fat cheddar" | 12-348 Cheese, Cheddar type, half fat | Later batch |
| Common | Processed cheese slices, reduced fat | "light cheese slices" | 12-549 Cheese, processed, slices, reduced fat | Later batch |
| Common | Cream cheese, extra light | "extra light cream cheese" | 12-541 Cheese, spreadable, soft white, low fat | Later batch |
| Common | Red Leicester | "red leicester" | 12-485 Cheese, Red Leicester | Later batch |
| Common | Gouda | "gouda" | 12-358 Cheese, Gouda | Later batch |
| Common | Paneer | "paneer" | 12-495 Cheese, Paneer | Later batch |
| Common | Yogurt, fat free, plain | "fat free natural yogurt" | 12-533 Yogurt, virtually fat free/diet, plain | Later batch |
| Common | Greek-style yogurt, fruit | "greek style fruit yogurt" | 12-377 Yogurt, Greek style, fruit | Later batch |
| Common | Fromage frais, fat free, plain | "fromage frais" | 12-528 Fromage frais, virtually fat free, natural | Later batch |
| Common | Fromage frais, fruit (children's) | "kids fromage frais" | 12-534 Fromage frais, fruit, children's, fortified | Later batch |
| Common | Chocolate milk | "chocolate milk" | 12-535 Milk, flavoured, pasteurised, chocolate | Later batch |
| Common | Spread, low fat (26-39% fat) | "low fat spread" | 12-497 Fat spread, low fat (26-39%), not polyunsaturated, including dairy type | Later batch |
| Common | Butter, spreadable, light | "light butter" | 17-656 Butter, spreadable, light (60% fat) | Later batch |
| Common | Coffee whitener powder | "coffee mate" | 12-546 Coffeemate, whitener powder | Later batch |
| Occasional | Camembert | "camembert" | 12-345 Cheese, Camembert | Later batch |
| Occasional | Wensleydale | "wensleydale" | 12-489 Cheese, Wensleydale | Later batch |
| Occasional | Double Gloucester | "double gloucester" | 12-487 Cheese, Double Gloucester | Later batch |
| Occasional | Emmental | "emmental" | 12-493 Cheese, Emmental | Later batch |
| Occasional | Soya yogurt, fruit | "soya yogurt" | 12-609 Yogurt, soya, non-dairy alternative to yogurt, fruit, fortified | Later batch |
| Occasional | Evaporated milk | "evaporated milk" | 12-522 Milk, evaporated, whole | Later batch |
| Occasional | Condensed milk, sweetened | "condensed milk" | 12-520 Milk, condensed, whole, sweetened | Later batch |
| Occasional | Flavoured milk, strawberry or banana | "strawberry milk" | 12-326 Milk, flavoured, pasteurised, strawberry, banana | Later batch |
| Occasional | Sweet lassi | "lassi" | already cited (cofid-takeaway:12-373) | Already in database |

## Fruit

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Satsuma / clementine | "satsuma" | 14-326 Citrus fruit, soft/easy peelers, flesh only | Batch 1 (added) |
| Common | Prunes, ready-to-eat | "prunes" | 14-391 Prunes, ready-to-eat, semi-dried | Batch 1 (added) |
| Common | Peaches, canned in juice | "tinned peaches" | 14-188 Peaches, canned in juice, whole contents | Batch 1 (added) |
| Common | Nectarine | "nectarine" | 14-380 Nectarines, flesh and skin, raw | Later batch |
| Common | Blackberries | "blackberries" | 14-388 Blackberries, raw | Later batch |
| Common | Dried mixed fruit | "dried mixed fruit" | 14-087 Dried mixed fruit | Later batch |
| Common | Pineapple, canned in juice | "tinned pineapple" | 14-211 Pineapple, canned in juice, whole contents | Later batch |
| Common | Fruit cocktail, canned in juice | "fruit cocktail" | 14-336 Fruit cocktail, canned in juice, whole contents | Later batch |
| Common | Mandarin oranges, canned in juice | "mandarin oranges tin" | 14-146 Mandarin oranges, canned in juice, whole contents | Later batch |
| Common | Apple, stewed (no sugar) | "stewed apple" | 14-320 Apples, cooking, stewed without sugar, flesh only | Later batch |
| Common | Fruit salad, fresh | "fruit salad" | 14-333 Fruit salad, homemade | Later batch |
| Common | Plantain, fried | "plantain" | 13-569 Plantain, ripe, fried in rapeseed oil | Later batch |
| Occasional | Apricot, fresh | "apricots fresh" | 14-025 Apricots, raw, flesh and skin | Later batch |
| Occasional | Papaya | "papaya" | 14-390 Papaya, flesh only, raw | Later batch |
| Occasional | Melon, cantaloupe | "cantaloupe" | 14-339 Melon, Canteloupe-type, flesh only | Later batch |
| Occasional | Fig, fresh | "fig" | 14-091 Figs, whole green fruit, raw | Later batch |
| Occasional | Figs, dried (ready-to-eat) | "dried figs" | 14-395 Figs, ready-to-eat, semi-dried | Later batch |
| Occasional | Rhubarb, stewed (no sugar) | "rhubarb" | 14-389 Rhubarb, stems only, stewed without sugar | Later batch |
| Occasional | Pears, canned in juice | "tinned pears" | 14-197 Pears, canned in juice, whole contents | Later batch |
| Occasional | Blackcurrants | "blackcurrants" | 14-053 Blackcurrants, raw | Later batch |
| Occasional | Coconut, fresh | "fresh coconut" | 14-816 Coconut, flesh only, fresh | Later batch |
| Occasional | Plantain, boiled | "plantain boiled" | 13-324 Plantain, boiled in unsalted water, flesh only | Later batch |

## Vegetables (cooked) and salads

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Broccoli, boiled | "boiled broccoli" | 13-503 Broccoli, green, boiled in unsalted water | Batch 1 (added) |
| Very common | Carrots, boiled | "boiled carrots" | 13-497 Carrots, old, boiled in unsalted water | Batch 1 (added) |
| Very common | Cauliflower, boiled | "boiled cauliflower" | 13-513 Cauliflower, boiled in unsalted water | Batch 1 (added) |
| Very common | Cabbage, boiled | "boiled cabbage" | 13-581 Cabbage, average, boiled in unsalted water | Batch 1 (added) |
| Very common | Brussels sprouts, boiled | "boiled sprouts" | 13-630 Brussels sprouts, boiled in unsalted water | Batch 1 (added) |
| Very common | Green beans, boiled | "boiled green beans" | 13-515 Beans, green, boiled in unsalted water | Batch 1 (added) |
| Very common | Parsnips, roasted | "roast parsnips" | 13-632 Parsnip, roasted in rapeseed oil | Batch 1 (added) |
| Very common | Mushrooms, fried | "fried mushrooms" | 13-507 Mushrooms, white, fried in rapeseed oil | Batch 1 (added) |
| Very common | Onions, fried | "fried onions" | 13-591 Onions, fried in rapeseed oil | Batch 1 (added) |
| Very common | Tomato, grilled | "grilled tomato" | 13-518 Tomatoes, standard, grilled, flesh and seeds only | Batch 1 (added) |
| Very common | Cauliflower cheese | "cauliflower cheese" | 15-639 Cauliflower cheese, made with semi-skimmed milk, homemade | Batch 1 (added) |
| Common | Swede, boiled | "swede boiled" | 13-650 Swede, flesh only, boiled in unsalted water | Batch 1 (added) |
| Common | Corn on the cob, boiled (weighed with cob) | "corn on the cob" | 13-606 Sweetcorn, kernels, boiled 'on the cob' in unsalted water, weighed with core | Batch 1 (added) |
| Common | Tomato, fried | "fried tomato" | 13-602 Tomatoes, standard, fried in rapeseed oil | Later batch |
| Common | Parsnips, boiled | "boiled parsnips" | 13-631 Parsnip, boiled in unsalted water | Later batch |
| Common | Spinach, boiled | "boiled spinach" | 13-573 Spinach, mature, boiled in unsalted water | Later batch |
| Common | Kale, boiled | "boiled kale" | 13-649 Curly kale, boiled in unsalted water | Later batch |
| Common | Spring greens, boiled | "spring greens boiled" | 13-350 Spring greens, boiled in unsalted water | Later batch |
| Common | Runner beans, boiled | "runner beans boiled" | 13-654 Beans, runner, boiled in unsalted water | Later batch |
| Common | Leeks, boiled | "leeks boiled" | 13-625 Leeks, boiled in unsalted water | Later batch |
| Common | Sweet potato, boiled | "sweet potato boiled" | 13-646 Sweet potato, flesh only, boiled in unsalted water | Later batch |
| Common | Red cabbage, braised with apple | "red cabbage apple" | 15-705 Cabbage, red, cooked with apple | Later batch |
| Common | Beetroot, pickled | "pickled beetroot" | 13-166 Beetroot, pickled, drained | Later batch |
| Common | Onions, pickled | "pickled onions" | 13-309 Onions, pickled, drained | Later batch |
| Common | Vegetable stir-fry mix, fried | "stir fry veg" | 15-661 Vegetable stir fry mix, fried in rapeseed oil | Later batch |
| Common | Coleslaw, reduced fat | "reduced fat coleslaw" | 15-636 Coleslaw, with reduced calorie dressing, retail | Later batch |
| Common | Potato salad | "potato salad" | 15-654 Salad, potato, with mayonnaise, retail | Later batch |
| Common | Butternut squash, boiled | "butternut squash boiled" | 13-643 Squash, butternut, boiled in unsalted water | Later batch |
| Common | Courgette, fried | "courgette fried" | 13-587 Courgette, fried in rapeseed oil | Later batch |
| Common | Pasta salad with mayonnaise | "pasta salad" | 15-872 Salad, pasta, vegetables and mayonnaise | Later batch |
| Occasional | Asparagus, grilled | "asparagus grilled" | 13-639 Asparagus, grilled | Later batch |
| Occasional | Courgette, roasted | "roasted courgette" | 13-629 Courgette, roasted in rapeseed oil | Later batch |
| Occasional | Leeks, roasted | "roasted leeks" | 13-626 Leeks, roasted in rapeseed oil | Later batch |
| Occasional | Ratatouille | "ratatouille" | 15-659 Ratatouille, homemade | Later batch |
| Occasional | Sauerkraut | "sauerkraut" | 13-336 Sauerkraut | Later batch |
| Occasional | Garlic mushrooms | "garlic mushrooms" | 15-642 Garlic mushrooms, not coated, homemade | Later batch |
| Occasional | Bubble and squeak | "bubble and squeak" | 15-704 Bubble and squeak, fried in rapeseed oil, homemade | Later batch |
| Occasional | Broad beans, boiled | "broad beans boiled" | 13-648 Beans, broad, whole, boiled in unsalted water | Later batch |
| Occasional | Greek salad | "greek salad" | 15-871 Salad, Greek | Later batch |
| Occasional | Tabbouleh | "tabbouleh" | 15-885 Tabouleh | Later batch |

## Potatoes

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | New potatoes, boiled | "new potatoes" | 13-495 Potatoes, new and salad, boiled in unsalted water, flesh and skin | Batch 1 (added) |
| Very common | Chips, regular (takeaway) | "chip shop chips" | already cited (cofid-takeaway:13-485) | In database: needs an alias |
| Common | Potato waffle | "potato waffles" | 13-533 Potato products, shaped, frozen, baked | Batch 1 (added) |
| Common | Chips, homemade (fried) | "homemade chips" | 13-555 Potato chips, homemade, fried in rapeseed oil | Later batch |
| Common | Jacket potato, microwaved | "jacket potato microwaved" | 13-494 Potatoes, old, microwaved, flesh and skin | Later batch |
| Common | Sweet potato wedges, baked | "sweet potato fries" | 13-647 Sweet potato, wedges, flesh and skin, baked in rapeseed oil | Later batch |
| Occasional | Potato croquettes | "croquettes" | 13-038 Potato croquettes, fried in blended oil | Later batch |
| Occasional | Instant mash, made with milk | "instant mash" | 13-615 Potato powder, instant, made up with semi-skimmed milk | Later batch |
| Occasional | Potato cake, fried | "potato cakes" | 15-849 Potato cakes, fried in rapeseed oil | Later batch |

## Meat (cooked cuts and products)

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Pork sausage, fried | "fried sausage" | 19-512 Sausages, pork, chilled, fried in vegetable oil | Batch 1 (added) |
| Very common | Pork sausage, reduced fat, grilled | "low fat sausage" | 19-511 Sausages, pork, reduced fat, grilled | Batch 1 (added) |
| Very common | Pork sausage, premium, grilled | "premium sausage" | 19-513 Sausages, premium, grilled | Batch 1 (added) |
| Very common | Vegetarian sausage, grilled | "veggie sausage" | 15-658 Sausages, vegetarian, baked/grilled | Batch 1 (added) |
| Very common | Bacon, back, dry-fried | "fried bacon" | 19-498 Bacon rashers, back, dry-fried | Batch 1 (added) |
| Very common | Pork, roast | "roast pork" | 18-517 Pork, leg joint, roasted, lean and fat | Batch 1 (added) |
| Very common | Lamb, roast | "roast lamb" | 18-480 Lamb, leg, whole, roasted, lean and fat | Batch 1 (added) |
| Very common | Turkey, roast (meat only) | "roast turkey" | 18-361 Turkey, meat, average, roasted | Batch 1 (added) |
| Very common | Chicken, roast (meat only) | "roast chicken no skin" | 18-331 Chicken, meat, average, roasted | Batch 1 (added) |
| Very common | Gammon joint, boiled | "gammon joint" | 19-021 Ham, gammon joint, boiled | Batch 1 (added) |
| Very common | Sirloin steak, grilled | "sirloin steak" | 18-071 Beef, sirloin steak, grilled medium-rare, lean and fat | Batch 1 (added) |
| Very common | Chicken slices (sandwich meat) | "chicken slices" | 19-538 Chicken slices | Batch 1 (added) |
| Very common | Turkey slices (sandwich meat) | "turkey slices" | 19-543 Turkey slices | Batch 1 (added) |
| Very common | Pork pie | "pork pie" | 19-467 Pork pie, individual | Batch 1 (added) |
| Very common | Cornish pasty | "cornish pasty" | 19-466 Cornish pasty, retail | Batch 1 (added) |
| Very common | Chicken wings, barbecue, weighed with bone (takeaway) | "chicken wings" | already cited (est-cofid:19-652) | In database: needs an alias |
| Very common | Steak pie (takeaway) | "steak pie" | already cited (est-cofid:18-506) | Already in database |
| Very common | Chicken and mushroom pie (takeaway) | "chicken pie" | already cited (est-cofid:19-515) | Already in database |
| Common | Bacon, streaky, grilled | "streaky bacon" | 19-018 Bacon rashers, streaky, grilled | Batch 1 (added) |
| Common | Beef sausage, grilled | "beef sausage" | 19-489 Sausages, beef, grilled | Later batch |
| Common | Rump steak, fried | "rump steak fried" | 18-472 Beef, rump steak, fried in corn oil, lean and fat | Later batch |
| Common | Fillet steak, grilled | "fillet steak" | 18-021 Beef, fillet steak, grilled, lean and fat | Later batch |
| Common | Beef, stewed (stewing steak) | "stewing steak cooked" | 18-079 Beef, stewing steak, pressure cooked, lean and fat | Later batch |
| Common | Beef mince, stewed | "beef mince stewed" | 19-607 Beef, mince, stewed | Later batch |
| Common | Pork belly, roast | "pork belly roast" | 18-555 Pork, belly joint, roasted, lean and fat | Later batch |
| Common | Pork crackling | "crackling" | 18-216 Pork, crackling, cooked | Later batch |
| Common | Duck, roast (meat only) | "roast duck" | 18-372 Duck, roasted, meat only | Later batch |
| Common | Lamb shoulder, roast | "lamb shoulder roast" | 18-178 Lamb, shoulder joint, roasted, lean and fat | Later batch |
| Common | Chicken leg, roast (with skin) | "chicken leg roast" | 18-337 Chicken, leg quarter, roasted, meat and skin | Later batch |
| Common | Chicken breast strips, stir-fried | "chicken stir fry" | 18-326 Chicken, breast, strips, stir-fried in corn oil | Later batch |
| Common | Chicken and mushroom pie, homemade | "chicken mushroom pie" | 19-559 Pie, chicken and mushroom, single crust, homemade | Later batch |
| Common | Steak and kidney pie | "steak and kidney pie" | 19-629 Pie, steak and kidney, double crust, homemade | Later batch |
| Common | Pâté, liver | "pate" | 19-317 Pate, liver | Later batch |
| Common | Frankfurter | "frankfurter" | 19-495 Frankfurter | Later batch |
| Common | Beef burger, homemade, grilled | "beef burger homemade" | 19-555 Burger, beef, grilled, homemade | Later batch |
| Common | Spare ribs, Chinese barbecue, meat only (takeaway) | "spare ribs" | already cited (est-cofid:19-264) | Already in database |
| Common | Shish kebab meat only, lamb (takeaway) | "lamb kebab" | already cited (cofid-takeaway:19-150) | In database: needs an alias |
| Occasional | Haggis | "haggis" | 19-132 Haggis, boiled | Later batch |
| Occasional | Liver and onions | "liver and onions" | 19-604 Liver and onions, stewed, homemade | Later batch |
| Occasional | Faggots in gravy | "faggots" | 19-131 Faggots in gravy, retail, reheated | Later batch |
| Occasional | Turkey, roast (with skin) | "turkey with skin" | 18-367 Turkey, whole, roasted, meat and skin | Later batch |
| Occasional | Pork shoulder, roast | "pork shoulder roast" | 18-604 Pork, hand, shoulder joint, roasted, lean and fat | Later batch |

## Fish and seafood

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Fishcake, breaded, baked | "fish cakes" | 16-407 Fishcakes, white fish, coated in breadcrumbs, baked | Batch 1 (added) |
| Very common | Fish pie | "fish pie" | 16-410 Pie, fish, white fish, retail, baked | Batch 1 (added) |
| Very common | Mackerel, smoked | "smoked mackerel" | 16-414 Mackerel, flesh only, smoked | Batch 1 (added) |
| Very common | Cod in batter, regular (takeaway) | "battered cod" | already cited (cofid-takeaway:16-368) | In database: needs an alias |
| Very common | Haddock in batter, regular (takeaway) | "battered haddock" | already cited (cofid-takeaway:16-495) | In database: needs an alias |
| Common | Salmon fishcake, breaded, baked | "salmon fishcakes" | 16-408 Fishcakes, salmon, coated in breadcrumbs, baked | Later batch |
| Common | Kipper, grilled | "kippers" | 16-397 Kippers, flesh only, grilled | Later batch |
| Common | Red salmon, canned | "red salmon" | 16-418 Salmon, red, canned in brine, drained | Later batch |
| Common | Smoked haddock, poached | "smoked haddock poached" | 16-402 Haddock, flesh only, smoked, poached | Later batch |
| Common | Plaice, breaded, baked | "breaded plaice" | 16-403 Plaice, in breadcrumbs, baked | Later batch |
| Common | Mussels, cooked | "mussels cooked" | 16-390 Mussels, purchased cooked | Later batch |
| Common | Seafood sticks | "crab sticks" | 16-415 Seafood sticks | Later batch |
| Common | Calamari, battered | "calamari" | 16-404 Calamari, coated in batter, baked | Later batch |
| Common | Scampi (takeaway) | "scampi" | already cited (est-cofid:16-443) | Already in database |
| Occasional | Crab, cooked | "crab" | 16-441 Crab, purchased cooked | Later batch |
| Occasional | Herring, pickled | "rollmops" | 16-183 Herring, pickled | Later batch |
| Occasional | Rainbow trout, baked | "trout baked" | 16-396 Trout, rainbow, flesh only, baked | Later batch |
| Occasional | Salmon, hot-smoked | "hot smoked salmon" | 16-413 Salmon, smoked (hot-smoked) | Later batch |
| Occasional | Sardines, grilled | "sardines grilled" | 16-438 Sardines, flesh only, grilled | Later batch |
| Occasional | Taramasalata | "taramasalata" | 16-449 Taramasalata | Later batch |
| Occasional | Kedgeree | "kedgeree" | 16-447 Kedgeree, homemade | Later batch |
| Occasional | Fish fingers, salmon | "fish fingers salmon" | 16-406 Fish fingers, salmon, grilled/baked | Later batch |

## Cooked dishes, ready meals and sandwiches

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Chilli con carne, homemade | "chilli con carne" | 19-478 Chilli con carne, homemade | Batch 1 (added) |
| Very common | Beef stew | "beef stew" | 19-473 Stew, beef, homemade | Batch 1 (added) |
| Very common | Bolognese sauce, homemade | "bolognese sauce" | 19-476 Bolognese sauce (with meat), homemade | Batch 1 (added) |
| Very common | Quiche Lorraine | "quiche lorraine" | 12-936 Quiche, Lorraine, shortcrust pastry, retail | Batch 1 (added) |
| Very common | Homemade chicken curry (jar sauce) | "chicken curry jar" | 19-534 Curry, chicken, made with cook-in sauce | Batch 1 (added) |
| Very common | Veggie burger, grilled | "vegeburger" | 15-656 Vegeburger, retail, grilled | Batch 1 (added) |
| Very common | Filled pasta (cheese), cooked | "filled pasta cheese" | 11-728 Pasta, egg, fresh, filled with cheese only, boiled in unsalted water | Batch 1 (added) |
| Very common | Microwave rice, plain | "microwave rice" | 11-884 Rice, ready-cooked, "plain", re-heated | Batch 1 (added) |
| Very common | Sandwich, egg mayonnaise | "egg mayo sandwich" | 11-966 Sandwich, white bread, egg mayonnaise | Batch 1 (added) |
| Very common | Sandwich, tuna mayonnaise | "tuna mayo sandwich" | 11-967 Sandwich, white bread, tuna mayonnaise | Batch 1 (added) |
| Very common | Sandwich, cheese and pickle | "cheese pickle sandwich" | 11-963 Sandwich, white bread, cheddar cheese and pickle | Batch 1 (added) |
| Very common | Sandwich, BLT | "blt" | 11-955 Sandwich, white bread, bacon, lettuce and tomato | Batch 1 (added) |
| Very common | Sandwich, chicken salad | "chicken salad sandwich" | 11-964 Sandwich, white bread, chicken salad | Batch 1 (added) |
| Very common | Sandwich, ham salad | "ham salad sandwich" | 11-965 Sandwich, white bread, ham salad | Batch 1 (added) |
| Common | Spaghetti in tomato sauce, canned | "spaghetti hoops" | 11-735 Pasta, spaghetti, canned, in tomato sauce | Batch 1 (added) |
| Common | Pasta with meat and tomato sauce | "pasta bake" | 19-483 Pasta with meat and tomato sauce, homemade | Batch 1 (added) |
| Common | Toad in the hole | "toad in the hole" | 19-635 Toad in the hole, homemade | Batch 1 (added) |
| Common | Sausage casserole | "sausage casserole" | 19-484 Casserole, sausage, homemade | Batch 1 (added) |
| Common | Cheese on toast (Welsh rarebit) | "welsh rarebit" | 12-602 Welsh rarebit, homemade | Batch 1 (added) |
| Common | Filled pasta (meat), cooked | "filled pasta meat" | 11-732 Pasta, egg, fresh, filled with meat, boiled in unsalted water | Later batch |
| Common | Savoury rice, packet, cooked | "savoury rice" | 11-881 Rice, savoury, including chicken, beef, mushroom and vegetable varieties, dried, cooked | Later batch |
| Common | Egg noodles, fried with spring onions | "egg fried noodles" | 11-1096 Noodles, egg, fried with spring onions, homemade | Later batch |
| Common | Beef casserole, made with a cook-in sauce | "beef casserole jar" | 19-470 Casserole, beef, made with cook-in sauce | Later batch |
| Common | Beef stew with dumplings | "stew and dumplings" | 19-590 Stew, beef, with dumplings, homemade | Later batch |
| Common | Quiche, cheese and egg | "quiche cheese" | 12-948 Quiche, cheese and egg, homemade | Later batch |
| Common | Risotto, chicken | "chicken risotto" | 19-566 Risotto, chicken, homemade | Later batch |
| Common | Nut roast | "nut roast" | 15-643 Nut roast, homemade | Later batch |
| Common | Chicken curry with rice, ready meal | "chicken curry ready meal with rice" | 19-528 Curry, chicken, average, retail, reheated with rice | Later batch |
| Common | Pizza, ham and pineapple | "pizza ham pineapple" | 11-1013 Pizza, ham and pineapple, retail | Later batch |
| Common | Pizza, chicken | "pizza chicken" | 11-1012 Pizza, chicken topped, retail | Later batch |
| Common | Dal, mixed lentil, homemade | "dahl homemade" | 13-484 Dahl, mixed, homemade | Later batch |
| Common | Homemade lamb curry (jar sauce) | "lamb curry jar" | 19-535 Curry, lamb, made with cook-in sauce | Later batch |
| Occasional | Ravioli in tomato sauce, canned | "ravioli tin" | 11-736 Pasta, ravioli, meat filling, canned in tomato sauce | Later batch |
| Occasional | Lancashire hotpot | "lancashire hotpot" | 19-601 Lancashire hotpot, homemade | Later batch |
| Occasional | Irish stew | "irish stew" | 19-479 Stew, Irish, homemade | Later batch |
| Occasional | Corned beef hash | "corned beef hash" | 19-572 Corned beef hash, homemade | Later batch |
| Occasional | Moussaka | "moussaka" | 19-507 Moussaka, retail, reheated | Later batch |
| Occasional | Goulash | "goulash" | 19-583 Goulash, homemade | Later batch |
| Occasional | Vegetable curry (ready meal, no rice) | "vegetable curry" | 15-619 Curry, vegetable, ready meal, without rice, cooked | Later batch |
| Occasional | Risotto, vegetable | "vegetable risotto" | 15-863 Risotto, white rice, vegetable, homemade | Later batch |
| Occasional | Meat loaf | "meat loaf" | 19-605 Meat loaf, homemade | Later batch |
| Occasional | Coronation chicken | "coronation chicken" | 19-477 Coronation chicken, homemade | Later batch |
| Occasional | Bean burger, fried | "beanburger" | 15-667 Beanburger, red kidney bean, fried in rapeseed oil | Later batch |
| Occasional | Chilli, Quorn | "chilli quorn" | 15-720 Chilli, Quorn, homemade | Later batch |
| Occasional | Chilli, vegetable | "vegetable chilli" | 15-640 Chilli, vegetable, homemade | Later batch |

## Sunday roast and Christmas

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Stuffing, sage and onion (from a mix) | "stuffing" | 17-372 Stuffing mix, dried, assorted flavours, made up | Batch 1 (added) |
| Very common | Mince pie | "mince pie" | 11-848 Mince pies, retail | Batch 1 (added) |
| Common | Bread sauce | "bread sauce" | 17-664 Bread sauce, made with semi-skimmed milk, HOMEMADE | Batch 1 (added) |
| Common | Apple sauce | "apple sauce" | 17-851 Apple sauce, homemade | Batch 1 (added) |
| Common | Christmas pudding | "christmas pudding" | 11-1022 Pudding, Christmas, retail | Batch 1 (added) |
| Common | Stuffing, sage and onion, homemade | "homemade stuffing" | 11-1000 Stuffing, sage and onion, homemade | Later batch |
| Common | Christmas cake (rich fruit, iced) | "christmas cake" | 11-991 Cake, fruit, rich, iced, homemade | Later batch |

## Sauces and condiments

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Salad cream | "salad cream" | 17-703 Salad cream | Batch 1 (added) |
| Very common | Sweet pickle | "pickle" | 17-718 Pickle, sweet | Batch 1 (added) |
| Very common | Pasta sauce, tomato (jar) | "pasta sauce" | 17-619 Sauce, pasta, tomato based, napoletana | Batch 1 (added) |
| Very common | Bolognese sauce (jar) | "bolognese jar sauce" | 17-618 Sauce, pasta, tomato based, for bolognese | Batch 1 (added) |
| Very common | Cook-in sauce, korma or tikka masala (jar) | "curry sauce jar" | 17-626 Sauce, Indian cook in, korma/tikka masala | Batch 1 (added) |
| Very common | Mango chutney | "mango chutney" | already cited (est-cofid:17-343) | Already in database |
| Common | Cheese sauce, homemade | "cheese sauce" | 17-665 Cheese sauce, made with semi-skimmed milk, homemade | Batch 1 (added) |
| Common | Carbonara sauce (jar) | "carbonara sauce" | 17-625 Sauce, pasta, carbonara type | Later batch |
| Common | Sweet and sour sauce (jar) | "sweet and sour sauce" | 17-628 Sauce, Chinese cook in, sweet & sour | Later batch |
| Common | White sauce, homemade | "white sauce" | 17-667 White sauce, savoury, made with semi-skimmed milk, homemade | Later batch |
| Common | Tartare sauce | "tartare sauce" | 17-722 Tartare sauce | Later batch |
| Common | Guacamole | "guacamole" | 17-797 Guacamole, homemade | Later batch |
| Common | Sour cream dip | "sour cream dip" | 17-299 Dips, sour-cream based, assorted flavours | Later batch |
| Common | Tzatziki | "tzatziki" | 12-547 Tzatziki | Later batch |
| Common | Lemon curd | "lemon curd" | 17-762 Lemon curd | Later batch |
| Common | French dressing, fat free | "fat free dressing" | 17-716 Dressing, French, fat free | Later batch |
| Common | Tomato chutney | "tomato chutney" | 17-345 Chutney, tomato | Later batch |
| Occasional | Chocolate spread | "chocolate spread" | 17-659 Chocolate spread | Later batch |
| Occasional | Jam, reduced sugar | "reduced sugar jam" | 17-075 Jam, reduced sugar | Later batch |
| Occasional | Piccalilli | "piccalilli" | 17-702 Piccalilli | Later batch |
| Occasional | Thousand Island dressing | "thousand island" | 17-717 Dressing, thousand island | Later batch |
| Occasional | Blue cheese dressing | "blue cheese dressing" | 17-715 Dressing, blue cheese | Later batch |
| Occasional | Hollandaise sauce | "hollandaise" | 17-800 Hollandaise sauce, homemade | Later batch |
| Occasional | Raita | "raita" | already cited (est-cofid:17-832) | Already in database |

## Soups

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Vegetable soup, canned | "vegetable soup" | 17-712 Soup, vegetable, canned | Batch 1 (added) |
| Very common | Lentil soup, canned | "lentil soup" | 17-698 Soup, lentil, canned | Batch 1 (added) |
| Very common | Carrot and coriander soup | "carrot coriander soup" | 17-634 Soup, carrot and coriander, carton, chilled | Batch 1 (added) |
| Very common | Leek and potato soup | "leek and potato soup" | 17-831 Soup, potato and leek, homemade | Batch 1 (added) |
| Common | Minestrone soup, canned | "minestrone" | 17-711 Soup, minestrone, canned | Batch 1 (added) |
| Common | Mushroom soup, canned | "mushroom soup" | 17-713 Soup, mushroom, cream of, canned | Batch 1 (added) |
| Common | Instant soup, made up | "cup a soup" | 17-660 Soup, instant, dried, as served | Batch 1 (added) |
| Common | Pea and ham soup | "pea and ham soup" | 17-829 Soup, pea and ham, homemade | Later batch |
| Common | Chicken noodle soup (packet), made up | "chicken noodle soup" | 17-714 Soup, chicken noodle, dried, as served | Later batch |
| Common | Broccoli and stilton soup | "broccoli stilton soup" | 17-637 Soup, broccoli and stilton, carton, chilled | Later batch |
| Occasional | Scotch broth | "scotch broth" | 17-835 Scotch broth, homemade | Later batch |
| Occasional | French onion soup | "french onion soup" | 17-794 Soup, French onion, homemade | Later batch |
| Occasional | Oxtail soup, canned | "oxtail soup" | 17-700 Soup, oxtail, canned | Later batch |

## Savoury snacks and nuts

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Popcorn, salted | "popcorn" | 17-692 Popcorn, salted, retail | Batch 1 (added) |
| Very common | Stackable crisps | "pringles" | 17-642 Potato snacks, pringle-type, fried in vegetable oil | Batch 1 (added) |
| Very common | Potato rings | "hula hoops" | 17-643 Potato rings | Batch 1 (added) |
| Very common | Corn snacks (cheese puffs) | "cheese puffs" | 17-645 Corn snacks | Batch 1 (added) |
| Very common | Peanuts, roasted and salted | "salted peanuts" | 14-834 Peanuts, roasted and salted | Batch 1 (added) |
| Very common | Peanuts, dry roasted | "dry roasted peanuts" | 14-878 Peanuts, dry roasted | Batch 1 (added) |
| Very common | Cereal bar (fruit and nut) | "cereal bar" | 11-819 Cereal bars, with fruit and/or nuts, no chocolate, unfortified | Batch 1 (added) |
| Common | Popcorn, sweet or toffee | "sweet popcorn" | 17-691 Popcorn, candied | Later batch |
| Common | Crisps, reduced fat | "baked crisps" | 17-693 Potato crisps, low fat | Later batch |
| Common | Cashews, roasted and salted | "salted cashews" | 14-812 Cashew nuts, kernel only, roasted and salted | Later batch |
| Common | Peanuts and raisins | "peanuts and raisins" | 14-882 Peanuts and raisins | Later batch |
| Common | Bombay mix | "bombay mix" | 17-764 Bombay mix | Later batch |
| Common | Pork scratchings | "pork scratchings" | 17-132 Pork scratchings | Later batch |
| Common | Cereal bar with chocolate | "chocolate cereal bar" | 11-818 Cereal bars, with fruit and/or nuts, with chocolate, unfortified | Later batch |
| Common | Cheese crackers | "mini cheddars" | 11-821 Biscuits, cheese flavoured | Later batch |
| Occasional | Twiglets | "twiglets" | 17-694 Twiglets | Later batch |
| Occasional | Trail mix | "trail mix" | 14-849 Trail mix | Later batch |
| Occasional | Cheese straws | "cheese straws" | 11-824 Cheese straws/twists, retail | Later batch |
| Occasional | Marzipan | "marzipan" | 14-875 Marzipan, white and yellow, retail | Later batch |

## Biscuits

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Ginger nut biscuit | "ginger nut" | 11-798 Biscuits, ginger nuts | Batch 1 (added) |
| Very common | Cream sandwich biscuit | "custard cream" | 11-813 Biscuits, sandwich, cream | Batch 1 (added) |
| Very common | Wafer bar, chocolate-covered | "kitkat" | 11-812 Chocolate covered wafer biscuit | Batch 1 (added) |
| Very common | Caramel biscuit fingers, chocolate-covered | "twix" | 17-657 Chocolate covered caramel and biscuit fingers | Batch 1 (added) |
| Common | Jam-filled biscuit | "jammie dodger" | 11-804 Biscuits, jam filled | Later batch |
| Common | Fig roll | "fig roll" | 11-805 Fig Rolls | Later batch |
| Common | Biscuit bar, chocolate-covered | "chocolate biscuit bar" | 11-809 Biscuits, fully coated with chocolate | Later batch |
| Common | Caramel shortcake (millionaire's shortbread) | "millionaires shortbread" | 11-837 Shortcake, caramel, chocolate covered, retail | Later batch |
| Common | Cookie, chocolate chip (American style) | "cookie american" | 11-816 Biscuits, cookies, chocolate chip, American style | Later batch |
| Common | Oat biscuit, chocolate (half coated) | "oat biscuit choc" | 11-1060 Biscuits, oat based, chocolate, half coated | Later batch |
| Occasional | Chocolate marshmallow teacake | "marshmallow teacake" | 11-811 Biscuits, fully coated with chocolate, with marshmallow | Later batch |
| Occasional | Iced biscuit | "iced biscuits" | 11-808 Biscuits, iced | Later batch |
| Occasional | Shortcake biscuit | "shortcake" | 11-796 Biscuits, short, sweet | Later batch |

## Chocolate and sweets

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Chocolate bar, nougat and caramel | "mars bar" | 17-668 Mars bar and own brand equivalents | Batch 1 (added) |
| Very common | Chocolate bar, peanut, nougat and caramel | "snickers" | 17-670 Topic/Snickers and own brand equivalents | Batch 1 (added) |
| Common | Sugar-coated chocolate sweets | "smarties" | 17-096 Smartie-type sweets | Batch 1 (added) |
| Common | Bounty (or similar) | "bounty" | 17-766 Bounty bar and own brand equivalents | Later batch |
| Common | Milky Way (or similar) | "milky way" | 17-669 Milky Way and own brand equivalents | Later batch |
| Common | White chocolate | "white chocolate" | 17-091 Chocolate, white | Later batch |
| Common | Chocolates, filled (boxed) | "boxed chocolates" | 17-690 Chocolate, fancy and filled | Later batch |
| Common | Caramel chocolates | "caramel chocolate" | 17-649 Caramel bars and sweets, chocolate covered | Later batch |
| Common | Creme egg | "creme egg" | 17-763 Creme egg | Later batch |
| Common | Chocolate bar with caramel and cereal | "chocolate bar caramel cereal" | 17-658 Chocolate covered bar with caramel and cereal | Later batch |
| Common | Marshmallows | "marshmallows" | 17-114 Marshmallows | Later batch |
| Occasional | Dark chocolate with mint fondant | "after eight" | 17-650 Chocolate, dark, with crème or mint fondant centres | Later batch |
| Occasional | Toffees | "toffees" | 17-646 Toffees, mixed | Later batch |
| Occasional | Fudge | "fudge" | 17-683 Fudge, homemade | Later batch |
| Occasional | Boiled sweets | "boiled sweets" | 17-101 Sweets, boiled | Later batch |
| Occasional | Fruit pastilles | "fruit pastilles" | 17-824 Fruit pastilles | Later batch |
| Occasional | Chewy sweets | "chewy sweets" | 17-647 Sweets, chew sweets | Later batch |
| Occasional | Liquorice allsorts | "liquorice allsorts" | 17-777 Liquorice allsorts | Later batch |
| Occasional | Turkish delight | "turkish delight" | 17-122 Turkish delight, without nuts | Later batch |
| Occasional | Peppermints | "peppermints" | 17-117 Peppermints | Later batch |

## Cakes and bakes

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Victoria sponge | "victoria sponge" | 11-831 Cake, sponge, with jam and butter cream, retail | Batch 1 (added) |
| Very common | Chocolate cake | "chocolate cake" | 11-830 Cake, chocolate, with filling and icing, retail | Batch 1 (added) |
| Very common | Carrot cake | "carrot cake" | 11-836 Cake, carrot, iced, retail | Batch 1 (added) |
| Very common | Banana bread | "banana bread" | 11-1029 Banana bread, homemade | Batch 1 (added) |
| Very common | Doughnut, jam | "doughnut" | 11-849 Doughnuts, with jam | Batch 1 (added) |
| Very common | Doughnut, ring, iced | "ring doughnut" | 11-850 Doughnuts, ring, iced | Batch 1 (added) |
| Very common | Muffin, chocolate | "chocolate muffin" | 11-737 Muffins, American, chocolate, retail | Batch 1 (added) |
| Very common | Cheesecake | "cheesecake" | 12-542 Cheesecake, fruit, individual | Batch 1 (added) |
| Common | Loaf cake (e.g. lemon drizzle) | "lemon drizzle" | 11-833 Cake, loaf, retail | Batch 1 (added) |
| Common | Chocolate Swiss roll (mini roll) | "mini roll" | 11-834 Cake, Swiss rolls, chocolate covered and filled, retail | Batch 1 (added) |
| Common | Fruit cake | "fruit cake" | 11-829 Cake, fruit, retail | Later batch |
| Common | Iced cake, individual (cupcake, fancy) | "cupcake" | 11-839 Cakes, fancy iced, individual, retail | Later batch |
| Common | Chocolate éclair | "eclair" | 11-844 Pastries, chocolate eclairs, cream filled, retail | Later batch |
| Common | Bakewell tart, iced | "cherry bakewell" | 11-845 Tarts, bakewell, iced, retail | Later batch |
| Common | Chocolate cake bar | "cake bar" | 11-740 Cake bars, chocolate | Later batch |
| Common | Muffin, chocolate chip, homemade | "muffin" | 11-1094 Muffins, American style, chocolate chip, homemade | Later batch |
| Occasional | Jam tart | "jam tart" | 11-846 Jam tarts, retail | Later batch |
| Occasional | Eccles cake | "eccles cake" | 11-838 Eccles cakes, retail | Later batch |
| Occasional | Battenberg | "battenberg" | 11-835 Cake, battenberg, retail | Later batch |
| Occasional | Rock cake | "rock cake" | 11-1109 Rock cakes, homemade | Later batch |
| Occasional | Welsh cake | "welsh cake" | 11-1131 Welsh cakes, homemade | Later batch |
| Occasional | Chocolate crispie cake | "crispie cake" | 11-990 Cakes, crispie, homemade | Later batch |
| Occasional | Gingerbread | "gingerbread" | 11-1079 Gingerbread, homemade | Later batch |
| Occasional | Cream cake | "cream cake" | 11-843 Pastries, cream filled, retail | Later batch |
| Occasional | Baklava | "baklava" | 11-842 Pastries, Greek, baklava, retail | Later batch |

## Desserts and ice cream

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Apple pie | "apple pie" | 11-921 Pie, apple, pastry, double crust, retail | Batch 1 (added) |
| Very common | Apple crumble | "apple crumble" | 11-1055 Crumble, apple, homemade | Batch 1 (added) |
| Common | Jelly | "jelly" | 12-237 Jelly, made with water | Batch 1 (added) |
| Common | Trifle | "trifle" | 12-409 Trifle, fruit, retail | Batch 1 (added) |
| Common | Choc ice | "choc ice" | 12-510 Ice cream bars/choc ices, chocolate coated, luxury | Batch 1 (added) |
| Common | Fruit crumble (shop-bought) | "fruit crumble" | 11-1020 Crumble, fruit, retail | Later batch |
| Common | Sponge pudding, jam or treacle | "sponge pudding" | 11-1121 Pudding, sponge, with jam or treacle, homemade | Later batch |
| Common | Chocolate mousse | "chocolate mousse" | 12-401 Mousse, chocolate, low fat | Later batch |
| Common | Chocolate dessert pot | "chocolate dessert" | 12-398 Desserts, dairy, chocolate | Later batch |
| Common | Tiramisu | "tiramisu" | 12-476 Tiramisu | Later batch |
| Common | Banoffee pie | "banoffee pie" | 12-394 Pie, banoffee | Later batch |
| Common | Lemon meringue pie | "lemon meringue pie" | 11-548 Pie, lemon meringue, retail | Later batch |
| Common | Pavlova with fruit and cream | "pavlova" | 12-552 Pavlova, with fruit and cream | Later batch |
| Common | Ice cream cone | "cornetto" | 12-507 Cornetto type ice cream cone | Later batch |
| Common | Ice lolly, fruit | "ice lolly" | 12-389 Lollies, with real fruit juice | Later batch |
| Common | Ice cream, luxury (chocolate or caramel) | "luxury ice cream" | 12-511 Ice cream, dairy, luxury, with chocolate/caramel | Later batch |
| Occasional | Jelly, sugar free | "sugar free jelly" | 12-516 Jelly, sugar free, made with water | Later batch |
| Occasional | Sorbet | "sorbet" | 12-393 Sorbet, fruit | Later batch |
| Occasional | Ice cream, non-dairy | "dairy free ice cream" | 12-509 Ice cream, non dairy, vanilla, soft scoop | Later batch |
| Occasional | Bread and butter pudding | "bread and butter pudding" | 11-1037 Pudding, bread and butter, homemade | Later batch |
| Occasional | Spotted dick | "spotted dick" | 11-1122 Pudding, spotted dick, homemade | Later batch |
| Occasional | Profiteroles with chocolate sauce | "profiteroles" | 12-405 Profiteroles with sauce, frozen | Later batch |
| Occasional | Crème caramel | "creme caramel" | 12-397 Creme caramel, retail | Later batch |
| Occasional | Custard tart | "custard tart" | 12-461 Tarts, custard, individual | Later batch |
| Occasional | Treacle tart | "treacle tart" | 11-1126 Treacle tart, homemade | Later batch |
| Occasional | Meringue | "meringue" | 12-517 Meringue, homemade | Later batch |
| Occasional | Gateau, chocolate | "gateau" | 11-526 Gateau, chocolate based, frozen | Later batch |
| Occasional | Fruit pie, individual | "fruit pie individual" | 11-847 Pie, fruit, individual, retail | Later batch |

## Drinks (including alcohol)

| Rank | Food | Query tested | CoFID row | Status |
|---|---|---|---|---|
| Very common | Carling Original Lager | "lager", "beer" | not used: 17-749 leaves out the dextrin carbs (24 vs 32 kcal) | Batch 1 (brand label, `carling-uk`) |
| Very common | Stella Artois Lager (4.6%) | "premium lager" | not used: 17-751, 29 vs 39 kcal | Batch 1 (brand label, `stella-uk`) |
| Very common | Bitter (ale) | "bitter" | 17-506 Beer, bitter, average (<4% ABV) | Batch 1 (added) |
| Very common | Stout | "guinness" | 17-767 Stout, Guinness | Batch 1 (added) |
| Very common | Cider, dry | "cider" | 17-222 Cider, dry | Batch 1 (added) |
| Very common | Cider, sweet | "sweet cider" | 17-224 Cider, sweet | Batch 1 (added) |
| Very common | Rosé wine | "rose wine" | 17-754 Wine, rose, medium | Batch 1 (added) |
| Very common | Latte or cappuccino | "latte" | 17-632 Coffee, cappuccino, latte | Batch 1 (added) |
| Very common | Coffee, instant, with semi-skimmed milk | "instant coffee milk" | 17-161 Coffee, instant, made up with water and semi-skimmed milk | Batch 1 (added) |
| Very common | Green tea | "green tea" | 17-171 Tea, green, infusion | Batch 1 (added) |
| Very common | Herbal tea | "herbal tea" | 17-172 Tea, herbal, infusion | Batch 1 (added) |
| Very common | Squash, no added sugar, diluted | "no added sugar squash" | 17-846 Fruit juice drink/squash, no sugar added, diluted | Batch 1 (added) |
| Common | Heineken 0.0 Alcohol-free Lager | "alcohol free beer" | not used: 17-212 is 7 kcal, UK labels 14 to 23 | Batch 1 (brand label, `heineken-uk`) |
| Common | Cream liqueur | "baileys" | 17-768 Liqueurs, cream | Batch 1 (added) |
| Common | Bitter, premium (best bitter) | "best bitter" | 17-208 Beer, bitter, best, premium | Later batch |
| Common | White wine, medium | "medium white wine" | 17-756 Wine, white, medium | Later batch |
| Common | Port | "port" | 17-234 Port | Later batch |
| Common | Sherry, medium | "sherry" | 17-236 Sherry, medium | Later batch |
| Common | Coffee, filter, with semi-skimmed milk | "filter coffee milk" | 17-157 Coffee, infusion, average, with semi-skimmed milk | Later batch |
| Common | Tea with whole milk | "tea whole milk" | 17-168 Tea, infusion, average, with whole milk | Later batch |
| Common | Blackcurrant squash, diluted | "blackcurrant squash" | 17-845 Blackcurrant juice drink/squash, diluted | Later batch |
| Common | Fruit juice drink | "fruit juice drink" | 17-741 Fruit juice drink/squash, ready to drink | Later batch |
| Common | Fruit juice, mixed | "mixed fruit juice" | 17-746 Fruit juice, mixed | Later batch |
| Common | Flavoured sparkling water (no added sugar) | "flavoured water" | 17-673 Fruit juice drink, carbonated, no added sugar, ready to drink | Later batch |
| Occasional | Liqueur | "liqueur" | 17-245 Liqueurs, low-medium strength | Later batch |
| Occasional | Pre-mixed spirit drink | "alcopop" | 17-758 Pre-mixed spirit based drinks | Later batch |
| Occasional | Cider, strong | "strong cider" | 17-822 Cider, strong | Later batch |
| Occasional | Lager, extra strong | "strong lager" | 17-676 Lager, extra strong | Later batch: check against a label first (lager rows read low) |
| Occasional | Shandy | "shandy" | 17-821 Shandy, bottled or canned | Later batch |
| Occasional | White wine, sweet | "sweet white wine" | 17-233 Wine, white, sweet | Later batch |
| Occasional | Cranberry juice drink | "cranberry juice" | 17-744 Cranberry fruit juice drink | Later batch |
| Occasional | Pineapple juice | "pineapple juice" | 14-286 Pineapple juice, unsweetened | Later batch |
| Occasional | Grapefruit juice | "grapefruit juice" | 14-275 Grapefruit juice, unsweetened | Later batch |
| Occasional | Tomato juice | "tomato juice" | 13-382 Tomato juice | Later batch |
| Occasional | Barley water, diluted | "barley water" | 17-844 Barley water, diluted | Later batch |
| Occasional | Irish coffee | "irish coffee" | 17-594 Coffee, Irish | Later batch |

## Not in CoFID

No CoFID 2021 row, so not in batch 1. Next step: the brand's own UK figures (named after the brand, as Blue Dragon oyster sauce), else a pack label; USDA only as a last resort.

| Rank | Food | Note |
|---|---|---|
| Very common | oat milk | No oat drink row in CoFID 2021; the most-logged plant milk now. |
| Very common | brown sauce | CoFID has only reduced salt/sugar brown sauce (17-678) and a "brown fruity sauce" (17-706); the Sept 2026 audit found no standard row. |
| Very common | sweet chilli sauce | Only a chain item today: Chopstix Sweet Chilli Sauce Dip Pot |
| Very common | pain au chocolat | Only a chain item today: Costa Pain au Chocolat |
| Very common | protein bar | Brand-specific; no CoFID row. |
| Common | hoisin sauce | Nothing found today. |
| Common | cranberry sauce | Only a chain item today: Toby Carvery Cranberry Sauce (1 spoonful) |
| Common | quorn mince | Nothing found today. |
| Common | pigs in blankets | Only a chain item today: Toby Carvery Mini Pigs in Blankets |
| Common | sticky toffee pudding | Only a chain item today: Toby Carvery Sticky Toffee Pudding |
| Common | brioche | Only a chain item today: Toby Carvery Brioche Style Roll (sandwich bread) |
| Common | ginger beer | Only a chain item today: Pret Sparkling Ginger Beer |
| Common | diet lemonade | Nothing found today. |
| Common | onion rings | Only a chain item today: Pizza Hut Onion Rings |
| Common | battered sausage | Only a chain item today: Battered sausage (takeaway) |
| Common | chip shop curry sauce | Only a chain item today: Curry sauce, chip shop (takeaway) |
| Common | salsa | Only a chain item today: Pizza Hut Salsa |
| Common | parma ham | Nothing found today. |
| Common | coconut water | Nothing found today. |
| Common | balsamic vinegar | Only a chain item today: Starbucks Kettle Sea Salt and Balsamic Vinegar Crisps (at selected stores) |
| Common | teriyaki sauce | Nothing found today. |
| Occasional | brandy butter | Nothing found today. |
| Occasional | sweet potato fries frozen | Nothing found today. |

## Search gaps

Already in the database and found first, so not added again: "garlic bread" finds Garlic bread (takeaway) (est-cofid:11-937); "paratha" finds Paratha (est-cofid:11-1104); "lassi" finds Sweet lassi (cofid-takeaway:12-373); "steak pie" finds Steak pie (takeaway) (est-cofid:18-506); "chicken pie" finds Chicken and mushroom pie (takeaway) (est-cofid:19-515); "spare ribs" finds Spare ribs, Chinese barbecue, meat only (takeaway) (est-cofid:19-264); "scampi" finds Scampi (takeaway) (est-cofid:16-443); "mango chutney" finds Mango chutney (est-cofid:17-343); "raita" finds Raita (est-cofid:17-832).

In the database, but a natural phrasing does not find it first (an alias would fix it):

- "chapati without fat" (no result): the database has **Chapati** (est-cofid:11-459).
- "chip shop chips" (first result "Gravy, chip shop (takeaway)"): the database has **Chips, regular (takeaway)** (cofid-takeaway:13-485).
- "chicken wings" (first result "Chicken wings, tandoori (meat off the bone)"): the database has **Chicken wings, barbecue, weighed with bone (takeaway)** (est-cofid:19-652).
- "lamb kebab" (first result "Shish kebab, lamb, in bread with salad (takeaway)"): the database has **Shish kebab meat only, lamb (takeaway)** (cofid-takeaway:19-150).
- "battered cod" (no result): the database has **Cod in batter, regular (takeaway)** (cofid-takeaway:16-368).
- "battered haddock" (no result): the database has **Haddock in batter, regular (takeaway)** (cofid-takeaway:16-495).
- The takeaway lists (`src/core/data/takeaway/*.ts`) build foods with a helper that takes no aliases yet, so the chip-shop phrasings above ("chip shop chips", "battered cod") need that helper extended before an alias can be added.
- One-word queries that ranked a less likely food first, fixed in this batch with aliases on existing foods: "cheese" (now Cheddar), "rice" (now White rice, cooked), "sausage" (now Pork sausage), "chocolate" (now Milk chocolate), "biscuit" (now Digestive; Popeyes' American biscuit came first).
- Still open: "wine" lists Wine gums / Haribo first; "curry" lists Curry powder first; "bolognese sauce" lists the jar sauce before the homemade sauce.
- An alias and the name never combine words: "granary bread" did not find a food whose name has "bread" and whose alias is "granary". Aliases for multi-word phrasings must hold the whole phrase.

## Batch 1 notes

- Values per 100 g exactly as CoFID 2021 (kcal whole, macros to 0.1 g, trace as 0); drinks stored per 100 ml as the existing drinks are. Each food's audit record holds the CoFID row and a serving note; `serving_estimate: true` marks a default portion that is our estimate rather than the same serving as an existing food. Every kcal is within 15% of 4/4/9 of its macros except the alcoholic drinks, where alcohol at 7 kcal/g explains the gap.
- `cook` (the cooking-fat question) is set only where CoFID cooked the food without fat and people often add some: in batch 1, Sirloin steak, grilled and Bacon, back, dry-fried. Foods whose CoFID row already includes the fat (fried, roast, stir-fried, homemade dishes) and boiled vegetables are not flagged.
- Brand names: a brand alias stays only where the brand's current UK label is within about 5% per serving at the default portion, checked and recorded in the audit note: "twix" (493 vs 495 kcal/100 g; default two fingers, 50 g) and "hula hoops" (499 vs 480; default one 24 g bag, 4% low). Every other brand alias was dropped (frosties and shreddies were 7% out, Müller Light's 160 g pot differs from the 125 g default; the rest unverified). CoFID rows named after a brand carry generic names: "Chocolate bar, nougat and caramel" (Mars row; UK label 10% higher), "Chocolate bar, peanut, nougat and caramel" (Snickers row), "Stout" (Guinness row; UK label 6% lower). Brand foods with their own labels (Mars, Snickers, Guinness, Müller Light, Frosties) are candidates for a later batch, named after the brand.
- Lager: CoFID's lager rows (17-749 standard, 17-751 premium) leave out the dextrin carbohydrate and read about 25% low against UK labels, so lager comes from the Carling Original, Stella Artois 4.6% and Heineken 0.0 specifications. A pint of Carling or Stella logs exactly the sheet's per-568 ml figures (182 and 224 kcal); Heineken 0.0's sheet gives only per-100 ml figures (21 kcal, 4.8 g carbs), so a 330 ml can logs 69 kcal. Carling carries the aliases "lager" and "beer". Bitter was checked against a label (John Smith's Extra Smooth 3.4%: 30 kcal per 100 ml, the same as CoFID) and stays on CoFID.
- Hot cross bun is CoFID's homemade recipe (11-1084, the only row), and its name says so.
- Names recorded in the food-pack ledger before these review changes stay in the renamed foods' `alias` field (logs under an old name count as the new food; they are not search aliases, so brand names don't surface the generic foods) ("Lager", "Lager, premium (about 5%)", "Mars bar (or similar)", "Snickers (or similar)", "Stout (Guinness)", "Bacon, back, fried", "Gammon, roast or boiled joint", "Hot cross bun"). Names are IDs and may never disappear.
